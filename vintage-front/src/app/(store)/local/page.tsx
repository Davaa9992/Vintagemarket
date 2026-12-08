import type { Metadata } from "next";
import Link from "next/link";
import { ProductFilters, ActiveChips, SearchBox, SortSelect } from "@/components/product-filters";
import { LocalCategoryChips } from "@/components/local-showcase";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { getBrands, getCategories, getProducts } from "@/lib/api";
import { categoryLabel } from "@/lib/i18n";
import { getDict } from "@/lib/lang";
import type { ProductQuery } from "@/lib/types";

export const metadata: Metadata = { title: "Монгол бүтээгдэхүүн" };

type SP = Promise<Record<string, string | string[] | undefined>>;

const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v.join(",") : v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const num = (v: string | string[] | undefined) => {
  const n = parseInt(String(v ?? "").replace(/\D/g, ""), 10);
  return Number.isFinite(n) ? n : undefined;
};

/** Дотоодын үйлдвэрлэл: Монголын үйлдвэрлэгч, урлаачдын шинэ бүтээгдэхүүн. Хуучин бараатай (/products) холилдохгүй, нөхцлийн шүүлтүүргүй */
export default async function LocalPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [{ lang, t }, categories, brands] = await Promise.all([getDict(), getCategories("local"), getBrands("local")]);
  const brand = typeof sp.brand === "string" && sp.brand.trim() ? sp.brand.trim().slice(0, 60) : undefined;
  const query: ProductQuery = {
    kind: "local",
    brand,
    categories: list(sp.category).filter((c) => categories.some((x) => x.slug === c)),
    minPrice: num(sp.min),
    maxPrice: num(sp.max),
    q: typeof sp.q === "string" ? sp.q : undefined,
    sort: sp.sort === "low" || sp.sort === "high" ? sp.sort : "new",
  };
  const [products, all] = await Promise.all([getProducts(query), getProducts({ kind: "local" })]);
  const counts = Object.fromEntries(categories.map((c) => [c.slug, all.filter((p) => p.category === c.slug).length]));
  const one = query.categories?.length === 1 ? categories.find((c) => c.slug === query.categories?.[0]) : undefined;
  const title = brand ? (brands.find((b) => b.brand.toLowerCase() === brand.toLowerCase())?.brand ?? brand) : one ? categoryLabel(one, lang) : t.local;

  return (
    <div className="container-vm pt-8">
      <nav aria-label="breadcrumb" className="flex gap-2 text-[13px] text-muted">
        <Link href="/" className="text-muted">
          {t.home}
        </Link>
        <span>/</span>
        {one || brand ? (
          <>
            <Link href="/local" className="text-muted">
              {t.local}
            </Link>
            <span>/</span>
          </>
        ) : null}
        <span className="text-ink">{title}</span>
      </nav>
      {/* Дэд хэсгийн баннер: Vintage Mongolia доторх шинэ барааны хэсэг */}
      <div className="mt-4 flex flex-col gap-5 rounded-[32px] bg-accent-soft p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-[640px] flex-col gap-2.5">
            <span className="eyebrow">{t.localEyebrow}</span>
            <div className="flex flex-wrap items-baseline gap-4">
              <h1 className="text-[clamp(36px,5vw,56px)] leading-none font-bold tracking-tight">{title}</h1>
              <span className="text-sm text-muted">
                {products.length} {t.itemsCount}
              </span>
            </div>
            <p className="text-[15px] text-ink-2">{t.localIntro}</p>
          </div>
          <Link href="/seller/products/new?kind=local" className="btn-primary">
            {t.sellLocal}
          </Link>
        </div>
        <LocalCategoryChips categories={categories} lang={lang} active={query.categories?.length === 1 ? query.categories[0] : undefined} />
      </div>
      <div className="mt-6 mb-8 flex flex-wrap items-center justify-end gap-3">
        <SearchBox />
        <SortSelect />
      </div>

      <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
        <ProductFilters categories={categories} counts={counts} grades={false} brands={brands} />
        <section aria-label={t.items} className="min-w-0 flex-[999_1_560px]">
          <ActiveChips categories={categories} />
          {products.length === 0 ? (
            <div className="flex flex-col items-center gap-3.5 rounded-3xl bg-paper px-8 py-16 text-center">
              <h2 className="text-[32px] font-bold tracking-tight">{t.noResults}</h2>
              <p className="text-[15px] text-muted">{t.noResultsHint}</p>
              <Link href="/local" className="btn-outline">
                {t.clearFilters}
              </Link>
            </div>
          ) : (
            <ProductGrid>
              {products.map((p) => (
                <ProductCard key={p.id} p={p} lang={lang} t={t} />
              ))}
            </ProductGrid>
          )}
        </section>
      </div>
    </div>
  );
}
