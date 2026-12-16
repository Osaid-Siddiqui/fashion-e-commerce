/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { LiveChatWidget } from './components/LiveChatWidget.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { CartProvider } from './context/CartContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { StorefrontProvider } from './context/StorefrontContext.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { CollectionsPage } from './pages/CollectionsPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage, ContactPage, PolicyPage } from './pages/InfoPages.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { AdminPanel } from './pages/admin/AdminPanel.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function StorefrontShell() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  if (isAdmin) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/admin/:section" element={<AdminPanel />} />
      </Routes>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#FAF9F6] text-[#222222]">
      <Header />
      <main className="flex-1 min-w-0">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage mode="all" />} />
          <Route path="/new-arrivals" element={<ShopPage mode="new-arrivals" />} />
          <Route path="/search" element={<ShopPage mode="search" />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<PolicyPage type="faq" />} />
          <Route path="/shipping-policy" element={<PolicyPage type="shipping" />} />
          <Route path="/return-policy" element={<PolicyPage type="returns" />} />
          <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
          <Route path="/terms" element={<PolicyPage type="terms" />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
      <LiveChatWidget />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <StorefrontProvider>
          <CartProvider>
            <ScrollToTop />
            <StorefrontShell />
          </CartProvider>
        </StorefrontProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
