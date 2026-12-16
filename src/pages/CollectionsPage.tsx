import { Link } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';

export function CollectionsPage() {
  const { collections, products } = useStorefront();
  const { pick, t } = useLanguage();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {t.nav.collections}
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3">
        {collections.map((col) => {
          const count = products.filter((p) => p.collectionIds.includes(col.id)).length;
          return (
            <Link
              key={col.id}
              to={`/shop?collection=${col.slug}`}
              className="group block border border-[#E8E5E0] bg-white transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#F2EFE9]">
                <SafeImage
                  src={col.bannerImage}
                  alt={pick(col.nameEn, col.nameAr)}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between text-xs text-[#777777]">
                  <span className="tabular-nums">{count} {t.shop.pieces}</span>
                </div>
                <h2 className="mt-2 font-editorial text-2xl font-medium text-[#171717]">
                  {pick(col.nameEn, col.nameAr)}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#666666]">
                  {pick(col.descriptionEn, col.descriptionAr)}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
