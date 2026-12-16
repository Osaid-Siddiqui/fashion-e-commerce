import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CartItem, Coupon, Product, ProductVariant } from '../types/ecommerce.ts';

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  appliedCoupon: Coupon | null;
  discountUsd: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  applyCoupon: (code: string) => Promise<{ ok: boolean; error?: string }>;
  removeCoupon: () => void;
  itemCount: number;
  subtotalUsd: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_KEY = 'mq_cart_items';
const WISHLIST_KEY = 'mq_wishlist_ids';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const subtotalUsd = Number(
    items.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0).toFixed(2),
  );

  const discountUsd = (() => {
    if (!appliedCoupon || subtotalUsd < appliedCoupon.minOrderUsd) return 0;
    return appliedCoupon.type === 'percentage'
      ? Number(((subtotalUsd * appliedCoupon.value) / 100).toFixed(2))
      : Math.min(subtotalUsd, appliedCoupon.value);
  })();

  const addToCart = (product: Product, variant: ProductVariant, quantity = 1) => {
    if (variant.stock <= 0) return;
    const price = product.salePriceUsd ?? product.priceUsd;
    const image =
      product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || '';

    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant.id
            ? { ...i, quantity: Math.min(variant.stock, i.quantity + quantity), maxStock: variant.stock }
            : i,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant.id,
          slug: product.slug,
          nameEn: product.nameEn,
          nameAr: product.nameAr,
          image,
          size: variant.size,
          color: variant.color,
          sku: variant.sku,
          unitPriceUsd: price,
          quantity: Math.min(variant.stock, quantity),
          maxStock: variant.stock,
        },
      ];
    });
    setDrawerOpen(true);
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(i.maxStock, quantity) }
          : i,
      ),
    );
  };

  const removeItem = (variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
  };

  const applyCoupon = async (code: string) => {
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotalUsd }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || 'Invalid coupon code' };
      }
      setAppliedCoupon(json.coupon);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to validate coupon right now.' };
    }
  };

  const removeCoupon = () => setAppliedCoupon(null);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        appliedCoupon,
        discountUsd,
        drawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        toggleWishlist,
        applyCoupon,
        removeCoupon,
        itemCount,
        subtotalUsd,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
