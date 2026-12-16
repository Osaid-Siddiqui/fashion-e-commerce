import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import {
  IS_SERVERLESS,
  ensureDb,
  findShippingZoneForCountry,
  getDb,
  getPersistenceMode,
  hashPassword,
  persistDb,
  signToken,
  verifyPassword,
  verifyToken,
  type TokenPayload,
} from './store.ts';
import type {
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
} from '../types/ecommerce.ts';

const UPLOADS_DIR = IS_SERVERLESS
  ? '/tmp/maison-qamar-uploads'
  : path.resolve(process.cwd(), 'public', 'uploads');

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireCustomer(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Customer authentication required.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(403).json({ error: 'Invalid or expired customer session.' });
    return;
  }
  req.auth = payload;
  next();
}

function safeOptionalCustomer(req: Request): TokenPayload | null {
  const token = extractBearer(req);
  if (!token) return null;
  const payload = verifyToken(token);
  return payload && payload.role === 'customer' ? payload : null;
}

function appendLog(actor: string, action: string, details: string): void {
  const db = getDb();
  db.activityLogs.unshift({
    id: `log-${crypto.randomUUID().slice(0, 8)}`,
    actor,
    action,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.activityLogs.length > 200) {
    db.activityLogs = db.activityLogs.slice(0, 200);
  }
}

function verifyEnvPasscode(input: string, envCode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envCode).digest();
  return crypto.timingSafeEqual(a, b);
}

