import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  ActivityLog,
  Category,
  ChatConversation,
  ChatMessage,
  Collection,
  Coupon,
  CustomerAddress,
  NotificationItem,
  Order,
  Product,
  Review,
  ShippingZone,
  StoreSettings,
  WebsiteContent,
  InventoryTransaction,
  NewsletterSubscriber,
} from '../types/ecommerce.ts';

export interface StoredCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  addresses: CustomerAddress[];
  createdAt: string;
}

export interface StoreDatabase {
  sessionSecret?: string;
  adminCredentialHash: string | null;
  customers: StoredCustomer[];
  categories: Category[];
  collections: Collection[];
  products: Product[];
  shippingZones: ShippingZone[];
  orders: Order[];
  coupons: Coupon[];
  reviews: Review[];
  inventoryTransactions: InventoryTransaction[];
  websiteContent: WebsiteContent;
  chatConversations: ChatConversation[];
  chatMessages: ChatMessage[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
  settings: StoreSettings;
  newsletterSubscribers: NewsletterSubscriber[];
  uploadedFiles?: Record<string, string>;
}

export const IS_SERVERLESS = Boolean(
  process.env['VERCEL'] ||
    process.env['VERCEL_ENV'] ||
    process.env['AWS_LAMBDA_FUNCTION_NAME'],
);

const DATA_DIR = IS_SERVERLESS
  ? '/tmp/maison-qamar-data'
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const KV_KEY = 'maison_qamar_store_v1';

const ephemeralFallbackSecret = crypto.randomBytes(32).toString('hex');

export type PersistenceMode = 'kv-redis' | 'vercel-tmp' | 'local-file';

function getKvConfig(): { url: string; token: string } | null {
  const url =
    process.env['KV_REST_API_URL']?.trim() ||
    process.env['UPSTASH_REDIS_REST_URL']?.trim() ||
    '';
  const token =
    process.env['KV_REST_API_TOKEN']?.trim() ||
    process.env['UPSTASH_REDIS_REST_TOKEN']?.trim() ||
    '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

export function getPersistenceMode(): PersistenceMode {
  if (getKvConfig()) return 'kv-redis';
  return IS_SERVERLESS ? 'vercel-tmp' : 'local-file';
}

function getSessionSecret(): string {
  const envSecret = process.env['SESSION_SECRET']?.trim();
  if (envSecret) return envSecret;
  const adminPass = process.env['ADMIN_PASSCODE']?.trim();
  if (adminPass) {
    return crypto
      .createHmac('sha256', 'maison-qamar-session-key')
      .update(adminPass)
      .digest('hex');
  }
  if (cachedDb?.sessionSecret) return cachedDb.sessionSecret;
  return ephemeralFallbackSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, key] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export interface TokenPayload {
  role: 'admin' | 'customer';
  sub: string;
  email: string;
  exp: number;
}

export function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function createInitialData(): StoreDatabase {
  const categories: Category[] = [
    {
      id: 'cat-women',
      slug: 'womens-tailoring',
      nameEn: "Women's Tailoring",
      nameAr: 'التفصيل النسائي',
      image: '/src/assets/images/product_linen_blazer_1797422145241.jpg',
      sortOrder: 1,
      active: true,
    },
    {
      id: 'cat-dresses',
      slug: 'evening-dresses',
      nameEn: 'Evening & Silk',
      nameAr: 'فساتين السهرة والحرير',
      image: '/src/assets/images/collection_evening_silk_1797422145381.jpg',
      sortOrder: 2,
      active: true,
    },
    {
      id: 'cat-kaftans',
      slug: 'kaftans-modest',
      nameEn: 'Kaftans & Modest',
      nameAr: 'القفاطين والأزياء المحتشمة',
      image: '/src/assets/images/product_embroidered_kaftan_1797422146553.jpg',
      sortOrder: 3,
      active: true,
    },
    {
      id: 'cat-men',
      slug: 'mens-knitwear',
      nameEn: "Men's Knitwear & Trousers",
      nameAr: 'الأزياء الرجالية المحبوكة',
      image: '/src/assets/images/product_cashmere_knit_1797422145139.jpg',
      sortOrder: 4,
      active: true,
    },
    {
      id: 'cat-leather',
      slug: 'leather-accessories',
      nameEn: 'Leather & Accessories',
      nameAr: 'الجلود والإكسسوارات',
      image: '/src/assets/images/product_leather_tote_1797422145805.jpg',
      sortOrder: 5,
      active: true,
    },
    {
      id: 'cat-outerwear',
      slug: 'outerwear-coats',
      nameEn: 'Atelier Outerwear',
      nameAr: 'المعاطف الفاخرة',
      image: '/src/assets/images/hero_atelier_campaign_1797422143988.jpg',
      sortOrder: 6,
      active: true,
    },
  ];

  const collections: Collection[] = [
    {
      id: 'col-dubai-resort',
      slug: 'dubai-limestone-resort',
      nameEn: 'Dubai Limestone Edit',
      nameAr: 'تشكيلة دبي ريزورت',
      descriptionEn: 'Breathable Italian linen, hand-finished silk kaftans, and architectural coats crafted for warm evenings from Dubai to Lahore.',
      descriptionAr: 'كتان إيطالي فاخر وقفاطين حريرية مطرزة يدوياً ومعاطف مصممة لأمسيات دبي ولاهور الراقية.',
      bannerImage: '/src/assets/images/hero_atelier_campaign_1797422143988.jpg',
      productIds: ['prod-1', 'prod-2', 'prod-5', 'prod-6'],
      sortOrder: 1,
      active: true,
      showOnHome: true,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    },
    {
      id: 'col-nocturne',
      slug: 'nocturne-silk-atelier',
      nameEn: 'Nocturne Silk Atelier',
      nameAr: 'أتيليه حرير المساء',
      descriptionEn: 'Fluid obsidian silk silhouettes and heirloom calfskin leather pieces designed for evening galas.',
      descriptionAr: 'تصاميم حريرية انسيابية باللون الأسود الفاحم وحقائب جلدية فاخرة للمناسبات المسائية.',
      bannerImage: '/src/assets/images/collection_evening_silk_1797422145381.jpg',
      productIds: ['prod-2', 'prod-4', 'prod-3'],
      sortOrder: 2,
      active: true,
      showOnHome: true,
      startDate: '2026-02-01',
      endDate: '2026-12-31',
    },
    {
      id: 'col-heritage-cashmere',
      slug: 'heritage-cashmere',
      nameEn: 'Heritage Cashmere & Wool',
      nameAr: 'تراث الكشمير والصوف',
      descriptionEn: 'Fine combed cashmere knitwear paired with precision double-pleated tailoring.',
      descriptionAr: 'أزياء من الكشمير الخالص والصوف الممشط بدقة خياطة كلاسيكية عالية.',
      bannerImage: '/src/assets/images/product_cashmere_knit_1797422145139.jpg',
      productIds: ['prod-1', 'prod-3', 'prod-6'],
      sortOrder: 3,
      active: true,
      showOnHome: true,
      startDate: '2026-01-15',
      endDate: '2026-12-31',
    },
  ];

  const products: Product[] = [
    {
      id: 'prod-1',
      slug: 'al-serkal-double-breasted-linen-blazer',
      nameEn: 'Alserkal Double-Breasted Linen Blazer',
      nameAr: 'بليزر السركال الكتاني مزدوج الصدر',
      descriptionEn:
        'Cut from heavyweight Belgian-Italian washed linen with natural horn buttons, half-canvas chest construction, and breathable cupro lining tailored for warm cosmopolitan climates.',
      descriptionAr:
        'مفصل من الكتان الإيطالي الفاخر مع أزرار طبيعية وبطانة حريرية خفيفة، يمنحك إطلالة رسمية مريحة ومناسبة للأجواء الدافئة.',
      categoryId: 'cat-women',
      collectionIds: ['col-dubai-resort', 'col-heritage-cashmere'],
      images: [
        {
          id: 'img-1a',
          url: '/src/assets/images/product_linen_blazer_1797422145241.jpg',
          altEn: 'Stone ivory double-breasted linen blazer front view',
          altAr: 'بليزر كتاني بلون العاج مزدوج الصدر',
          isPrimary: true,
        },
        {
          id: 'img-1b',
          url: '/src/assets/images/hero_atelier_campaign_1797422143988.jpg',
          altEn: 'Tailored styling in limestone courtyard',
          altAr: 'تنسيق البليزر في الإطلالة الخارجية',
          isPrimary: false,
        },
      ],
      priceUsd: 480,
      salePriceUsd: null,
      variants: [
        { id: 'v-1-s-iv', size: 'S', color: 'Stone Ivory', colorHex: '#EAE4D7', sku: 'MQ-BLZ-IV-S', stock: 12, reserved: 1 },
        { id: 'v-1-m-iv', size: 'M', color: 'Stone Ivory', colorHex: '#EAE4D7', sku: 'MQ-BLZ-IV-M', stock: 18, reserved: 2 },
        { id: 'v-1-l-iv', size: 'L', color: 'Stone Ivory', colorHex: '#EAE4D7', sku: 'MQ-BLZ-IV-L', stock: 9, reserved: 0 },
        { id: 'v-1-m-bk', size: 'M', color: 'Obsidian', colorHex: '#171717', sku: 'MQ-BLZ-BK-M', stock: 4, reserved: 0 },
        { id: 'v-1-l-bk', size: 'L', color: 'Obsidian', colorHex: '#171717', sku: 'MQ-BLZ-BK-L', stock: 7, reserved: 0 },
      ],
      status: 'published',
      featured: true,
      newArrival: true,
      bestSeller: true,
      tags: ['linen', 'tailoring', 'summer', 'dubai'],
      seoTitle: 'Alserkal Linen Blazer | Maison Qamar',
      seoDescription: 'Luxury stone ivory double-breasted linen blazer with international delivery.',
      soldCount: 42,
      createdAt: daysAgoIso(18),
    },
    {
      id: 'prod-2',
      slug: 'nocturne-draped-silk-evening-gown',
      nameEn: 'Nocturne Draped Silk Evening Gown',
      nameAr: 'فستان سهرة نوكتورن من الحرير المنسدل',
      descriptionEn:
        'Floor-sweeping 30-momme mulberry silk satin gown with architectural bias-cut pleating at the bodice and fluid evening movement.',
      descriptionAr:
        'فستان سهرة طويل من الحرير الخالص بتفاصيل طيات هندسية عند الصدر وانسيابية فاخرة تليق بأرقى المناسبات.',
      categoryId: 'cat-dresses',
      collectionIds: ['col-nocturne', 'col-dubai-resort'],
      images: [
        {
          id: 'img-2a',
          url: '/src/assets/images/collection_evening_silk_1797422145381.jpg',
          altEn: 'Obsidian black draped silk evening gown',
          altAr: 'فستان سهرة أسود من الحرير المنسدل',
          isPrimary: true,
        },
      ],
      priceUsd: 890,
      salePriceUsd: 760,
      variants: [
        { id: 'v-2-s-bk', size: 'S', color: 'Obsidian Black', colorHex: '#171717', sku: 'MQ-GWN-BK-S', stock: 6, reserved: 0 },
        { id: 'v-2-m-bk', size: 'M', color: 'Obsidian Black', colorHex: '#171717', sku: 'MQ-GWN-BK-M', stock: 10, reserved: 1 },
        { id: 'v-2-l-bk', size: 'L', color: 'Obsidian Black', colorHex: '#171717', sku: 'MQ-GWN-BK-L', stock: 5, reserved: 0 },
        { id: 'v-2-xl-bk', size: 'XL', color: 'Obsidian Black', colorHex: '#171717', sku: 'MQ-GWN-BK-XL', stock: 2, reserved: 0 },
      ],
      status: 'published',
      featured: true,
      newArrival: true,
      bestSeller: true,
      tags: ['silk', 'evening', 'gown'],
      seoTitle: 'Nocturne Draped Silk Gown | Maison Qamar',
      seoDescription: 'Pure mulberry silk evening dress in obsidian black.',
      soldCount: 31,
      createdAt: daysAgoIso(12),
    },
    {
      id: 'prod-3',
      slug: 'karakoram-camel-cashmere-knit-ensemble',
      nameEn: 'Karakoram Camel Cashmere Knit',
      nameAr: 'كنزة كشمير كاراكورام بلون الجمل',
      descriptionEn:
        'Two-ply combed Himalayan cashmere crewneck sweater knitted in a fine 12-gauge rib, offering weightless warmth and enduring structure.',
      descriptionAr:
        'كنزة رجالية ونسائية من الكشمير الخالص الممشط بدقة، تمنحك دفئاً خفيفاً وملمساً ناعماً يدوم طويلاً.',
      categoryId: 'cat-men',
      collectionIds: ['col-heritage-cashmere', 'col-nocturne'],
      images: [
        {
          id: 'img-3a',
          url: '/src/assets/images/product_cashmere_knit_1797422145139.jpg',
          altEn: 'Camel cashmere knit sweater with charcoal wool trousers',
          altAr: 'كنزة كشمير بلون الجمل مع بنطال صوف رمادي',
          isPrimary: true,
        },
      ],
      priceUsd: 395,
      salePriceUsd: null,
      variants: [
        { id: 'v-3-s-cm', size: 'S', color: 'Warm Camel', colorHex: '#C19A6B', sku: 'MQ-KNT-CM-S', stock: 14, reserved: 0 },
        { id: 'v-3-m-cm', size: 'M', color: 'Warm Camel', colorHex: '#C19A6B', sku: 'MQ-KNT-CM-M', stock: 16, reserved: 1 },
        { id: 'v-3-l-cm', size: 'L', color: 'Warm Camel', colorHex: '#C19A6B', sku: 'MQ-KNT-CM-L', stock: 11, reserved: 0 },
        { id: 'v-3-xl-cm', size: 'XL', color: 'Warm Camel', colorHex: '#C19A6B', sku: 'MQ-KNT-CM-XL', stock: 8, reserved: 0 },
        { id: 'v-3-m-ch', size: 'M', color: 'Charcoal', colorHex: '#333538', sku: 'MQ-KNT-CH-M', stock: 3, reserved: 0 },
      ],
      status: 'published',
      featured: true,
      newArrival: false,
      bestSeller: true,
      tags: ['cashmere', 'knitwear', 'menswear'],
      seoTitle: 'Karakoram Cashmere Knit | Maison Qamar',
      seoDescription: 'Fine combed camel cashmere knitwear with international shipping.',
      soldCount: 54,
      createdAt: daysAgoIso(25),
    },
    {
      id: 'prod-4',
      slug: 'palm-atelier-calfskin-tote',
      nameEn: 'Palm Atelier Calfskin Tote',
      nameAr: 'حقيبة جلد العجل بالم أتيليه',
      descriptionEn:
        'Hand-stitched full-grain espresso calfskin architectural tote finished with brushed champagne brass buckles, suede lining, and detachable shoulder strap.',
      descriptionAr:
        'حقيبة يد مصنوعة يدوياً من جلد العجل الفاخر بلون الإسبريسو مع لمسات نحاسية مصقولة وبطانة من الشامواه وحزام كتف قابل للإزالة.',
      categoryId: 'cat-leather',
      collectionIds: ['col-nocturne'],
      images: [
        {
          id: 'img-4a',
          url: '/src/assets/images/product_leather_tote_1797422145805.jpg',
          altEn: 'Espresso brown full-grain calfskin leather tote bag',
          altAr: 'حقيبة جلدية فاخرة بلون الإسبريسو',
          isPrimary: true,
        },
      ],
      priceUsd: 640,
      salePriceUsd: 575,
      variants: [
        { id: 'v-4-os-es', size: 'One Size', color: 'Espresso Brown', colorHex: '#422C21', sku: 'MQ-BAG-ES-OS', stock: 9, reserved: 0 },
        { id: 'v-4-os-bk', size: 'One Size', color: 'Obsidian', colorHex: '#171717', sku: 'MQ-BAG-BK-OS', stock: 5, reserved: 0 },
      ],
      status: 'published',
      featured: true,
      newArrival: true,
      bestSeller: false,
      tags: ['leather', 'handbag', 'accessories'],
      seoTitle: 'Palm Atelier Calfskin Tote | Maison Qamar',
      seoDescription: 'Full-grain espresso calfskin luxury leather tote.',
      soldCount: 19,
      createdAt: daysAgoIso(7),
    },
    {
      id: 'prod-5',
      slug: 'lahore-embroidered-silk-linen-kaftan',
      nameEn: 'Lahore Embroidered Silk-Linen Kaftan',
      nameAr: 'قفطان لاهور المطرز من الحرير والكتان',
      descriptionEn:
        'Artisanal tonal geometric threadwork embroidered over airy champagne silk-linen weave, honoring South Asian needlecraft within a serene contemporary silhouette.',
      descriptionAr:
        'قفطان فاخر يجمع بين الحرير والكتان بلون الشمبانيا مع تطريز هندسي دقيق مستوحى من الحرفية اليدوية الأصيلة بتصميم معاصر هادئ.',
      categoryId: 'cat-kaftans',
      collectionIds: ['col-dubai-resort'],
      images: [
        {
          id: 'img-5a',
          url: '/src/assets/images/product_embroidered_kaftan_1797422146553.jpg',
          altEn: 'Champagne ivory embroidered silk-linen kaftan',
          altAr: 'قفطان مطرز بلون الشمبانيا والعاج',
          isPrimary: true,
        },
      ],
      priceUsd: 420,
      salePriceUsd: null,
      variants: [
        { id: 'v-5-s-ch', size: 'S', color: 'Champagne Ivory', colorHex: '#E7DEC8', sku: 'MQ-KFT-CH-S', stock: 11, reserved: 0 },
        { id: 'v-5-m-ch', size: 'M', color: 'Champagne Ivory', colorHex: '#E7DEC8', sku: 'MQ-KFT-CH-M', stock: 15, reserved: 1 },
        { id: 'v-5-l-ch', size: 'L', color: 'Champagne Ivory', colorHex: '#E7DEC8', sku: 'MQ-KFT-CH-L', stock: 12, reserved: 0 },
        { id: 'v-5-xl-ch', size: 'XL', color: 'Champagne Ivory', colorHex: '#E7DEC8', sku: 'MQ-KFT-CH-XL', stock: 6, reserved: 0 },
      ],
      status: 'published',
      featured: true,
      newArrival: true,
      bestSeller: true,
      tags: ['kaftan', 'embroidered', 'modest', 'pakistan'],
      seoTitle: 'Lahore Embroidered Silk-Linen Kaftan | Maison Qamar',
      seoDescription: 'Hand-embroidered champagne silk-linen kaftan.',
      soldCount: 38,
      createdAt: daysAgoIso(4),
    },
    {
      id: 'prod-6',
      slug: 'jumeirah-double-faced-wool-trench',
      nameEn: 'Jumeirah Double-Faced Wool Trench',
      nameAr: 'معطف جميرا من الصوف المزدوج',
      descriptionEn:
        'Unlined hand-split double-faced virgin wool trench coat in desert sand, complete with detachable silk-jacquard neck drape and storm belt.',
      descriptionAr:
        'معطف ترينش طويل من الصوف البكر المزدوج بلون رمال الصحراء مع وشاح حريري متناسق وحزام خصر أنيق.',
      categoryId: 'cat-outerwear',
      collectionIds: ['col-dubai-resort', 'col-heritage-cashmere'],
      images: [
        {
          id: 'img-6a',
          url: '/src/assets/images/hero_atelier_campaign_1797422143988.jpg',
          altEn: 'Desert sand wool trench coat editorial look',
          altAr: 'معطف صوف بلون الرمل في جلسة تصوير',
          isPrimary: true,
        },
      ],
      priceUsd: 780,
      salePriceUsd: 695,
      variants: [
        { id: 'v-6-s-sd', size: 'S', color: 'Desert Sand', colorHex: '#C2A886', sku: 'MQ-TRN-SD-S', stock: 5, reserved: 0 },
        { id: 'v-6-m-sd', size: 'M', color: 'Desert Sand', colorHex: '#C2A886', sku: 'MQ-TRN-SD-M', stock: 8, reserved: 0 },
        { id: 'v-6-l-sd', size: 'L', color: 'Desert Sand', colorHex: '#C2A886', sku: 'MQ-TRN-SD-L', stock: 4, reserved: 0 },
        { id: 'v-6-xl-sd', size: 'XL', color: 'Desert Sand', colorHex: '#C2A886', sku: 'MQ-TRN-SD-XL', stock: 0, reserved: 0 },
      ],
      status: 'published',
      featured: false,
      newArrival: true,
      bestSeller: false,
      tags: ['coat', 'trench', 'wool', 'outerwear'],
      seoTitle: 'Jumeirah Double-Faced Wool Trench | Maison Qamar',
      seoDescription: 'Desert sand double-faced virgin wool trench coat.',
      soldCount: 24,
      createdAt: daysAgoIso(2),
    },
  ];

  const shippingZones: ShippingZone[] = [
    {
      id: 'zone-pk',
      nameEn: 'Pakistan Nationwide',
      nameAr: 'توصيل لجميع أنحاء باكستان',
      countries: ['Pakistan'],
      rateUsd: 8,
      freeThresholdUsd: 180,
      minOrderUsd: 0,
      estimatedDaysEn: '2–4 business days',
      estimatedDaysAr: '2 إلى 4 أيام عمل',
      codEnabled: true,
      active: true,
    },
    {
      id: 'zone-uae',
      nameEn: 'United Arab Emirates (Dubai & All Emirates)',
      nameAr: 'الإمارات العربية المتحدة (دبي وجميع الإمارات)',
      countries: ['United Arab Emirates'],
      rateUsd: 15,
      freeThresholdUsd: 250,
      minOrderUsd: 0,
      estimatedDaysEn: '1–3 business days',
      estimatedDaysAr: '1 إلى 3 أيام عمل',
      codEnabled: true,
      active: true,
    },
    {
      id: 'zone-me',
      nameEn: 'Middle East (GCC & Levant)',
      nameAr: 'الشرق الأوسط ودول الخليج',
      countries: ['Saudi Arabia', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Jordan'],
      rateUsd: 25,
      freeThresholdUsd: 350,
      minOrderUsd: 0,
      estimatedDaysEn: '3–5 business days',
      estimatedDaysAr: '3 إلى 5 أيام عمل',
      codEnabled: true,
      active: true,
    },
    {
      id: 'zone-uk',
      nameEn: 'United Kingdom',
      nameAr: 'المملكة المتحدة',
      countries: ['United Kingdom'],
      rateUsd: 30,
      freeThresholdUsd: 450,
      minOrderUsd: 0,
      estimatedDaysEn: '4–6 business days',
      estimatedDaysAr: '4 إلى 6 أيام عمل',
      codEnabled: false,
      active: true,
    },
    {
      id: 'zone-us',
      nameEn: 'United States & Canada',
      nameAr: 'الولايات المتحدة وكندا',
      countries: ['United States', 'Canada'],
      rateUsd: 35,
      freeThresholdUsd: 500,
      minOrderUsd: 0,
      estimatedDaysEn: '4–7 business days',
      estimatedDaysAr: '4 إلى 7 أيام عمل',
      codEnabled: false,
      active: true,
    },
    {
      id: 'zone-eu',
      nameEn: 'European Union',
      nameAr: 'الاتحاد الأوروبي',
      countries: ['France', 'Germany', 'Italy', 'Spain', 'Netherlands', 'Switzerland'],
      rateUsd: 32,
      freeThresholdUsd: 480,
      minOrderUsd: 0,
      estimatedDaysEn: '4–7 business days',
      estimatedDaysAr: '4 إلى 7 أيام عمل',
      codEnabled: false,
      active: true,
    },
    {
      id: 'zone-row',
      nameEn: 'Rest of the World',
      nameAr: 'باقي دول العالم',
      countries: ['Other International'],
      rateUsd: 45,
      freeThresholdUsd: 650,
      minOrderUsd: 0,
      estimatedDaysEn: '6–10 business days',
      estimatedDaysAr: '6 إلى 10 أيام عمل',
      codEnabled: false,
      active: true,
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-1001',
      orderNumber: 'MQ-2026-1001',
      customerName: 'Amira Al Maktoum',
      customerEmail: 'amira@example.ae',
      customerPhone: '+971 50 482 1190',
      country: 'United Arab Emirates',
      city: 'Dubai',
      state: 'Dubai',
      address: 'Villa 14, Jumeirah Bay Island',
      postalCode: '00000',
      instructions: 'Call concierge 15 minutes prior to arrival',
      shippingZoneId: 'zone-uae',
      shippingZoneNameEn: 'United Arab Emirates (Dubai & All Emirates)',
      shippingZoneNameAr: 'الإمارات العربية المتحدة (دبي وجميع الإمارات)',
      deliveryType: 'international',
      shippingCostUsd: 0,
      subtotalUsd: 760,
      discountUsd: 0,
      totalUsd: 760,
      paymentMethod: 'apple_pay',
      paymentStatus: 'Paid',
      paymentMode: 'test_gateway',
      paymentReference: 'TXN-AP-884120',
      orderStatus: 'Delivered',
      trackingNumber: 'DXB-9940218',
      shippingProvider: 'DHL Express',
      estimatedDeliveryDate: daysAgoIso(11).slice(0, 10),
      shippedAt: daysAgoIso(13),
      items: [
        {
          productId: 'prod-2',
          variantId: 'v-2-m-bk',
          sku: 'MQ-GWN-BK-M',
          nameEn: 'Nocturne Draped Silk Evening Gown',
          nameAr: 'فستان سهرة نوكتورن من الحرير المنسدل',
          image: '/src/assets/images/collection_evening_silk_1797422145381.jpg',
          size: 'M',
          color: 'Obsidian Black',
          unitPriceUsd: 760,
          quantity: 1,
          totalPriceUsd: 760,
        },
      ],
      statusHistory: [
        { status: 'Order Placed', note: 'Order received via Apple Pay (Test Mode)', timestamp: daysAgoIso(15) },
        { status: 'Order Confirmed', note: 'Payment verified and atelier confirmed', timestamp: daysAgoIso(14) },
        { status: 'Dispatched', note: 'Handed over to DHL Express', timestamp: daysAgoIso(13) },
        { status: 'Delivered', note: 'Signed by recipient in Dubai', timestamp: daysAgoIso(11) },
      ],
      createdAt: daysAgoIso(15),
    },
    {
      id: 'ord-1002',
      orderNumber: 'MQ-2026-1002',
      customerName: 'Zainab Tariq',
      customerEmail: 'zainab@example.pk',
      customerPhone: '+92 300 8429104',
      country: 'Pakistan',
      city: 'Lahore',
      state: 'Punjab',
      address: '42-B, Gulberg III',
      postalCode: '54660',
      shippingZoneId: 'zone-pk',
      shippingZoneNameEn: 'Pakistan Nationwide',
      shippingZoneNameAr: 'توصيل لجميع أنحاء باكستان',
      deliveryType: 'pakistan',
      shippingCostUsd: 0,
      subtotalUsd: 420,
      discountUsd: 42,
      couponCode: 'WELCOME10',
      totalUsd: 378,
      paymentMethod: 'cod',
      paymentStatus: 'Pending',
      paymentMode: 'cod',
      paymentReference: 'COD-PK-1002',
      orderStatus: 'In Transit',
      trackingNumber: 'TCS-PK-771204',
      shippingProvider: 'TCS Overland Express',
      estimatedDeliveryDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      shippedAt: daysAgoIso(2),
      items: [
        {
          productId: 'prod-5',
          variantId: 'v-5-m-ch',
          sku: 'MQ-KFT-CH-M',
          nameEn: 'Lahore Embroidered Silk-Linen Kaftan',
          nameAr: 'قفطان لاهور المطرز من الحرير والكتان',
          image: '/src/assets/images/product_embroidered_kaftan_1797422146553.jpg',
          size: 'M',
          color: 'Champagne Ivory',
          unitPriceUsd: 420,
          quantity: 1,
          totalPriceUsd: 420,
        },
      ],
      statusHistory: [
        { status: 'Order Placed', note: 'Cash on Delivery order placed', timestamp: daysAgoIso(3) },
        { status: 'Order Confirmed', note: 'Confirmed by Lahore dispatch team', timestamp: daysAgoIso(3) },
        { status: 'Packed', note: 'Gift-wrapped in atelier box', timestamp: daysAgoIso(2) },
        { status: 'In Transit', note: 'Departed Karachi hub toward Lahore', timestamp: daysAgoIso(1) },
      ],
      createdAt: daysAgoIso(3),
    },
    {
      id: 'ord-1003',
      orderNumber: 'MQ-2026-1003',
      customerName: 'Daniel Vance',
      customerEmail: 'dvance@example.co.uk',
      customerPhone: '+44 7700 900412',
      country: 'United Kingdom',
      city: 'London',
      state: 'Greater London',
      address: '19 Mount Street, Mayfair',
      postalCode: 'W1K 2RN',
      shippingZoneId: 'zone-uk',
      shippingZoneNameEn: 'United Kingdom',
      shippingZoneNameAr: 'المملكة المتحدة',
      deliveryType: 'international',
      shippingCostUsd: 30,
      subtotalUsd: 395,
      discountUsd: 0,
      totalUsd: 425,
      paymentMethod: 'card',
      paymentStatus: 'Paid',
      paymentMode: 'test_gateway',
      paymentReference: 'TXN-CRD-552901',
      orderStatus: 'Processing',
      items: [
        {
          productId: 'prod-3',
          variantId: 'v-3-m-cm',
          sku: 'MQ-KNT-CM-M',
          nameEn: 'Karakoram Camel Cashmere Knit',
          nameAr: 'كنزة كشمير كاراكورام بلون الجمل',
          image: '/src/assets/images/product_cashmere_knit_1797422145139.jpg',
          size: 'M',
          color: 'Warm Camel',
          unitPriceUsd: 395,
          quantity: 1,
          totalPriceUsd: 395,
        },
      ],
      statusHistory: [
        { status: 'Order Placed', note: 'International card payment received (Test Mode)', timestamp: daysAgoIso(1) },
        { status: 'Order Confirmed', note: 'Stock reserved', timestamp: daysAgoIso(1) },
        { status: 'Processing', note: 'Preparing international airway bill', timestamp: daysAgoIso(0) },
      ],
      createdAt: daysAgoIso(1),
    },
    {
      id: 'ord-1004',
      orderNumber: 'MQ-2026-1004',
      customerName: 'Noura Al Saud',
      customerEmail: 'noura@example.sa',
      customerPhone: '+966 55 812 3340',
      country: 'Saudi Arabia',
      city: 'Riyadh',
      state: 'Riyadh Province',
      address: 'Al Olaya District, Street 18',
      postalCode: '12214',
      shippingZoneId: 'zone-me',
      shippingZoneNameEn: 'Middle East (GCC & Levant)',
      shippingZoneNameAr: 'الشرق الأوسط ودول الخليج',
      deliveryType: 'international',
      shippingCostUsd: 0,
      subtotalUsd: 1055,
      discountUsd: 0,
      totalUsd: 1055,
      paymentMethod: 'google_pay',
      paymentStatus: 'Paid',
      paymentMode: 'test_gateway',
      paymentReference: 'TXN-GP-209112',
      orderStatus: 'Delivered',
      trackingNumber: 'ARAMEX-912044',
      shippingProvider: 'Aramex Priority',
      estimatedDeliveryDate: daysAgoIso(5).slice(0, 10),
      shippedAt: daysAgoIso(7),
      items: [
        {
          productId: 'prod-1',
          variantId: 'v-1-m-iv',
          sku: 'MQ-BLZ-IV-M',
          nameEn: 'Alserkal Double-Breasted Linen Blazer',
          nameAr: 'بليزر السركال الكتاني مزدوج الصدر',
          image: '/src/assets/images/product_linen_blazer_1797422145241.jpg',
          size: 'M',
          color: 'Stone Ivory',
          unitPriceUsd: 480,
          quantity: 1,
          totalPriceUsd: 480,
        },
        {
          productId: 'prod-4',
          variantId: 'v-4-os-es',
          sku: 'MQ-BAG-ES-OS',
          nameEn: 'Palm Atelier Calfskin Tote',
          nameAr: 'حقيبة جلد العجل بالم أتيليه',
          image: '/src/assets/images/product_leather_tote_1797422145805.jpg',
          size: 'One Size',
          color: 'Espresso Brown',
          unitPriceUsd: 575,
          quantity: 1,
          totalPriceUsd: 575,
        },
      ],
      statusHistory: [
        { status: 'Order Placed', note: 'Order placed via Google Pay (Test Mode)', timestamp: daysAgoIso(9) },
        { status: 'Delivered', note: 'Delivered to Riyadh', timestamp: daysAgoIso(5) },
      ],
      createdAt: daysAgoIso(9),
    },
  ];

  const coupons: Coupon[] = [
    {
      id: 'coup-1',
      code: 'WELCOME10',
      type: 'percentage',
      value: 10,
      minOrderUsd: 150,
      maxUses: 500,
      usedCount: 18,
      active: true,
      expiresAt: '2027-12-31',
    },
    {
      id: 'coup-2',
      code: 'DUBAI50',
      type: 'fixed',
      value: 50,
      minOrderUsd: 400,
      maxUses: 200,
      usedCount: 7,
      active: true,
      expiresAt: '2027-06-30',
    },
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      productId: 'prod-1',
      customerName: 'Laila Mansoor',
      customerEmail: 'laila@example.ae',
      rating: 5,
      title: 'Impeccable drape in Dubai heat',
      comment: 'The Belgian linen holds its architectural line without wrinkling excessively, and the ivory tone looks extraordinary.',
      approved: true,
      createdAt: daysAgoIso(6),
    },
    {
      id: 'rev-2',
      productId: 'prod-5',
      customerName: 'Ayesha Khan',
      customerEmail: 'ayesha@example.pk',
      rating: 5,
      title: 'Heirloom embroidery',
      comment: 'Delivered to Islamabad in two days via COD. The tonal stitching is subtle and elevated.',
      approved: true,
      createdAt: daysAgoIso(3),
    },
  ];

  const websiteContent: WebsiteContent = {
    heroTitleEn: 'Quiet Luxury, Tailored Across Continents',
    heroTitleAr: 'فخامة هادئة بتفصيل عابر للقارات',
    heroSubtitleEn:
      'Architectural silhouettes in Belgian linen, Himalayan cashmere, and mulberry silk. Crafted for Dubai, Pakistan, and discerning wardrobes worldwide.',
    heroSubtitleAr:
      'تصاميم هندسية راقية من الكتان البلجيكي والكشمير الخالص والحرير الطبيعي، مصممة لعملائنا في دبي وباكستان والعالم.',
    heroImage: '/src/assets/images/hero_atelier_campaign_1797422143988.jpg',
    heroPrimaryCtaEn: 'Shop Collection',
    heroPrimaryCtaAr: 'تسوق التشكيلة',
    heroSecondaryCtaEn: 'Explore New Arrivals',
    heroSecondaryCtaAr: 'اكتشف وصل حديثاً',
    promoBannerEn: 'Complimentary Express Shipping on UAE orders over $250 & Pakistan orders over $180 — Use WELCOME10',
    promoBannerAr: 'شحن سريع مجاني لطلبات الإمارات فوق 250$ وطلبات باكستان فوق 180$ — استخدم كود WELCOME10',
    promoActive: true,
    brandStoryTitleEn: 'From Lahore Ateliers to Dubai Courtyards',
    brandStoryTitleAr: 'من مشاغل لاهور إلى ساحات دبي المعمارية',
    brandStoryBodyEn:
      'Maison Qamar bridges heritage South Asian handwork with contemporary Middle Eastern and European minimalism. Every piece is priced transparently in USD and dispatched with full tracking.',
    brandStoryBodyAr:
      'تجمع دار قمر بين الحرفية اليدوية الأصيلة والبساطة المعمارية المعاصرة. جميع القطع مسعرة بوضوح بالدولار الأمريكي مع تتبع كامل للشحنات.',
    contactEmail: 'concierge@maisonqamar.com',
    contactPhone: '+971 4 512 8890 / +92 21 358 4410',
    dubaiAddressEn: 'Alserkal Avenue, Warehouse 48, Al Quoz, Dubai, UAE',
    dubaiAddressAr: 'السركال أفنيو، مستودع 48، القوز، دبي، الإمارات العربية المتحدة',
    karachiAddressEn: 'Clifton Block 4, Boat Basin Studio, Karachi, Pakistan',
    karachiAddressAr: 'كليفتون بلوك 4، استوديو بوت بيسن، كراتشي، باكستان',
    footerAboutEn:
      'International luxury fashion house serving Pakistan, Dubai, UAE, and global markets with transparent USD pricing and white-glove delivery.',
    footerAboutAr:
      'دار أزياء عالمية فاخرة تخدم باكستان ودبي والإمارات والأسواق الدولية بأسعار واضحة بالدولار وتوصيل موثوق.',
  };

  const chatConversations: ChatConversation[] = [
    {
      id: 'chat-1',
      customerName: 'Salma Al Hashimi',
      customerEmail: 'salma@example.ae',
      status: 'open',
      updatedAt: daysAgoIso(0),
      unreadAdmin: 1,
    },
  ];

  const chatMessages: ChatMessage[] = [
    {
      id: 'msg-1',
      conversationId: 'chat-1',
      sender: 'customer',
      senderName: 'Salma Al Hashimi',
      text: 'Hello, can the Nocturne Silk Gown be delivered to Abu Dhabi before Friday?',
      createdAt: daysAgoIso(0),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      type: 'order',
      titleEn: 'New International Order #MQ-2026-1003',
      titleAr: 'طلب دولي جديد #MQ-2026-1003',
      messageEn: 'Daniel Vance placed an order for $425.00 to London, UK.',
      messageAr: 'قام دانيال فانس بطلب بقيمة 425.00$ إلى لندن، المملكة المتحدة.',
      read: false,
      link: '/admin/orders',
      createdAt: daysAgoIso(1),
    },
    {
      id: 'notif-2',
      type: 'stock',
      titleEn: 'Low Stock Alert: Jumeirah Wool Trench (XL)',
      titleAr: 'تنبيه مخزون منخفض: معطف جميرا (XL)',
      messageEn: 'Variant MQ-TRN-SD-XL is currently out of stock (0 remaining).',
      messageAr: 'المقاس MQ-TRN-SD-XL غير متوفر حالياً (0 متبقي).',
      read: false,
      link: '/admin/inventory',
      createdAt: daysAgoIso(1),
    },
    {
      id: 'notif-3',
      type: 'chat',
      titleEn: 'New Concierge Message from Salma Al Hashimi',
      titleAr: 'رسالة جديدة من سلمى الهاشمي',
      messageEn: 'Asking about Abu Dhabi delivery timeline for Nocturne Silk Gown.',
      messageAr: 'استفسار حول موعد التوصيل إلى أبوظبي لفستان نوكتورن.',
      read: false,
      link: '/admin/chat',
      createdAt: daysAgoIso(0),
    },
  ];

  const activityLogs: ActivityLog[] = [
    {
      id: 'log-1',
      actor: 'System',
      action: 'Storefront Initialized',
      details: 'Bilingual catalog, 7 international shipping zones, and USD pricing active.',
      createdAt: daysAgoIso(15),
    },
  ];

  const inventoryTransactions: InventoryTransaction[] = [
    {
      id: 'inv-1',
      productId: 'prod-5',
      productName: 'Lahore Embroidered Silk-Linen Kaftan',
      variantId: 'v-5-m-ch',
      sku: 'MQ-KFT-CH-M',
      delta: -1,
      reason: 'Order MQ-2026-1002 placed (COD)',
      actor: 'Checkout',
      createdAt: daysAgoIso(3),
    },
  ];

  const settings: StoreSettings = {
    storeNameEn: 'Maison Qamar',
    storeNameAr: 'دار قمر',
    currency: 'USD',
    customsNoteEn:
      'All prices and shipping fees are in USD ($). International shipments outside Pakistan and the UAE may be subject to local import duties or customs taxes determined by the destination country.',
    customsNoteAr:
      'جميع الأسعار ورسوم الشحن بالدولار الأمريكي ($). قد تخضع الشحنات الدولية خارج باكستان والإمارات لرسوم جمركية أو ضرائب استيراد محلية تحددها دولة الوجهة.',
    codGlobalEnabled: true,
    paymentGatewayMode: process.env['STRIPE_SECRET_KEY'] ? 'live' : 'sandbox',
    lowStockThreshold: 5,
    emailNotificationsEnabled: true,
  };

  return {
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    adminCredentialHash: null,
    customers: [],
    categories,
    collections,
    products,
    shippingZones,
    orders,
    coupons,
    reviews,
    inventoryTransactions,
    websiteContent,
    chatConversations,
    chatMessages,
    notifications,
    activityLogs,
    settings,
    newsletterSubscribers: [],
    uploadedFiles: {},
  };
}

let cachedDb: StoreDatabase | null = null;
let inFlightKvLoad: Promise<StoreDatabase> | null = null;

function readDiskDb(): StoreDatabase | null {
  if (!fs.existsSync(STORE_PATH)) return null;
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreDatabase;
    if (!parsed.sessionSecret) {
      parsed.sessionSecret = crypto.randomBytes(32).toString('hex');
      writeDiskDb(parsed);
    }
    return parsed;
  } catch (err) {
    console.error('Failed to parse store.json, reinitializing:', err);
    return null;
  }
}

function writeDiskDb(db: StoreDatabase): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Disk persistence warning:', err);
  }
}

