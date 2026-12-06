import type { Metadata } from "next";
import Link from "next/link";
import { ProductFilters, ActiveChips, SearchBox, SortSelect } from "@/components/product-filters";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { SavedOnly } from "@/components/saved-only";
import { getCategories, getProducts } from "@/lib/api";
import { categoryLabel } from "@/lib/i18n";
import { getDict } from "@/lib/lang";
import type { Grade, ProductQuery } from "@/lib/types";

export const metadata: Metadata = { title: "Бараа" };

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

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [{ lang, t }, categories] = await Promise.all([getDict(), getCategories()]);
  // Зөвхөн харагдах ангиллаар шүүнэ (нуусан нь үл тоогдоно)
  const query: ProductQuery = {
    categories: list(sp.category).filter((c) => categories.some((x) => x.slug === c)),
    grades: list(sp.grade).filter((g): g is Grade => ["A", "B", "C", "D"].includes(g)),
    minPrice: num(sp.min),
    maxPrice: num(sp.max),
    q: typeof sp.q === "string" ? sp.q : undefined,
    sort: sp.sort === "low" || sp.sort === "high" ? sp.sort : "new",
  };
  const savedOnly = sp.saved === "1";
  // Хадгалсан бараанд дотоодын үйлдвэрлэл ч орно. Бусад үед зөвхөн хуучин бараа (дотоодын үйлдвэрлэл /local-д тусдаа)
  const [products, all, savedLocal] = await Promise.all([getProducts(query), getProducts(), savedOnly ? getProducts({ kind: "local" }) : []]);
  const counts = Object.fromEntries(categories.map((c) => [c.slug, all.filter((p) => p.category === c.slug).length]));
  const one = query.categories?.length === 1 ? categories.find((c) => c.slug === query.categories?.[0]) : undefined;
  const title = savedOnly ? t.favorites : one ? categoryLabel(one, lang) : t.allProducts;

  const cards = [...products, ...savedLocal].map((p, i) => ({
    id: p.id,
    node: <ProductCard key={p.id} p={p} lang={lang} t={t} isNew={query.sort === "new" && i < 3} />,
  }));

  return (
    <div className="container-vm pt-8">
      <nav aria-label="breadcrumb" className="flex gap-2 text-[13px] text-muted">
        <Link href="/" className="text-muted">
          {t.home}
        </Link>
        <span>/</span>
        <span className="text-ink">{title}</span>
      </nav>
      <div className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-4">
          <h1 className="text-[clamp(40px,5vw,56px)] leading-none font-bold tracking-tight">{title}</h1>
          {!savedOnly && (
            <span className="text-sm text-muted">
              {products.length} {t.itemsCount}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {query.q && (
            <Link href={`/local?q=${encodeURIComponent(query.q)}`} className="text-sm font-semibold text-accent-dark underline">
              “{query.q}” · {t.local} →
            </Link>
          )}
          <SearchBox />
          <SortSelect />
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
        <ProductFilters categories={categories} counts={counts} />
        <section aria-label={t.items} className="min-w-0 flex-[999_1_560px]">
          <ActiveChips categories={categories} />
          {products.length === 0 && !savedOnly ? (
            <EmptyState title={t.noResults} hint={t.noResultsHint} cta={t.clearFilters} />
          ) : savedOnly ? (
            <SavedOnly cards={cards} empty={<EmptyState title={t.noResults} hint="" cta={t.allProducts} />} />
          ) : (
            <ProductGrid>{cards.map((c) => c.node)}</ProductGrid>
          )}
        </section>
      </div>
    </div>
  );
}

function EmptyState({ title, hint, cta }: { title: string; hint: string; cta: string }) {
  return (
    <div className="flex flex-col items-center gap-3.5 rounded-3xl bg-paper px-8 py-16 text-center">
      <h2 className="text-[32px] font-bold tracking-tight">{title}</h2>
      {hint && <p className="text-[15px] text-muted">{hint}</p>}
      <Link href="/products" className="btn-outline">
        {cta}
      </Link>
    </div>
  );
}
