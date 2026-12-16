export type Language = 'en' | 'ar';

export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Dispatched'
  | 'In Transit'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'On Hold'
  | 'Returned';

export type PaymentMethod = 'cod' | 'card' | 'apple_pay' | 'google_pay';

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Failed'
  | 'Refunded'
  | 'Partially Refunded';

export interface ProductImage {
  id: string;
  url: string;
  altEn: string;
  altAr: string;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  stock: number;
  reserved: number;
}

export interface Product {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  categoryId: string;
  collectionIds: string[];
  images: ProductImage[];
  priceUsd: number;
  salePriceUsd?: number | null;
  variants: ProductVariant[];
  status: 'published' | 'draft' | 'archived';
  featured: boolean;
  newArrival: boolean;
  bestSeller: boolean;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  soldCount: number;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  image: string;
  sortOrder: number;
  active: boolean;
}

export interface Collection {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  bannerImage: string;
  productIds: string[];
  sortOrder: number;
  active: boolean;
  showOnHome: boolean;
  startDate?: string;
  endDate?: string;
}

export interface ShippingZone {
  id: string;
  nameEn: string;
  nameAr: string;
  countries: string[];
  rateUsd: number;
  freeThresholdUsd: number;
  minOrderUsd: number;
  estimatedDaysEn: string;
  estimatedDaysAr: string;
  codEnabled: boolean;
  active: boolean;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  sku: string;
  nameEn: string;
  nameAr: string;
  image: string;
  size: string;
  color: string;
  unitPriceUsd: number;
  quantity: number;
  totalPriceUsd: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  clientOrderKey?: string;
  customerId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  city: string;
  state: string;
  address: string;
  postalCode: string;
  instructions?: string;
  shippingZoneId: string;
  shippingZoneNameEn: string;
  shippingZoneNameAr: string;
  deliveryType: 'pakistan' | 'international';
  shippingCostUsd: number;
  subtotalUsd: number;
  discountUsd: number;
  couponCode?: string | null;
  totalUsd: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentMode: 'cod' | 'test_gateway' | 'live_gateway';
  paymentReference: string;
  orderStatus: OrderStatus;
  trackingNumber?: string;
  shippingProvider?: string;
  estimatedDeliveryDate?: string;
  shippedAt?: string;
  items: OrderItem[];
  statusHistory: OrderStatusEvent[];
  createdAt: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  country: string;
  city: string;
  state: string;
  address: string;
  postalCode: string;
  phone: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  addresses: CustomerAddress[];
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderUsd: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
}

export interface Review {
  id: string;
  productId: string;
  customerName: string;
  customerEmail: string;
  rating: number;
  title: string;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  productName: string;
  variantId: string;
  sku: string;
  delta: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface WebsiteContent {
  heroTitleEn: string;
  heroTitleAr: string;
  heroSubtitleEn: string;
  heroSubtitleAr: string;
  heroImage: string;
  heroPrimaryCtaEn: string;
  heroPrimaryCtaAr: string;
  heroSecondaryCtaEn: string;
  heroSecondaryCtaAr: string;
  promoBannerEn: string;
  promoBannerAr: string;
  promoActive: boolean;
  brandStoryTitleEn: string;
  brandStoryTitleAr: string;
  brandStoryBodyEn: string;
  brandStoryBodyAr: string;
  contactEmail: string;
  contactPhone: string;
  dubaiAddressEn: string;
  dubaiAddressAr: string;
  karachiAddressEn: string;
  karachiAddressAr: string;
  footerAboutEn: string;
  footerAboutAr: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: 'customer' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  customerName: string;
  customerEmail: string;
  status: 'open' | 'resolved';
  updatedAt: string;
  unreadAdmin: number;
}

export interface NotificationItem {
  id: string;
  type: 'order' | 'stock' | 'chat' | 'contact';
  titleEn: string;
  titleAr: string;
  messageEn: string;
  messageAr: string;
  read: boolean;
  link: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface StoreSettings {
  storeNameEn: string;
  storeNameAr: string;
  currency: 'USD';
  customsNoteEn: string;
  customsNoteAr: string;
  codGlobalEnabled: boolean;
  paymentGatewayMode: 'sandbox' | 'live';
  lowStockThreshold: number;
  emailNotificationsEnabled: boolean;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  image: string;
  size: string;
  color: string;
  sku: string;
  unitPriceUsd: number;
  quantity: number;
  maxStock: number;
}