export function getDb(): StoreDatabase {
  if (cachedDb) return cachedDb;
  const fromDisk = readDiskDb();
  if (fromDisk) {
    cachedDb = fromDisk;
    return cachedDb;
  }
  cachedDb = createInitialData();
  writeDiskDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: StoreDatabase): void {
  if (!db.sessionSecret) {
    db.sessionSecret = crypto.randomBytes(32).toString('hex');
  }
  cachedDb = db;
  writeDiskDb(db);
}

export async function ensureDb(): Promise<StoreDatabase> {
  const kv = getKvConfig();
  if (!kv) {
    return getDb();
  }
  if (inFlightKvLoad) {
    return inFlightKvLoad;
  }
  inFlightKvLoad = (async () => {
    try {
      const res = await fetch(kv.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kv.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['GET', KV_KEY]),
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: string | null };
        if (typeof json.result === 'string' && json.result.length > 0) {
          const parsed = JSON.parse(json.result) as StoreDatabase;
          let needsBackfill = false;
          if (!parsed.sessionSecret) {
            parsed.sessionSecret = crypto.randomBytes(32).toString('hex');
            needsBackfill = true;
          }
          cachedDb = parsed;
          writeDiskDb(parsed);
          if (needsBackfill) {
            await persistDb(parsed);
          }
          return parsed;
        }
        // Remote KV is empty: seed it from disk or initial data
        const seed = readDiskDb() || cachedDb || createInitialData();
        if (!seed.sessionSecret) {
          seed.sessionSecret = crypto.randomBytes(32).toString('hex');
        }
        await persistDb(seed);
        return seed;
      }
    } catch (err) {
      console.error('KV ensureDb error, falling back to local cache:', err);
    }
    return getDb();
  })().finally(() => {
    inFlightKvLoad = null;
  });

  return inFlightKvLoad;
}

export async function persistDb(db: StoreDatabase): Promise<void> {
  saveDb(db);
  const kv = getKvConfig();
  if (!kv) return;
  try {
    const res = await fetch(kv.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', KV_KEY, JSON.stringify(db)]),
    });
    if (!res.ok) {
      const txt = await res.text();
      console.error('KV persistDb failed:', res.status, txt);
    }
  } catch (err) {
    console.error('KV persistDb network error:', err);
  }
}

export function findShippingZoneForCountry(
  zones: ShippingZone[],
  country: string,
): ShippingZone | undefined {
  const active = zones.filter((z) => z.active);
  const direct = active.find((z) =>
    z.countries.some((c) => c.toLowerCase() === country.trim().toLowerCase()),
  );
  if (direct) return direct;
  return active.find((z) => z.id === 'zone-row') || active[active.length - 1];
}
