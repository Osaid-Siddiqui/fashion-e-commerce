import { Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';

export function AboutPage() {
  const { pick, t } = useLanguage();
  const { websiteContent } = useStorefront();

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {t.nav.about}
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2 md:items-center">
        <div className="aspect-[4/3] overflow-hidden bg-[#F2EFE9]">
          <SafeImage
            src={websiteContent?.heroImage}
            alt="Maison Qamar Atelier"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="space-y-4">
          <h2 className="font-editorial text-3xl font-medium text-[#171717]">
            {websiteContent
              ? pick(websiteContent.brandStoryTitleEn, websiteContent.brandStoryTitleAr)
              : ''}
          </h2>
          <p className="text-sm leading-relaxed text-[#555555]">
            {websiteContent
              ? pick(websiteContent.brandStoryBodyEn, websiteContent.brandStoryBodyAr)
              : ''}
          </p>
          <div className="border-t border-[#E8E5E0] pt-4 text-xs text-[#666666] space-y-1.5">
            <p>
              <strong className="text-[#171717]">Dubai Studio:</strong>{' '}
              {websiteContent ? pick(websiteContent.dubaiAddressEn, websiteContent.dubaiAddressAr) : ''}
            </p>
            <p>
              <strong className="text-[#171717]">Karachi Atelier:</strong>{' '}
              {websiteContent ? pick(websiteContent.karachiAddressEn, websiteContent.karachiAddressAr) : ''}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { t, pick } = useLanguage();
  const { websiteContent } = useStorefront();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, subject, message }),
    });
    if (res.ok) {
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {t.nav.contact}
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-12">
        <div className="space-y-6 md:col-span-5 text-sm">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
              Atelier Concierge
            </h2>
            <p className="mt-2 font-medium text-[#171717]">
              {websiteContent?.contactEmail}
            </p>
            <p className="mt-1 text-[#555555] tabular-nums">
              {websiteContent?.contactPhone}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
              Dubai
            </h3>
            <p className="mt-1.5 text-[#555555]">
              {websiteContent ? pick(websiteContent.dubaiAddressEn, websiteContent.dubaiAddressAr) : ''}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
              Karachi
            </h3>
            <p className="mt-1.5 text-[#555555]">
              {websiteContent ? pick(websiteContent.karachiAddressEn, websiteContent.karachiAddressAr) : ''}
            </p>
          </div>
        </div>

        <div className="md:col-span-7 border border-[#E8E5E0] bg-white p-6 sm:p-8">
          {sent ? (
            <div className="flex items-center gap-2 text-sm font-medium text-[#16A34A]">
              <Check className="h-4 w-4" />
              <span>Your message has been delivered to our concierge team.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.checkout.fullName}
                  className="border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.checkout.email}
                  className="border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
              </div>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
              />
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How may we assist you?"
                className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#171717] px-6 py-3 text-xs font-semibold text-white hover:bg-[#2a2a2a]"
              >
                {t.chat.send}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface PolicyPageProps {
  type: 'faq' | 'shipping' | 'returns' | 'privacy' | 'terms';
}

export function PolicyPage({ type }: PolicyPageProps) {
  const { lang, t } = useLanguage();
  const { shippingZones, settings } = useStorefront();

  const titles: Record<PolicyPageProps['type'], string> = {
    faq: t.footer.faq,
    shipping: t.footer.shippingPolicy,
    returns: t.footer.returnPolicy,
    privacy: t.footer.privacyPolicy,
    terms: t.footer.terms,
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {titles[type]}
        </h1>
      </div>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#444444]">
        {type === 'shipping' && (
          <>
            <p>
              {lang === 'ar'
                ? 'تشحن دار قمر جميع الطلبات من مشاغلنا في دبي ولاهور مع أرقام تتبع موثقة وأسعار موحدة بالدولار الأمريكي ($).'
                : 'Maison Qamar dispatches worldwide from our Dubai and Pakistan ateliers with transparent USD ($) shipping rates and full shipment tracking.'}
            </p>
            <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
              <table className="w-full text-start text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
                    <th className="p-3 text-start">Zone</th>
                    <th className="p-3 text-start">Rate (USD)</th>
                    <th className="p-3 text-start">Free Over</th>
                    <th className="p-3 text-start">Timeline</th>
                    <th className="p-3 text-start">COD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E5E0]">
                  {shippingZones.map((z) => (
                    <tr key={z.id}>
                      <td className="p-3 font-medium text-[#171717]">
                        {lang === 'ar' ? z.nameAr : z.nameEn}
                      </td>
                      <td className="p-3">${z.rateUsd.toFixed(2)}</td>
                      <td className="p-3">${z.freeThresholdUsd.toFixed(2)}</td>
                      <td className="p-3">
                        {lang === 'ar' ? z.estimatedDaysAr : z.estimatedDaysEn}
                      </td>
                      <td className="p-3">{z.codEnabled ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {settings && (
              <p className="text-xs text-[#666666]">
                {lang === 'ar' ? settings.customsNoteAr : settings.customsNoteEn}
              </p>
            )}
          </>
        )}

        {type === 'faq' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-semibold text-[#171717]">
                {lang === 'ar' ? 'ما هي العملة المستخدمة في المتجر؟' : 'What currency are all prices displayed in?'}
              </h2>
              <p className="mt-1">
                {lang === 'ar'
                  ? 'جميع أسعار المنتجات والشحن والخصومات معروضة بالدولار الأمريكي ($ USD) لجميع العملاء حول العالم.'
                  : 'All product prices, shipping fees, and checkout totals are displayed and processed in USD ($) regardless of customer location.'}
              </p>
            </div>
            <div>
              <h2 className="font-semibold text-[#171717]">
                {lang === 'ar' ? 'هل يتوفر الدفع عند الاستلام؟' : 'Where is Cash on Delivery (COD) available?'}
              </h2>
              <p className="mt-1">
                {lang === 'ar'
                  ? 'يتوفر الدفع عند الاستلام في باكستان والإمارات ودول الخليج حسب إعدادات منطقة الشحن.'
                  : 'Cash on Delivery is available across Pakistan, the UAE, and eligible Middle East destinations as configured in our Shipping Zones.'}
              </p>
            </div>
            <div>
              <h2 className="font-semibold text-[#171717]">
                {lang === 'ar' ? 'كيف يمكنني تتبع طلبي؟' : 'How do I track my shipment?'}
              </h2>
              <p className="mt-1">
                {lang === 'ar'
                  ? 'يمكنك تتبع طلبك بدون تسجيل دخول عبر صفحة تتبع الطلب باستخدام رقم الطلب والبريد الإلكتروني.'
                  : 'Visit our Track Order page anytime without creating an account using your Order ID and email address.'}
              </p>
            </div>
          </div>
        )}

        {type === 'returns' && (
          <p>
            {lang === 'ar'
              ? 'نقبل إرجاع أو استبدال القطع غير الملبوسة والمحتفظة بملصقاتها الأصلية وتغليف الأتيليه خلال 14 يوماً من تاريخ الاستلام.'
              : 'Unworn garments with original atelier tags and packaging may be returned or exchanged within 14 days of delivery. Refunds for online payments are returned to the original USD payment method.'}
          </p>
        )}

        {type === 'privacy' && (
          <p>
            {lang === 'ar'
              ? 'تحترم دار قمر خصوصية عملائها. لا نقوم بتخزين أرقام البطاقات الائتمانية أو رمز التحقق CVV على خوادمنا مطلقاً.'
              : 'Maison Qamar respects client confidentiality. We collect only the contact and delivery information required to fulfill your order and never store credit card numbers or CVV codes.'}
          </p>
        )}

        {type === 'terms' && (
          <p>
            {lang === 'ar'
              ? 'باستخدام هذا الموقع وإتمام الطلبات، فإنك توافق على شروط البيع الدولية وسياسات الشحن والإرجاع المعتمدة لدى دار قمر.'
              : 'By placing an order with Maison Qamar, you agree to our USD pricing terms, international shipping timelines, and destination customs policies.'}
          </p>
        )}
      </div>
    </div>
  );
}
