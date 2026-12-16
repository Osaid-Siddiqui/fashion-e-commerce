import { createContext, useContext, useState, type ReactNode } from 'react';
import type { CustomerProfile, Order } from '../types/ecommerce.ts';

interface AuthContextValue {
  customerToken: string | null;
  customer: CustomerProfile | null;
  customerOrders: Order[];
  adminToken: string | null;
  setCustomerSession: (token: string, customer: CustomerProfile) => void;
  clearCustomerSession: () => void;
  refreshCustomerAccount: () => Promise<void>;
  setAdminToken: (token: string | null) => void;
  customerFetch: (url: string, init?: RequestInit) => Promise<Response>;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Tokens held strictly in React memory for security
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const setCustomerSession = (token: string, profile: CustomerProfile) => {
    setCustomerToken(token);
    setCustomer(profile);
  };

  const clearCustomerSession = () => {
    setCustomerToken(null);
    setCustomer(null);
    setCustomerOrders([]);
  };

  const customerFetch = (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (customerToken) headers.set('Authorization', `Bearer ${customerToken}`);
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...init, headers });
  };

  const adminFetch = (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (adminToken) headers.set('Authorization', `Bearer ${adminToken}`);
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...init, headers });
  };

  const refreshCustomerAccount = async () => {
    if (!customerToken) return;
    const res = await customerFetch('/api/account/me');
    if (res.ok) {
      const json = await res.json();
      setCustomer(json.customer);
      setCustomerOrders(json.orders || []);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        customerToken,
        customer,
        customerOrders,
        adminToken,
        setCustomerSession,
        clearCustomerSession,
        refreshCustomerAccount,
        setAdminToken,
        customerFetch,
        adminFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