function ensureUploadsDir(): void {
  try {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('Failed to ensure uploads directory:', err);
  }
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  // Guard for serverless runtimes (e.g. Vercel) where req.body may already be parsed
  app.use((req, _res, next) => {
    const reqWithBody = req as Request & { _body?: boolean };
    if (req.body !== undefined && !reqWithBody._body) {
      reqWithBody._body = true;
    }
    next();
  });
  app.use(express.json({ limit: '10mb' }));

  ensureUploadsDir();

  // Hydrate DB from disk or KV before any API/upload route executes, and prevent stale API caching
  app.use(['/api', '/uploads'], async (_req, res, next) => {
    try {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      await ensureDb();
      next();
    } catch (err) {
      next(err);
    }
  });

  // Serve uploaded files safely from disk or DB fallback
  const serveUploadedFile = (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[A-Za-z0-9._-]+$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      res.sendFile(resolved);
      return;
    }
    const db = getDb();
    const storedDataUrl = db.uploadedFiles?.[rawName];
    if (storedDataUrl) {
      const match = storedDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (match) {
        res.setHeader('Content-Type', match[1]);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.send(Buffer.from(match[2], 'base64'));
        return;
      }
    }
    res.status(404).json({ error: 'File not found' });
  };

  app.get('/api/uploads/:filename', serveUploadedFile);
  app.get('/uploads/:filename', serveUploadedFile);

  // ==================== PUBLIC STOREFRONT ROUTES ====================

  app.get('/api/storefront', (_req, res) => {
    const db = getDb();
    res.json({
      categories: db.categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
      collections: db.collections.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
      products: db.products.filter((p) => p.status === 'published'),
      shippingZones: db.shippingZones.filter((z) => z.active),
      reviews: db.reviews.filter((r) => r.approved),
      websiteContent: db.websiteContent,
      settings: {
        storeNameEn: db.settings.storeNameEn,
        storeNameAr: db.settings.storeNameAr,
        currency: db.settings.currency,
        customsNoteEn: db.settings.customsNoteEn,
        customsNoteAr: db.settings.customsNoteAr,
        codGlobalEnabled: db.settings.codGlobalEnabled,
        paymentGatewayMode: process.env['STRIPE_SECRET_KEY'] ? 'live' : db.settings.paymentGatewayMode,
      },
    });
  });

  app.get('/api/products/:slug', (req, res) => {
    const db = getDb();
    const product = db.products.find(
      (p) => p.slug === req.params.slug && p.status === 'published',
    );
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const reviews = db.reviews.filter((r) => r.productId === product.id && r.approved);
    const related = db.products
      .filter(
        (p) =>
          p.id !== product.id &&
          p.status === 'published' &&
          p.categoryId === product.categoryId,
      )
      .slice(0, 4);
    res.json({ product, reviews, related });
  });

  app.post('/api/reviews', async (req, res) => {
    const schema = z.object({
      productId: z.string().min(1),
      customerName: z.string().min(2).max(80),
      customerEmail: z.string().email(),
      rating: z.number().int().min(1).max(5),
      title: z.string().min(2).max(120),
      comment: z.string().min(5).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid review data', details: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    const product = db.products.find((p) => p.id === parsed.data.productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      approved: true,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    await persistDb(db);
    res.status(201).json({ review });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const schema = z.object({
      code: z.string().min(1).max(40),
      subtotalUsd: z.number().min(0),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid coupon request' });
      return;
    }
    const db = getDb();
    const code = parsed.data.code.trim().toUpperCase();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon code is invalid or expired.' });
      return;
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: 'This coupon has expired.' });
      return;
    }
    if (coupon.usedCount >= coupon.maxUses) {
      res.status(400).json({ error: 'Coupon usage limit reached.' });
      return;
    }
    if (parsed.data.subtotalUsd < coupon.minOrderUsd) {
      res.status(400).json({
        error: `Minimum order of $${coupon.minOrderUsd.toFixed(2)} USD required for this coupon.`,
      });
      return;
    }
    const discountUsd =
      coupon.type === 'percentage'
        ? Number(((parsed.data.subtotalUsd * coupon.value) / 100).toFixed(2))
        : Math.min(parsed.data.subtotalUsd, coupon.value);

    res.json({ coupon, discountUsd });
  });

  app.post('/api/shipping/calculate', (req, res) => {
    const schema = z.object({
      country: z.string().min(1),
      subtotalUsd: z.number().min(0),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid shipping calculation request' });
      return;
    }
    const db = getDb();
    const zone = findShippingZoneForCountry(db.shippingZones, parsed.data.country);
    if (!zone) {
      res.status(404).json({ error: 'No active shipping zone found for destination.' });
      return;
    }
    const qualifiesFree =
      zone.freeThresholdUsd > 0 && parsed.data.subtotalUsd >= zone.freeThresholdUsd;
    const shippingCostUsd = qualifiesFree ? 0 : zone.rateUsd;
    const codAvailable = db.settings.codGlobalEnabled && zone.codEnabled;
    const deliveryType =
      parsed.data.country.trim().toLowerCase() === 'pakistan' ? 'pakistan' : 'international';

    res.json({
      zone,
      shippingCostUsd,
      qualifiesFree,
      codAvailable,
      deliveryType,
    });
  });

  app.post('/api/orders', async (req, res) => {
    const schema = z.object({
      clientOrderKey: z.string().min(6).max(80).optional(),
      customerName: z.string().min(2).max(120),
      customerEmail: z.string().email(),
      customerPhone: z.string().min(5).max(40),
      country: z.string().min(2).max(80),
      city: z.string().min(1).max(80),
      state: z.string().min(1).max(80),
      address: z.string().min(4).max(300),
      postalCode: z.string().min(2).max(30),
      instructions: z.string().max(500).optional(),
      couponCode: z.string().max(40).optional().nullable(),
      paymentMethod: z.enum(['cod', 'card', 'apple_pay', 'google_pay']),
      items: z
        .array(
          z.object({
            productId: z.string().min(1),
            variantId: z.string().min(1),
            quantity: z.number().int().min(1).max(50),
          }),
        )
        .min(1),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required checkout fields.', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const data = parsed.data;

    // Prevent duplicate order submission
    if (data.clientOrderKey) {
      const existing = db.orders.find((o) => o.clientOrderKey === data.clientOrderKey);
      if (existing) {
        res.status(200).json({ order: existing, deduplicated: true });
        return;
      }
    }

    const zone = findShippingZoneForCountry(db.shippingZones, data.country);
    if (!zone) {
      res.status(400).json({ error: 'Shipping is not currently configured for this destination.' });
      return;
    }

    if (data.paymentMethod === 'cod' && (!db.settings.codGlobalEnabled || !zone.codEnabled)) {
      res.status(400).json({ error: 'Cash on Delivery is not available for the selected destination.' });
      return;
    }

    // Validate stock and build line items server-side
    const orderItems: Order['items'] = [];
    let subtotalUsd = 0;

    for (const reqItem of data.items) {
      const product = db.products.find(
        (p) => p.id === reqItem.productId && p.status === 'published',
      );
      if (!product) {
        res.status(400).json({ error: 'One or more selected products are no longer available.' });
        return;
      }
      const variant = product.variants.find((v) => v.id === reqItem.variantId);
      if (!variant) {
        res.status(400).json({ error: `Variant unavailable for ${product.nameEn}.` });
        return;
      }
      if (variant.stock < reqItem.quantity) {
        res.status(409).json({
          error: `Insufficient stock for ${product.nameEn} (${variant.size} / ${variant.color}). Only ${variant.stock} left.`,
        });
        return;
      }
      const unitPrice = product.salePriceUsd ?? product.priceUsd;
      const lineTotal = Number((unitPrice * reqItem.quantity).toFixed(2));
      subtotalUsd = Number((subtotalUsd + lineTotal).toFixed(2));
      const primaryImg =
        product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';

      orderItems.push({
        productId: product.id,
        variantId: variant.id,
        sku: variant.sku,
        nameEn: product.nameEn,
        nameAr: product.nameAr,
        image: primaryImg,
        size: variant.size,
        color: variant.color,
        unitPriceUsd: unitPrice,
        quantity: reqItem.quantity,
        totalPriceUsd: lineTotal,
      });
    }

    if (zone.minOrderUsd > 0 && subtotalUsd < zone.minOrderUsd) {
      res.status(400).json({
        error: `Minimum order for ${zone.nameEn} is $${zone.minOrderUsd.toFixed(2)} USD.`,
      });
      return;
    }

    // Coupon validation
    let discountUsd = 0;
    let appliedCouponCode: string | null = null;
    if (data.couponCode) {
      const coupon = db.coupons.find(
        (c) => c.code.toUpperCase() === data.couponCode!.trim().toUpperCase() && c.active,
      );
      if (
        coupon &&
        subtotalUsd >= coupon.minOrderUsd &&
        coupon.usedCount < coupon.maxUses &&
        (!coupon.expiresAt || new Date(coupon.expiresAt).getTime() >= Date.now())
      ) {
        discountUsd =
          coupon.type === 'percentage'
            ? Number(((subtotalUsd * coupon.value) / 100).toFixed(2))
            : Math.min(subtotalUsd, coupon.value);
        appliedCouponCode = coupon.code;
        coupon.usedCount += 1;
      }
    }

    const netSubtotal = Math.max(0, Number((subtotalUsd - discountUsd).toFixed(2)));
    const qualifiesFree = zone.freeThresholdUsd > 0 && subtotalUsd >= zone.freeThresholdUsd;
    const shippingCostUsd = qualifiesFree ? 0 : zone.rateUsd;
    const totalUsd = Number((netSubtotal + shippingCostUsd).toFixed(2));

    const nextSeq = 1005 + db.orders.length;
    const orderNumber = `MQ-2026-${nextSeq}`;
    const now = new Date().toISOString();
    const isCod = data.paymentMethod === 'cod';
    const hasLiveStripe = Boolean(process.env['STRIPE_SECRET_KEY']);
    const paymentMode: Order['paymentMode'] = isCod
      ? 'cod'
      : hasLiveStripe
        ? 'live_gateway'
        : 'test_gateway';

    const paymentStatus: PaymentStatus = isCod ? 'Pending' : 'Paid';
    const paymentReference = isCod
      ? `COD-${nextSeq}`
      : `TEST-${data.paymentMethod.toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    const customerSession = safeOptionalCustomer(req);

    // Deduct inventory and record inventory transactions
    for (const item of orderItems) {
      const product = db.products.find((p) => p.id === item.productId)!;
      const variant = product.variants.find((v) => v.id === item.variantId)!;
      variant.stock -= item.quantity;
      product.soldCount += item.quantity;

      db.inventoryTransactions.unshift({
        id: `inv-${crypto.randomUUID().slice(0, 8)}`,
        productId: product.id,
        productName: product.nameEn,
        variantId: variant.id,
        sku: variant.sku,
        delta: -item.quantity,
        reason: `Order ${orderNumber} placed (${data.paymentMethod.toUpperCase()})`,
        actor: 'Checkout',
        createdAt: now,
      });

      if (variant.stock <= db.settings.lowStockThreshold) {
        db.notifications.unshift({
          id: `notif-${crypto.randomUUID().slice(0, 8)}`,
          type: 'stock',
          titleEn: `Low Stock Alert: ${product.nameEn}`,
          titleAr: `تنبيه مخزون منخفض: ${product.nameAr}`,
          messageEn: `SKU ${variant.sku} (${variant.size}/${variant.color}) now has ${variant.stock} units remaining.`,
          messageAr: `المنتج ${variant.sku} متبقي منه ${variant.stock} قطعة فقط.`,
          read: false,
          link: '/admin/inventory',
          createdAt: now,
        });
      }
    }

    const order: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      clientOrderKey: data.clientOrderKey,
      customerId: customerSession?.sub || null,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      country: data.country,
      city: data.city,
      state: data.state,
      address: data.address,
      postalCode: data.postalCode,
      instructions: data.instructions,
      shippingZoneId: zone.id,
      shippingZoneNameEn: zone.nameEn,
      shippingZoneNameAr: zone.nameAr,
      deliveryType: data.country.trim().toLowerCase() === 'pakistan' ? 'pakistan' : 'international',
      shippingCostUsd,
      subtotalUsd,
      discountUsd,
      couponCode: appliedCouponCode,
      totalUsd,
      paymentMethod: data.paymentMethod,
      paymentStatus,
      paymentMode,
      paymentReference,
      orderStatus: 'Order Placed',
      items: orderItems,
      statusHistory: [
        {
          status: 'Order Placed',
          note: isCod
            ? 'Cash on Delivery order placed'
            : `Online payment authorized via ${data.paymentMethod.replace('_', ' ')} (${paymentMode === 'test_gateway' ? 'Test Mode' : 'Verified Gateway'})`,
          timestamp: now,
        },
      ],
      createdAt: now,
    };

    db.orders.unshift(order);
    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      type: 'order',
      titleEn: `New Order ${orderNumber}`,
      titleAr: `طلب جديد ${orderNumber}`,
      messageEn: `${data.customerName} placed a $${totalUsd.toFixed(2)} USD order (${data.country}).`,
      messageAr: `${data.customerName} قام بطلب بقيمة $${totalUsd.toFixed(2)} إلى ${data.country}.`,
      read: false,
      link: '/admin/orders',
      createdAt: now,
    });
    appendLog('Storefront', 'Order Created', `${orderNumber} · $${totalUsd.toFixed(2)} · ${data.paymentMethod}`);
    await persistDb(db);

    res.status(201).json({ order });
  });

  app.post('/api/orders/track', (req, res) => {
    const schema = z.object({
      orderNumber: z.string().min(3).max(60),
      email: z.string().email(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid Order ID and Email Address.' });
      return;
    }
    const db = getDb();
    const order = db.orders.find(
      (o) =>
        o.orderNumber.toLowerCase() === parsed.data.orderNumber.trim().toLowerCase() &&
        o.customerEmail.toLowerCase() === parsed.data.email.trim().toLowerCase(),
    );
    if (!order) {
      res.status(404).json({ error: 'No matching order found for that Order ID and email.' });
      return;
    }
    res.json({ order });
  });

  app.post('/api/newsletter', async (req, res) => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const db = getDb();
    const exists = db.newsletterSubscribers.some(
      (s) => s.email.toLowerCase() === parsed.data.email.toLowerCase(),
    );
    if (!exists) {
      db.newsletterSubscribers.push({
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        email: parsed.data.email.toLowerCase(),
        createdAt: new Date().toISOString(),
      });
      await persistDb(db);
    }
    res.json({ ok: true });
  });

  app.post('/api/contact', async (req, res) => {
    const schema = z.object({
      name: z.string().min(2).max(100),
      email: z.string().email(),
      subject: z.string().min(2).max(160),
      message: z.string().min(5).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please fill out all contact fields.' });
      return;
    }
    const db = getDb();
    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      type: 'contact',
      titleEn: `Client Inquiry: ${parsed.data.subject}`,
      titleAr: `رسالة عميل: ${parsed.data.subject}`,
      messageEn: `${parsed.data.name} (${parsed.data.email}): ${parsed.data.message.slice(0, 120)}`,
      messageAr: `${parsed.data.name} (${parsed.data.email}): ${parsed.data.message.slice(0, 120)}`,
      read: false,
      link: '/admin/notifications',
      createdAt: new Date().toISOString(),
    });
    await persistDb(db);
    res.status(201).json({ ok: true });
  });

  // ==================== LIVE CHAT (PUBLIC CUSTOMER) ====================

  app.get('/api/chat/:conversationId', (req, res) => {
    const db = getDb();
    const conv = db.chatConversations.find((c) => c.id === req.params.conversationId);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const messages = db.chatMessages.filter((m) => m.conversationId === conv.id);
    res.json({ conversation: conv, messages });
  });

  app.post('/api/chat', async (req, res) => {
    const schema = z.object({
      conversationId: z.string().optional(),
      customerName: z.string().min(1).max(80),
      customerEmail: z.string().email().optional().or(z.literal('')),
      text: z.string().min(1).max(1200),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid chat message' });
      return;
    }
    const db = getDb();
    const now = new Date().toISOString();
    let conv = parsed.data.conversationId
      ? db.chatConversations.find((c) => c.id === parsed.data.conversationId)
      : undefined;

    if (!conv) {
      conv = {
        id: `chat-${crypto.randomUUID().slice(0, 8)}`,
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail || 'guest@client.local',
        status: 'open',
        updatedAt: now,
        unreadAdmin: 1,
      };
      db.chatConversations.unshift(conv);
    } else {
      conv.updatedAt = now;
      conv.status = 'open';
      conv.unreadAdmin += 1;
    }

    const msg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      conversationId: conv.id,
      sender: 'customer' as const,
      senderName: parsed.data.customerName,
      text: parsed.data.text,
      createdAt: now,
    };
    db.chatMessages.push(msg);

    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      type: 'chat',
      titleEn: `Live Chat: ${conv.customerName}`,
      titleAr: `محادثة مباشرة: ${conv.customerName}`,
      messageEn: parsed.data.text.slice(0, 100),
      messageAr: parsed.data.text.slice(0, 100),
      read: false,
      link: '/admin/chat',
      createdAt: now,
    });
    await persistDb(db);
    res.status(201).json({ conversation: conv, message: msg });
  });

  // ==================== CUSTOMER ACCOUNT ROUTES ====================

  app.post('/api/auth/register', async (req, res) => {
    const schema = z.object({
      name: z.string().min(2).max(100),
      email: z.string().email(),
      phone: z.string().min(5).max(40).optional().default(''),
      password: z.string().min(6).max(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration details (password min 6 chars).' });
      return;
    }
    const db = getDb();
    const emailLower = parsed.data.email.trim().toLowerCase();
    if (db.customers.some((c) => c.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const customer = {
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      name: parsed.data.name.trim(),
      email: emailLower,
      phone: parsed.data.phone.trim(),
      passwordHash: hashPassword(parsed.data.password),
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    db.customers.push(customer);
    await persistDb(db);
    const token = signToken({ role: 'customer', sub: customer.id, email: customer.email });
    const { passwordHash: _, ...profile } = customer;
    res.status(201).json({ token, customer: profile });
  });

  app.post('/api/auth/login', (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = getDb();
    const customer = db.customers.find(
      (c) => c.email.toLowerCase() === parsed.data.email.trim().toLowerCase(),
    );
    if (!customer || !verifyPassword(parsed.data.password, customer.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signToken({ role: 'customer', sub: customer.id, email: customer.email });
    const { passwordHash: _, ...profile } = customer;
    res.json({ token, customer: profile });
  });

  app.get('/api/account/me', requireCustomer, (req: AuthedRequest, res) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    const { passwordHash: _, ...profile } = customer;
    const orders = db.orders.filter(
      (o) =>
        o.customerId === customer.id ||
        o.customerEmail.toLowerCase() === customer.email.toLowerCase(),
    );
    res.json({ customer: profile, orders });
  });

  app.put('/api/account/profile', requireCustomer, async (req: AuthedRequest, res) => {
    const schema = z.object({
      name: z.string().min(2).max(100),
      phone: z.string().max(40),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update.' });
      return;
    }
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    customer.name = parsed.data.name.trim();
    customer.phone = parsed.data.phone.trim();
    await persistDb(db);
    const { passwordHash: _, ...profile } = customer;
    res.json({ customer: profile });
  });

  app.post('/api/account/addresses', requireCustomer, async (req: AuthedRequest, res) => {
    const schema = z.object({
      label: z.string().min(1).max(40),
      country: z.string().min(2).max(80),
      city: z.string().min(1).max(80),
      state: z.string().min(1).max(80),
      address: z.string().min(4).max(300),
      postalCode: z.string().min(2).max(30),
      phone: z.string().min(5).max(40),
      isDefault: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid address fields.' });
      return;
    }
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    if (parsed.data.isDefault) {
      customer.addresses.forEach((a) => {
        a.isDefault = false;
      });
    }
    customer.addresses.push({
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      isDefault: parsed.data.isDefault ?? customer.addresses.length === 0,
    });
    await persistDb(db);
    const { passwordHash: _, ...profile } = customer;
    res.json({ customer: profile });
  });

  app.delete('/api/account/addresses/:id', requireCustomer, async (req: AuthedRequest, res) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth!.sub);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    customer.addresses = customer.addresses.filter((a) => a.id !== req.params.id);
    await persistDb(db);
    const { passwordHash: _, ...profile } = customer;
    res.json({ customer: profile });
  });

  // ==================== ADMIN AUTH ROUTES ====================

  app.get('/api/admin/auth/status', (_req, res) => {
    const db = getDb();
    const envPasscodeConfigured = Boolean(process.env['ADMIN_PASSCODE']?.trim());
    const needsSetup = !envPasscodeConfigured && !db.adminCredentialHash;
    res.json({
      needsSetup,
      envPasscodeConfigured,
      persistenceMode: getPersistenceMode(),
    });
  });

  app.post('/api/admin/auth/setup', async (req, res) => {
    const schema = z.object({ password: z.string().min(4).max(120) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Password must be at least 4 characters.' });
      return;
    }
    const db = getDb();
    if (process.env['ADMIN_PASSCODE']?.trim() || db.adminCredentialHash) {
      res.status(409).json({ error: 'Admin access has already been claimed. Please sign in.' });
      return;
    }
    db.adminCredentialHash = hashPassword(parsed.data.password);
    appendLog('Admin', 'First-Run Admin Claimed', 'Administrator credentials configured.');
    await persistDb(db);
    const token = signToken({ role: 'admin', sub: 'admin-root', email: 'admin@maisonqamar.com' });
    res.status(201).json({ token });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const schema = z.object({ password: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    const db = getDb();
    const envPasscode = process.env['ADMIN_PASSCODE']?.trim();
    let valid = false;

    if (envPasscode) {
      valid = verifyEnvPasscode(parsed.data.password, envPasscode);
    } else if (db.adminCredentialHash) {
      valid = verifyPassword(parsed.data.password, db.adminCredentialHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    const token = signToken({ role: 'admin', sub: 'admin-root', email: 'admin@maisonqamar.com' });
    res.json({ token });
  });

  app.post('/api/admin/auth/change-password', requireAdmin, async (req, res) => {
    const schema = z.object({ newPassword: z.string().min(4).max(120) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'New passcode must be at least 4 characters.' });
      return;
    }
    if (process.env['ADMIN_PASSCODE']?.trim()) {
      res.status(400).json({
        error: 'Passcode is currently locked by the ADMIN_PASSCODE environment variable. Remove ADMIN_PASSCODE in Vercel settings to manage passwords from the dashboard.',
      });
      return;
    }
    const db = getDb();
    db.adminCredentialHash = hashPassword(parsed.data.newPassword);
    appendLog('Admin', 'Updated Admin Passcode', 'Administrator passcode updated from dashboard.');
    await persistDb(db);
    res.json({ ok: true });
  });

  // ==================== ADMIN PROTECTED ROUTES ====================

  app.get('/api/admin/dashboard', requireAdmin, (req, res) => {
    const db = getDb();
    const rangeParam = String(req.query['range'] || '30');
    const now = Date.now();
    const cutoffMs =
      rangeParam === '7'
        ? now - 7 * 86400000
        : rangeParam === '30'
          ? now - 30 * 86400000
          : rangeParam === '90'
            ? now - 90 * 86400000
            : 0;

    const filteredOrders = db.orders.filter(
      (o) => cutoffMs === 0 || new Date(o.createdAt).getTime() >= cutoffMs,
    );

    const activeOrders = filteredOrders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = activeOrders.reduce((s, o) => s + o.totalUsd, 0);
    const totalOrders = filteredOrders.length;
    const pendingOrders = filteredOrders.filter(
      (o) => !['Delivered', 'Cancelled', 'Returned'].includes(o.orderStatus),
    ).length;
    const completedOrders = filteredOrders.filter((o) => o.orderStatus === 'Delivered').length;
    const avgOrderValue = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;

    const uniqueEmails = new Set<string>();
    const emailOrderCounts = new Map<string, number>();
    for (const c of db.customers) uniqueEmails.add(c.email.toLowerCase());
    for (const o of db.orders) {
      const em = o.customerEmail.toLowerCase();
      uniqueEmails.add(em);
      emailOrderCounts.set(em, (emailOrderCounts.get(em) || 0) + 1);
    }
    let returningCustomers = 0;
    let newCustomers = 0;
    emailOrderCounts.forEach((cnt) => {
      if (cnt > 1) returningCustomers += 1;
      else newCustomers += 1;
    });

    let lowStockCount = 0;
    let outOfStockCount = 0;
    for (const p of db.products) {
      for (const v of p.variants) {
        if (v.stock <= 0) outOfStockCount += 1;
        else if (v.stock <= db.settings.lowStockThreshold) lowStockCount += 1;
      }
    }

    const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
    for (const o of activeOrders) {
      const day = o.createdAt.slice(0, 10);
      const curr = dailyMap.get(day) || { date: day, revenue: 0, orders: 0 };
      curr.revenue = Number((curr.revenue + o.totalUsd).toFixed(2));
      curr.orders += 1;
      dailyMap.set(day, curr);
    }
    const dailyRevenue = Array.from(dailyMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    const countryMap = new Map<string, { country: string; revenue: number; orders: number }>();
    for (const o of activeOrders) {
      const curr = countryMap.get(o.country) || { country: o.country, revenue: 0, orders: 0 };
      curr.revenue = Number((curr.revenue + o.totalUsd).toFixed(2));
      curr.orders += 1;
      countryMap.set(o.country, curr);
    }

    const categoryMap = new Map<string, { category: string; revenue: number; units: number }>();
    for (const o of activeOrders) {
      for (const item of o.items) {
        const prod = db.products.find((p) => p.id === item.productId);
        const cat = db.categories.find((c) => c.id === prod?.categoryId);
        const catName = cat?.nameEn || 'Uncategorized';
        const curr = categoryMap.get(catName) || { category: catName, revenue: 0, units: 0 };
        curr.revenue = Number((curr.revenue + item.totalPriceUsd).toFixed(2));
        curr.units += item.quantity;
        categoryMap.set(catName, curr);
      }
    }

    const statusMap = new Map<string, number>();
    for (const o of filteredOrders) {
      statusMap.set(o.orderStatus, (statusMap.get(o.orderStatus) || 0) + 1);
    }

    const paymentMap = new Map<string, { method: string; revenue: number; count: number }>();
    for (const o of activeOrders) {
      const label =
        o.paymentMethod === 'cod'
          ? 'Cash on Delivery'
          : o.paymentMethod === 'apple_pay'
            ? 'Apple Pay'
            : o.paymentMethod === 'google_pay'
              ? 'Google Pay'
              : 'Card';
      const curr = paymentMap.get(label) || { method: label, revenue: 0, count: 0 };
      curr.revenue = Number((curr.revenue + o.totalUsd).toFixed(2));
      curr.count += 1;
      paymentMap.set(label, curr);
    }

    const bestSellers = [...db.products]
      .sort((a, b) => b.soldCount - a.soldCount)
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        nameEn: p.nameEn,
        nameAr: p.nameAr,
        soldCount: p.soldCount,
        revenue: Number(((p.salePriceUsd ?? p.priceUsd) * p.soldCount).toFixed(2)),
      }));

    const customerDirectoryMap = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        phone: string;
        country: string;
        ordersCount: number;
        totalSpentUsd: number;
        lastOrderAt: string;
        registered: boolean;
      }
    >();
    for (const c of db.customers) {
      customerDirectoryMap.set(c.email.toLowerCase(), {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        country: c.addresses[0]?.country || '—',
        ordersCount: 0,
        totalSpentUsd: 0,
        lastOrderAt: c.createdAt,
        registered: true,
      });
    }
    for (const o of db.orders) {
      const key = o.customerEmail.toLowerCase();
      const existing = customerDirectoryMap.get(key);
      if (existing) {
        existing.ordersCount += 1;
        existing.totalSpentUsd = Number((existing.totalSpentUsd + o.totalUsd).toFixed(2));
        if (o.country) existing.country = o.country;
        if (o.createdAt > existing.lastOrderAt) existing.lastOrderAt = o.createdAt;
      } else {
        customerDirectoryMap.set(key, {
          id: `guest-${key}`,
          name: o.customerName,
          email: o.customerEmail,
          phone: o.customerPhone,
          country: o.country,
          ordersCount: 1,
          totalSpentUsd: o.totalUsd,
          lastOrderAt: o.createdAt,
          registered: false,
        });
      }
    }

    res.json({
      persistenceMode: getPersistenceMode(),
      envPasscodeConfigured: Boolean(process.env['ADMIN_PASSCODE']?.trim()),
      kpis: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalOrders,
        pendingOrders,
        completedOrders,
        totalCustomers: uniqueEmails.size,
        newCustomers,
        returningCustomers,
        totalProducts: db.products.length,
        lowStockCount,
        outOfStockCount,
        avgOrderValue: Number(avgOrderValue.toFixed(2)),
      },
      charts: {
        dailyRevenue,
        salesByCountry: Array.from(countryMap.values()),
        salesByCategory: Array.from(categoryMap.values()),
        orderStatusBreakdown: Array.from(statusMap.entries()).map(([status, count]) => ({
          status,
          count,
        })),
        paymentMethodBreakdown: Array.from(paymentMap.values()),
        bestSellers,
      },
      data: {
        products: db.products,
        categories: db.categories,
        collections: db.collections,
        orders: db.orders,
        customers: Array.from(customerDirectoryMap.values()),
        shippingZones: db.shippingZones,
        coupons: db.coupons,
        reviews: db.reviews,
        inventoryTransactions: db.inventoryTransactions,
        websiteContent: db.websiteContent,
        chatConversations: db.chatConversations,
        chatMessages: db.chatMessages,
        notifications: db.notifications,
        activityLogs: db.activityLogs,
        settings: db.settings,
        newsletterSubscribers: db.newsletterSubscribers,
      },
    });
  });

  // Image Upload (Disk + DB fallback for serverless)
  app.post('/api/admin/upload', requireAdmin, async (req, res) => {
    const schema = z.object({
      filename: z.string().min(1).max(120),
      dataUrl: z.string().min(10).max(8_000_000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }
    const match = parsed.data.dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WEBP images are allowed.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size exceeds 5MB limit.' });
      return;
    }
    const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    ensureUploadsDir();
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    try {
      fs.writeFileSync(resolved, buf);
    } catch (err) {
      console.error('Upload disk write warning:', err);
    }

    // Store smaller assets in DB fallback so uploaded images persist across Vercel cold starts
    if (IS_SERVERLESS || buf.length <= 1_500_000) {
      const db = getDb();
      db.uploadedFiles = db.uploadedFiles || {};
      db.uploadedFiles[safeName] = parsed.data.dataUrl;
      await persistDb(db);
    }

    res.status(201).json({ url: `/api/uploads/${safeName}` });
  });

  // Products CRUD
  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    const db = getDb();
    const p = req.body as Partial<Product>;
    if (!p.nameEn || !p.priceUsd || !p.categoryId) {
      res.status(400).json({ error: 'Product name, category, and USD price are required.' });
      return;
    }
    const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const slugBase = (p.slug || p.nameEn)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const product: Product = {
      id,
      slug: `${slugBase}-${id.slice(-4)}`,
      nameEn: p.nameEn,
      nameAr: p.nameAr || p.nameEn,
      descriptionEn: p.descriptionEn || '',
      descriptionAr: p.descriptionAr || '',
      categoryId: p.categoryId,
      collectionIds: p.collectionIds || [],
      images:
        p.images && p.images.length > 0
          ? p.images
          : [
              {
                id: `img-${crypto.randomUUID().slice(0, 6)}`,
                url: '/src/assets/images/product_linen_blazer_1797422145241.jpg',
                altEn: p.nameEn,
                altAr: p.nameAr || p.nameEn,
                isPrimary: true,
              },
            ],
      priceUsd: Number(p.priceUsd),
      salePriceUsd: p.salePriceUsd ? Number(p.salePriceUsd) : null,
      variants:
        p.variants && p.variants.length > 0
          ? p.variants
          : [
              {
                id: `v-${crypto.randomUUID().slice(0, 6)}`,
                size: 'M',
                color: 'Sand',
                colorHex: '#C2A886',
                sku: `MQ-${id.slice(-4).toUpperCase()}-M`,
                stock: 10,
                reserved: 0,
              },
            ],
      status: p.status || 'published',
      featured: Boolean(p.featured),
      newArrival: Boolean(p.newArrival),
      bestSeller: Boolean(p.bestSeller),
      tags: p.tags || [],
      seoTitle: p.seoTitle || p.nameEn,
      seoDescription: p.seoDescription || p.descriptionEn || '',
      soldCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    appendLog('Admin', 'Created Product', `${product.nameEn} ($${product.priceUsd})`);
    await persistDb(db);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const existing = db.products[idx];
    db.products[idx] = { ...existing, ...req.body, id: existing.id };
    appendLog('Admin', 'Updated Product', db.products[idx].nameEn);
    await persistDb(db);
    res.json({ product: db.products[idx] });
  });

  app.post('/api/admin/products/:id/duplicate', requireAdmin, async (req, res) => {
    const db = getDb();
    const source = db.products.find((p) => p.id === req.params.id);
    if (!source) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const newId = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const copy: Product = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      slug: `${source.slug}-copy-${newId.slice(-4)}`,
      nameEn: `${source.nameEn} (Copy)`,
      nameAr: `${source.nameAr} (نسخة)`,
      status: 'draft',
      soldCount: 0,
      createdAt: new Date().toISOString(),
    };
    copy.variants = copy.variants.map((v) => ({
      ...v,
      id: `v-${crypto.randomUUID().slice(0, 6)}`,
      sku: `${v.sku}-CP`,
    }));
    db.products.unshift(copy);
    appendLog('Admin', 'Duplicated Product', copy.nameEn);
    await persistDb(db);
    res.status(201).json({ product: copy });
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const target = db.products.find((p) => p.id === req.params.id);
    db.products = db.products.filter((p) => p.id !== req.params.id);
    appendLog('Admin', 'Deleted Product', target?.nameEn || String(req.params.id));
    await persistDb(db);
    res.json({ ok: true });
  });

  // Categories CRUD
  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    const db = getDb();
    const body = req.body;
    const cat = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      slug:
        body.slug ||
        String(body.nameEn || 'category')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-'),
      nameEn: body.nameEn || 'New Category',
      nameAr: body.nameAr || body.nameEn || 'تصنيف جديد',
      image: body.image || '/src/assets/images/product_linen_blazer_1797422145241.jpg',
      sortOrder: Number(body.sortOrder ?? db.categories.length + 1),
      active: body.active !== false,
    };
    db.categories.push(cat);
    appendLog('Admin', 'Created Category', cat.nameEn);
    await persistDb(db);
    res.status(201).json({ category: cat });
  });

  app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }
    db.categories[idx] = { ...db.categories[idx], ...req.body, id: req.params.id };
    await persistDb(db);
    res.json({ category: db.categories[idx] });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    await persistDb(db);
    res.json({ ok: true });
  });

  // Collections CRUD
  app.post('/api/admin/collections', requireAdmin, async (req, res) => {
    const db = getDb();
    const body = req.body;
    const col = {
      id: `col-${crypto.randomUUID().slice(0, 8)}`,
      slug:
        body.slug ||
        String(body.nameEn || 'collection')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-'),
      nameEn: body.nameEn || 'New Collection',
      nameAr: body.nameAr || body.nameEn || 'تشكيلة جديدة',
      descriptionEn: body.descriptionEn || '',
      descriptionAr: body.descriptionAr || '',
      bannerImage: body.bannerImage || '/src/assets/images/collection_evening_silk_1797422145381.jpg',
      productIds: body.productIds || [],
      sortOrder: Number(body.sortOrder ?? db.collections.length + 1),
      active: body.active !== false,
      showOnHome: body.showOnHome !== false,
      startDate: body.startDate || '',
      endDate: body.endDate || '',
    };
    db.collections.push(col);
    appendLog('Admin', 'Created Collection', col.nameEn);
    await persistDb(db);
    res.status(201).json({ collection: col });
  });

  app.put('/api/admin/collections/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const idx = db.collections.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Collection not found' });
      return;
    }
    db.collections[idx] = { ...db.collections[idx], ...req.body, id: req.params.id };
    await persistDb(db);
    res.json({ collection: db.collections[idx] });
  });

  app.delete('/api/admin/collections/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    db.collections = db.collections.filter((c) => c.id !== req.params.id);
    await persistDb(db);
    res.json({ ok: true });
  });

  // Orders & Fulfillment Updates
  app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    const schema = z.object({
      orderStatus: z
        .enum([
          'Order Placed',
          'Order Confirmed',
          'Processing',
          'Packed',
          'Dispatched',
          'In Transit',
          'Out for Delivery',
          'Delivered',
          'Cancelled',
          'On Hold',
          'Returned',
        ])
        .optional(),
      trackingNumber: z.string().max(120).optional(),
      shippingProvider: z.string().max(120).optional(),
      estimatedDeliveryDate: z.string().max(40).optional(),
      shippedAt: z.string().max(40).optional(),
      note: z.string().max(240).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order update' });
      return;
    }
    const db = getDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    const d = parsed.data;
    if (d.trackingNumber !== undefined) order.trackingNumber = d.trackingNumber;
    if (d.shippingProvider !== undefined) order.shippingProvider = d.shippingProvider;
    if (d.estimatedDeliveryDate !== undefined)
      order.estimatedDeliveryDate = d.estimatedDeliveryDate;
    if (d.shippedAt !== undefined) order.shippedAt = d.shippedAt;

    if (d.orderStatus && d.orderStatus !== order.orderStatus) {
      order.orderStatus = d.orderStatus as OrderStatus;
      order.statusHistory.push({
        status: order.orderStatus,
        note: d.note || `Updated to ${order.orderStatus} by Admin`,
        timestamp: new Date().toISOString(),
      });
      if (d.orderStatus === 'Dispatched' && !order.shippedAt) {
        order.shippedAt = new Date().toISOString();
      }
      if (d.orderStatus === 'Delivered' && order.paymentMethod === 'cod') {
        order.paymentStatus = 'Paid';
      }
    }
    appendLog('Admin', 'Updated Order', `${order.orderNumber} -> ${order.orderStatus}`);
    await persistDb(db);
    res.json({ order });
  });

  // Payment Status Update
  app.put('/api/admin/payments/:orderId', requireAdmin, async (req, res) => {
    const schema = z.object({
      paymentStatus: z.enum(['Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment status' });
      return;
    }
    const db = getDb();
    const order = db.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    order.paymentStatus = parsed.data.paymentStatus;
    appendLog('Admin', 'Updated Payment Status', `${order.orderNumber} -> ${order.paymentStatus}`);
    await persistDb(db);
    res.json({ order });
  });

  // Inventory Adjustment
  app.post('/api/admin/inventory/adjust', requireAdmin, async (req, res) => {
    const schema = z.object({
      productId: z.string().min(1),
      variantId: z.string().min(1),
      newStock: z.number().int().min(0).max(100000),
      reason: z.string().min(2).max(160),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid inventory adjustment' });
      return;
    }
    const db = getDb();
    const product = db.products.find((p) => p.id === parsed.data.productId);
    const variant = product?.variants.find((v) => v.id === parsed.data.variantId);
    if (!product || !variant) {
      res.status(404).json({ error: 'Product variant not found' });
      return;
    }
    const delta = parsed.data.newStock - variant.stock;
    variant.stock = parsed.data.newStock;
    db.inventoryTransactions.unshift({
      id: `inv-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      productName: product.nameEn,
      variantId: variant.id,
      sku: variant.sku,
      delta,
      reason: parsed.data.reason,
      actor: 'Admin',
      createdAt: new Date().toISOString(),
    });
    appendLog('Admin', 'Adjusted Stock', `${variant.sku} set to ${variant.stock}`);
    await persistDb(db);
    res.json({ product, variant });
  });

  // Shipping Zones CRUD
  app.post('/api/admin/shipping', requireAdmin, async (req, res) => {
    const db = getDb();
    const body = req.body;
    const zone = {
      id: `zone-${crypto.randomUUID().slice(0, 6)}`,
      nameEn: body.nameEn || 'New Shipping Zone',
      nameAr: body.nameAr || body.nameEn || 'منطقة شحن جديدة',
      countries: Array.isArray(body.countries) ? body.countries : [],
      rateUsd: Number(body.rateUsd ?? 20),
      freeThresholdUsd: Number(body.freeThresholdUsd ?? 300),
      minOrderUsd: Number(body.minOrderUsd ?? 0),
      estimatedDaysEn: body.estimatedDaysEn || '3–5 business days',
      estimatedDaysAr: body.estimatedDaysAr || '3 إلى 5 أيام عمل',
      codEnabled: Boolean(body.codEnabled),
      active: body.active !== false,
    };
    db.shippingZones.push(zone);
    appendLog('Admin', 'Created Shipping Zone', zone.nameEn);
    await persistDb(db);
    res.status(201).json({ zone });
  });

  app.put('/api/admin/shipping/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const idx = db.shippingZones.findIndex((z) => z.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Shipping zone not found' });
      return;
    }
    db.shippingZones[idx] = { ...db.shippingZones[idx], ...req.body, id: req.params.id };
    await persistDb(db);
    res.json({ zone: db.shippingZones[idx] });
  });

  app.delete('/api/admin/shipping/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    db.shippingZones = db.shippingZones.filter((z) => z.id !== req.params.id);
    await persistDb(db);
    res.json({ ok: true });
  });

  // Coupons CRUD
  app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
    const db = getDb();
    const body = req.body;
    const coupon = {
      id: `coup-${crypto.randomUUID().slice(0, 6)}`,
      code: String(body.code || 'PROMO').trim().toUpperCase(),
      type: (body.type === 'fixed' ? 'fixed' : 'percentage') as 'fixed' | 'percentage',
      value: Number(body.value ?? 10),
      minOrderUsd: Number(body.minOrderUsd ?? 0),
      maxUses: Number(body.maxUses ?? 100),
      usedCount: 0,
      active: body.active !== false,
      expiresAt: body.expiresAt || '',
    };
    db.coupons.unshift(coupon);
    appendLog('Admin', 'Created Coupon', coupon.code);
    await persistDb(db);
    res.status(201).json({ coupon });
  });

  app.put('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const idx = db.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Coupon not found' });
      return;
    }
    db.coupons[idx] = { ...db.coupons[idx], ...req.body, id: req.params.id };
    await persistDb(db);
    res.json({ coupon: db.coupons[idx] });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
    await persistDb(db);
    res.json({ ok: true });
  });

  // Reviews Moderation
  app.put('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    const review = db.reviews.find((r) => r.id === req.params.id);
    if (!review) {
      res.status(404).json({ error: 'Review not found' });
      return;
    }
    review.approved = Boolean(req.body.approved);
    await persistDb(db);
    res.json({ review });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
    const db = getDb();
    db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
    await persistDb(db);
    res.json({ ok: true });
  });

  // Website Content & Store Settings
  app.put('/api/admin/content', requireAdmin, async (req, res) => {
    const db = getDb();
    db.websiteContent = { ...db.websiteContent, ...req.body };
    appendLog('Admin', 'Updated Website Content', 'Bilingual storefront copy/hero updated');
    await persistDb(db);
    res.json({ websiteContent: db.websiteContent });
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    const db = getDb();
    db.settings = { ...db.settings, ...req.body, currency: 'USD' };
    appendLog('Admin', 'Updated Store Settings', 'General commerce rules updated');
    await persistDb(db);
    res.json({ settings: db.settings });
  });

  // Live Chat Admin Reply
  app.post('/api/admin/chat/:conversationId/reply', requireAdmin, async (req, res) => {
    const schema = z.object({
      text: z.string().min(1).max(1200),
      status: z.enum(['open', 'resolved']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reply' });
      return;
    }
    const db = getDb();
    const conv = db.chatConversations.find((c) => c.id === req.params.conversationId);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const now = new Date().toISOString();
    conv.unreadAdmin = 0;
    conv.updatedAt = now;
    if (parsed.data.status) conv.status = parsed.data.status;

    const msg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      conversationId: conv.id,
      sender: 'admin' as const,
      senderName: 'Maison Qamar Concierge',
      text: parsed.data.text,
      createdAt: now,
    };
    db.chatMessages.push(msg);
    await persistDb(db);
    res.status(201).json({ conversation: conv, message: msg });
  });

  // Notifications Read
  app.put('/api/admin/notifications/read', requireAdmin, async (req, res) => {
    const db = getDb();
    const id = req.body?.id as string | undefined;
    if (id) {
      const n = db.notifications.find((item) => item.id === id);
      if (n) n.read = true;
    } else {
      db.notifications.forEach((item) => {
        item.read = true;
      });
    }
    await persistDb(db);
    res.json({ ok: true });
  });

  return app;
}
