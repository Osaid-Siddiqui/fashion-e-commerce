import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';

export function Footer() {
  const { t, pick } = useLanguage();
  const { websiteContent } = useStorefront();

  return (
    <footer className="border-t border-[#E8E5E0] bg-[#171717] text-[#FAF9F6]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link
              to="/"
              className="font-editorial text-2xl font-semibold tracking-[0.12em] text-white"
            >
              {t.brandName}
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#CCCCCC]">
              {websiteContent
                ? pick(websiteContent.footerAboutEn, websiteContent.footerAboutAr)
                : ''}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#B69A75]">
              {t.footer.house}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D8D5CE]">
              <li><Link to="/shop" className="hover:text-white">{t.nav.shop}</Link></li>
              <li><Link to="/new-arrivals" className="hover:text-white">{t.nav.newArrivals}</Link></li>
              <li><Link to="/collections" className="hover:text-white">{t.nav.collections}</Link></li>
              <li><Link to="/categories" className="hover:text-white">{t.nav.categories}</Link></li>
              <li><Link to="/about" className="hover:text-white">{t.nav.about}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#B69A75]">
              {t.footer.clientCare}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D8D5CE]">
              <li><Link to="/track-order" className="hover:text-white">{t.nav.trackOrder}</Link></li>
              <li><Link to="/account" className="hover:text-white">{t.nav.account}</Link></li>
              <li><Link to="/contact" className="hover:text-white">{t.nav.contact}</Link></li>
              <li><Link to="/faq" className="hover:text-white">{t.footer.faq}</Link></li>
              <li><Link to="/admin" className="text-[#B69A75] hover:text-white">{t.footer.adminPortal}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#B69A75]">
              {t.footer.policies}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D8D5CE]">
              <li><Link to="/shipping-policy" className="hover:text-white">{t.footer.shippingPolicy}</Link></li>
              <li><Link to="/return-policy" className="hover:text-white">{t.footer.returnPolicy}</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-white">{t.footer.privacyPolicy}</Link></li>
              <li><Link to="/terms" className="hover:text-white">{t.footer.terms}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#9E9B95] sm:flex-row sm:items-center">
          <p>{t.footer.rights}</p>
          <p>Dubai · Karachi · London · New York</p>
        </div>
      </div>
    </footer>
  );
}
