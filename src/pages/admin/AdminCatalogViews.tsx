import { Copy, Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { SafeImage } from '../../components/SafeImage.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import type {
  Category,
  Collection,
  Product,
  ProductImage,
  ProductVariant,
} from '../../types/ecommerce.ts';

// ==================== PRODUCTS MANAGEMENT ====================
export function AdminProductsView({
  products,
  categories,
  collections,
  onReload,
}: {
  products: Product[];
  categories: Category[];
  collections: Collection[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const { pick } = useLanguage();
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [search, setSearch] = useState('');

  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [priceUsd, setPriceUsd] = useState(350);
  const [salePriceUsd, setSalePriceUsd] = useState<string>('');
  const [status, setStatus] = useState<Product['status']>('published');
  const [featured, setFeatured] = useState(true);
  const [newArrival, setNewArrival] = useState(true);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [images, setImages] = useState<ProductImage[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [saving, setSaving] = useState(false);

  const openEditor = (product?: Product) => {
    if (product) {
      setIsNew(false);
      setEditing(product);
      setNameEn(product.nameEn);
      setNameAr(product.nameAr);
      setDescEn(product.descriptionEn);
      setDescAr(product.descriptionAr);
      setCategoryId(product.categoryId);
      setCollectionIds(product.collectionIds);
      setPriceUsd(product.priceUsd);
      setSalePriceUsd(product.salePriceUsd ? String(product.salePriceUsd) : '');
      setStatus(product.status);
      setFeatured(product.featured);
      setNewArrival(product.newArrival);
      setSeoTitle(product.seoTitle);
      setSeoDescription(product.seoDescription);
      setImages(product.images);
      setVariants(product.variants);
    } else {
      setIsNew(true);
      setEditing({} as Product);
      setNameEn('');
      setNameAr('');
      setDescEn('');
      setDescAr('');
      setCategoryId(categories[0]?.id || '');
      setCollectionIds([]);
      setPriceUsd(350);
      setSalePriceUsd('');
      setStatus('published');
      setFeatured(false);
      setNewArrival(true);
      setSeoTitle('');
      setSeoDescription('');
      setImages([
        {
          id: `img-${Date.now()}`,
          url: '/src/assets/images/product_linen_blazer_1797422145241.jpg',
          altEn: 'Product image',
          altAr: 'صورة المنتج',
          isPrimary: true,
        },
      ]);
      setVariants([
        {
          id: `v-${Date.now()}`,
          size: 'M',
          color: 'Sand',
          colorHex: '#C2A886',
          sku: `MQ-${Math.floor(1000 + Math.random() * 9000)}-M`,
          stock: 10,
          reserved: 0,
        },
      ]);
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const res = await adminFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      if (res.ok) {
        const json = await res.json();
        setImages((prev) => [
          ...prev,
          {
            id: `img-${Date.now()}`,
            url: json.url,
            altEn: nameEn || file.name,
            altAr: nameAr || file.name,
            isPrimary: prev.length === 0,
          },
        ]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      nameEn,
      nameAr,
      descriptionEn: descEn,
      descriptionAr: descAr,
      categoryId,
      collectionIds,
      priceUsd: Number(priceUsd),
      salePriceUsd: salePriceUsd ? Number(salePriceUsd) : null,
      status,
      featured,
      newArrival,
      seoTitle,
      seoDescription,
      images,
      variants,
    };
    const url = isNew ? '/api/admin/products' : `/api/admin/products/${editing!.id}`;
    const method = isNew ? 'POST' : 'PUT';
    await adminFetch(url, { method, body: JSON.stringify(payload) });
    setSaving(false);
    setEditing(null);
    await onReload();
  };

  const handleDuplicate = async (id: string) => {
    await adminFetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' });
    await onReload();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    await onReload();
  };

  const filtered = products.filter((p) =>
    `${p.nameEn} ${p.nameAr} ${p.variants.map((v) => v.sku).join(' ')}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold text-[#171717]">
          Product Catalog ({products.length})
        </h1>
        <div className="flex gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or SKU..."
            className="border border-[#E8E5E0] bg-white px-3 py-2 text-xs focus:border-[#171717] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-[#2a2a2a] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">Product</th>
              <th className="p-3 text-start">Category</th>
              <th className="p-3 text-start">USD Price</th>
              <th className="p-3 text-start">Total Stock</th>
              <th className="p-3 text-start">Status</th>
              <th className="p-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {filtered.map((p) => {
              const cat = categories.find((c) => c.id === p.categoryId);
              const img = p.images.find((i) => i.isPrimary) || p.images[0];
              const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id} className="hover:bg-[#FAF9F6]">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-10 shrink-0 bg-[#F2EFE9] overflow-hidden">
                        <SafeImage
                          src={img?.url}
                          alt={p.nameEn}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-medium text-[#171717]">{pick(p.nameEn, p.nameAr)}</p>
                        <p className="text-[11px] text-[#777777]">{p.variants.length} variants</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-[#555555]">
                    {cat ? pick(cat.nameEn, cat.nameAr) : '—'}
                  </td>
                  <td className="p-3 font-medium tabular-nums">
                    ${(p.salePriceUsd ?? p.priceUsd).toFixed(2)}
                    {p.salePriceUsd ? (
                      <span className="ms-1.5 text-[#777777] line-through">
                        ${p.priceUsd.toFixed(2)}
                      </span>
                    ) : null}
                  </td>
                  <td className="p-3 tabular-nums">{totalStock}</td>
                  <td className="p-3 capitalize">{p.status}</td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditor(p)}
                        title="Edit"
                        className="p-1.5 text-[#555555] hover:text-[#171717]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(p.id)}
                        title="Duplicate"
                        className="p-1.5 text-[#555555] hover:text-[#171717]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        title="Delete"
                        className="p-1.5 text-[#555555] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Product Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="my-8 w-full max-w-4xl border border-[#E8E5E0] bg-white p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E8E5E0] pb-3">
              <h2 className="font-editorial text-2xl font-medium">
                {isNew ? 'Add New Product' : `Edit: ${editing.nameEn}`}
              </h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">Product Name (English)</label>
                <input
                  required
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Product Name (Arabic)</label>
                <input
                  required
                  dir="rtl"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Description (English)</label>
                <textarea
                  rows={3}
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Description (Arabic)</label>
                <textarea
                  rows={3}
                  dir="rtl"
                  value={descAr}
                  onChange={(e) => setDescAr(e.target.value)}
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full border border-[#E8E5E0] bg-white px-2.5 py-2 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.nameEn}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Price (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(Number(e.target.value))}
                  className="w-full border border-[#E8E5E0] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Sale Price (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={salePriceUsd}
                  onChange={(e) => setSalePriceUsd(e.target.value)}
                  placeholder="Optional"
                  className="w-full border border-[#E8E5E0] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Product['status'])}
                  className="w-full border border-[#E8E5E0] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                <span>Featured on Homepage</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={newArrival} onChange={(e) => setNewArrival(e.target.checked)} />
                <span>New Arrival</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="font-medium">Collections:</span>
                {collections.map((c) => (
                  <label key={c.id} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={collectionIds.includes(c.id)}
                      onChange={(e) =>
                        setCollectionIds((prev) =>
                          e.target.checked
                            ? [...prev, c.id]
                            : prev.filter((id) => id !== c.id),
                        )
                      }
                    />
                    <span>{c.nameEn}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Image Management */}
            <div className="border-t border-[#E8E5E0] pt-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold">Images &amp; Primary Photo</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#171717] px-3 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Image</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {images.map((img, idx) => (
                  <div key={img.id} className="flex items-center gap-3 border border-[#E8E5E0] p-2">
                    <div className="h-14 w-12 shrink-0 bg-[#F2EFE9] overflow-hidden">
                      <SafeImage src={img.url} alt={img.altEn} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <input
                        value={img.url}
                        onChange={(e) =>
                          setImages((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it)),
                          )
                        }
                        placeholder="Image URL"
                        className="w-full border border-[#E8E5E0] px-2 py-1 text-[11px]"
                      />
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) =>
                              prev.map((it, i) => ({ ...it, isPrimary: i === idx })),
                            )
                          }
                          className={img.isPrimary ? 'font-semibold text-[#B69A75]' : 'text-[#777777]'}
                        >
                          {img.isPrimary ? 'Primary Image' : 'Set Primary'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Variants Matrix */}
            <div className="border-t border-[#E8E5E0] pt-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold">Variants (Size · Color · SKU · Stock)</span>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        id: `v-${Date.now()}`,
                        size: 'L',
                        color: 'Obsidian',
                        colorHex: '#171717',
                        sku: `MQ-${Math.floor(1000 + Math.random() * 9000)}`,
                        stock: 10,
                        reserved: 0,
                      },
                    ])
                  }
                  className="border border-[#171717] px-3 py-1 text-xs font-medium"
                >
                  + Add Variant
                </button>
              </div>
              <div className="space-y-2">
                {variants.map((v, idx) => (
                  <div key={v.id} className="grid grid-cols-6 gap-2 items-center">
                    <input
                      value={v.size}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, size: e.target.value } : it)),
                        )
                      }
                      placeholder="Size"
                      className="border border-[#E8E5E0] px-2 py-1.5 text-xs"
                    />
                    <input
                      value={v.color}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, color: e.target.value } : it)),
                        )
                      }
                      placeholder="Color"
                      className="border border-[#E8E5E0] px-2 py-1.5 text-xs"
                    />
                    <input
                      type="color"
                      value={v.colorHex}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, colorHex: e.target.value } : it)),
                        )
                      }
                      className="h-8 w-full border border-[#E8E5E0]"
                    />
                    <input
                      value={v.sku}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, sku: e.target.value } : it)),
                        )
                      }
                      placeholder="SKU"
                      className="border border-[#E8E5E0] px-2 py-1.5 text-xs font-mono"
                    />
                    <input
                      type="number"
                      value={v.stock}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, stock: Number(e.target.value) } : it,
                          ),
                        )
                      }
                      placeholder="Stock"
                      className="border border-[#E8E5E0] px-2 py-1.5 text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVariants((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-xs text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-[#E8E5E0] pt-4">
              <input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="SEO Title"
                className="border border-[#E8E5E0] px-3 py-2 text-xs"
              />
              <input
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="SEO Meta Description"
                className="border border-[#E8E5E0] px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-[#E8E5E0] pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="border border-[#E8E5E0] px-5 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#171717] px-6 py-2 text-xs font-semibold text-white"
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ==================== CATEGORIES MANAGEMENT ====================
export function AdminCategoriesView({
  categories,
  onReload,
}: {
  categories: Category[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [sortOrder, setSortOrder] = useState(categories.length + 1);
  const [image, setImage] = useState('/src/assets/images/product_linen_blazer_1797422145241.jpg');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await adminFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ nameEn, nameAr, sortOrder, image, active: true }),
    });
    setNameEn('');
    setNameAr('');
    await onReload();
  };

  const toggleActive = async (cat: Category) => {
    await adminFetch(`/api/admin/categories/${cat.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !cat.active }),
    });
    await onReload();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#171717]">Categories</h1>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 border border-[#E8E5E0] bg-white p-5 sm:grid-cols-5 sm:items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Name (EN)</label>
          <input
            required
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Name (AR)</label>
          <input
            required
            dir="rtl"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Image URL</label>
          <input
            value={image}
            onChange={(e) => setImage(e.target.value)}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Order</label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="bg-[#171717] px-4 py-2 text-xs font-semibold text-white"
        >
          Add Category
        </button>
      </form>

      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">Order</th>
              <th className="p-3 text-start">English Name</th>
              <th className="p-3 text-start">Arabic Name</th>
              <th className="p-3 text-start">Status</th>
              <th className="p-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="p-3 tabular-nums">{c.sortOrder}</td>
                <td className="p-3 font-medium">{c.nameEn}</td>
                <td className="p-3" dir="rtl">{c.nameAr}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className={`underline ${c.active ? 'text-[#16A34A]' : 'text-[#777777]'}`}
                  >
                    {c.active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="p-3 text-end">
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================== COLLECTIONS MANAGEMENT ====================
export function AdminCollectionsView({
  collections,
  onReload,
}: {
  collections: Collection[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [bannerImage, setBannerImage] = useState(
    '/src/assets/images/collection_evening_silk_1797422145381.jpg',
  );

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await adminFetch('/api/admin/collections', {
      method: 'POST',
      body: JSON.stringify({
        nameEn,
        nameAr,
        descriptionEn: descEn,
        descriptionAr: descAr,
        bannerImage,
        active: true,
        showOnHome: true,
      }),
    });
    setNameEn('');
    setNameAr('');
    setDescEn('');
    setDescAr('');
    await onReload();
  };

  const toggleFlag = async (col: Collection, field: 'active' | 'showOnHome') => {
    await adminFetch(`/api/admin/collections/${col.id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: !col[field] }),
    });
    await onReload();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/api/admin/collections/${id}`, { method: 'DELETE' });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#171717]">Collections</h1>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 border border-[#E8E5E0] bg-white p-5 sm:grid-cols-2"
      >
        <input
          required
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          placeholder="Collection Name (EN)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          required
          dir="rtl"
          value={nameAr}
          onChange={(e) => setNameAr(e.target.value)}
          placeholder="اسم التشكيلة (AR)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          value={descEn}
          onChange={(e) => setDescEn(e.target.value)}
          placeholder="Description (EN)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          dir="rtl"
          value={descAr}
          onChange={(e) => setDescAr(e.target.value)}
          placeholder="الوصف (AR)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          value={bannerImage}
          onChange={(e) => setBannerImage(e.target.value)}
          placeholder="Banner Image URL"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="bg-[#171717] px-5 py-2 text-xs font-semibold text-white"
        >
          Create Collection
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {collections.map((c) => (
          <div key={c.id} className="border border-[#E8E5E0] bg-white p-4 space-y-3">
            <div className="aspect-[16/9] bg-[#F2EFE9] overflow-hidden">
              <SafeImage src={c.bannerImage} alt={c.nameEn} className="h-full w-full object-cover" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">{c.nameEn}</h3>
              <p className="text-xs text-[#777777]" dir="rtl">{c.nameAr}</p>
            </div>
            <div className="flex items-center justify-between border-t border-[#E8E5E0] pt-3 text-xs">
              <button
                type="button"
                onClick={() => toggleFlag(c, 'showOnHome')}
                className="underline text-[#171717]"
              >
                {c.showOnHome ? 'Shown on Home' : 'Hidden on Home'}
              </button>
              <button
                type="button"
                onClick={() => toggleFlag(c, 'active')}
                className="underline text-[#555555]"
              >
                {c.active ? 'Active' : 'Inactive'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c.id)}
                className="text-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
