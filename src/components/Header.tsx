import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';

export function Header() {
  const { lang, setLang, t, pick } = useLanguage();
  const { itemCount, setDrawerOpen } = useCart();
  const { customer } = useAuth();
  const { websiteContent } = useStorefront();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm transition-colors hover:text-[#171717] pb-0.5 border-b ${
      isActive
        ? 'border-[#171717] text-[#171717] font-medium'
        : 'border-transparent text-[#555555]'
    }`;

  return (
    <>
      {websiteContent?.promoActive && (
        <div className="hidden md:block bg-[#171717] px-4 py-2 text-center text-xs text-white">
          <p className="truncate">
            {pick(websiteContent.promoBannerEn, websiteContent.promoBannerAr)}
          </p>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[#E8E5E0] bg-[#FAF9F6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center text-[#171717] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link
              to="/"
              className="font-editorial truncate text-base font-semibold tracking-[0.06em] text-[#171717] whitespace-nowrap sm:text-2xl sm:tracking-[0.12em]"
            >
              {t.brandName}
            </Link>
          </div>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-7">
            <NavLink to="/shop" className={navLinkClass}>
              {t.nav.shop}
            </NavLink>
            <NavLink to="/new-arrivals" className={navLinkClass}>
              {t.nav.newArrivals}
            </NavLink>
            <NavLink to="/collections" className={navLinkClass}>
              {t.nav.collections}
            </NavLink>
            <NavLink to="/track-order" className={navLinkClass}>
              {t.nav.trackOrder}
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              {t.nav.about}
            </NavLink>
          </nav>

          {/* Zone 3: Language Switcher, Search, Account, Bag */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="px-2 py-1.5 text-[11px] sm:text-xs font-medium text-[#171717] border border-[#E8E5E0] bg-white hover:border-[#171717] transition-colors whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">{lang === 'en' ? 'AR' : 'EN'}</span>
              <span className="hidden sm:inline">{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.nav.search}
              className="flex h-9 w-8 sm:w-9 items-center justify-center text-[#171717] hover:text-[#B69A75]"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to="/account"
              aria-label={t.nav.account}
              className="hidden sm:flex h-9 items-center gap-1.5 px-2 text-xs font-medium text-[#171717] hover:text-[#B69A75] whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4" />
              {customer ? <span className="max-w-[80px] truncate">{customer.name.split(' ')[0]}</span> : null}
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.nav.cart}
              className="flex h-9 items-center gap-1.5 bg-[#171717] px-2.5 sm:px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#2c2c2c] whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.nav.cart}</span>
              <span className="tabular-nums">({itemCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E8E5E0] bg-[#FAF9F6] px-6 py-4 lg:hidden">
            <nav className="flex flex-col gap-3 text-sm">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.home}
              </Link>
              <Link to="/shop" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.shop}
              </Link>
              <Link to="/new-arrivals" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.newArrivals}
              </Link>
              <Link to="/collections" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.collections}
              </Link>
              <Link to="/categories" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.categories}
              </Link>
              <Link to="/track-order" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.trackOrder}
              </Link>
              <Link to="/account" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.account}
              </Link>
              <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.about}
              </Link>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="py-1 text-[#171717]">
                {t.nav.contact}
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 pt-24 px-4 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <form
            onSubmit={handleSearch}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-xl items-center border border-[#E8E5E0] bg-white p-2 shadow-lg"
          >
            <Search className="ms-3 h-4 w-4 text-[#777777] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full px-3 py-2 text-sm text-[#171717] focus:outline-none"
            />
            <button
              type="submit"
              className="bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-[#2a2a2a] whitespace-nowrap"
            >
              {t.nav.search}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
