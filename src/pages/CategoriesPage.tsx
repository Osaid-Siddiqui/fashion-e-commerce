import { Link } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';

export function CategoriesPage() {
  const { categories, products } = useStorefront();
  const { pick, t } = useLanguage();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {t.nav.categories}
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const count = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group block border border-[#E8E5E0] bg-white"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#F2EFE9]">
                <SafeImage
                  src={cat.image}
                  alt={pick(cat.nameEn, cat.nameAr)}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex items-center justify-between p-5">
                <h2 className="font-editorial text-2xl font-medium text-[#171717] group-hover:text-[#B69A75]">
                  {pick(cat.nameEn, cat.nameAr)}
                </h2>
                <span className="text-xs text-[#777777] tabular-nums">
                  {count} {t.shop.pieces}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
