import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type {
  Category,
  Collection,
  Product,
  Review,
  ShippingZone,
  WebsiteContent,
} from '../types/ecommerce.ts';

export interface PublicSettings {
  storeNameEn: string;
  storeNameAr: string;
  currency: 'USD';
  customsNoteEn: string;
  customsNoteAr: string;
  codGlobalEnabled: boolean;
  paymentGatewayMode: 'sandbox' | 'live';
}

interface StorefrontData {
  categories: Category[];
  collections: Collection[];
  products: Product[];
  shippingZones: ShippingZone[];
  reviews: Review[];
  websiteContent: WebsiteContent | null;
  settings: PublicSettings | null;
}

interface StorefrontContextValue extends StorefrontData {
  loading: boolean;
  error: string | null;
  refreshStorefront: () => Promise<void>;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StorefrontData>({
    categories: [],
    collections: [],
    products: [],
    shippingZones: [],
    reviews: [],
    websiteContent: null,
    settings: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshStorefront = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/storefront', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load storefront catalog.');
      const json = (await res.json()) as StorefrontData;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach storefront.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  return (
    <StorefrontContext.Provider value={{ ...data, loading, error, refreshStorefront }}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error('useStorefront must be used inside StorefrontProvider');
  return ctx;
}
