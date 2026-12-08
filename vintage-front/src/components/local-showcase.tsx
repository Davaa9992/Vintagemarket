import Link from "next/link";
import { categoryLabel, type Dict, type Lang } from "@/lib/i18n";
import type { Category, Product } from "@/lib/types";
import { ProductArt } from "./product-art";
import { ProductCard, ProductGrid } from "./product-card";

/** Монгол бүтээгдэхүүний ангиллууд: зурагтай дугуй товчлуурууд (утсанд хажуу тийш гүйлгэнэ) */
export function LocalCategoryChips({ categories, lang, active }: { categories: Category[]; lang: Lang; active?: string }) {
  if (!categories.length) return null;
  return (
    <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
      {categories.map((c, i) => {
        const on = active === c.slug;
        return (
          <Link
            key={c.slug}
            href={on ? "/local" : `/local?category=${c.slug}`}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-12 shrink-0 items-center gap-2.5 rounded-full border py-1.5 pr-4 pl-1.5 text-sm font-semibold whitespace-nowrap ${
              on ? "border-accent bg-accent text-on-ink" : "border-line bg-cream hover:border-accent"
            }`}
          >
            <ProductArt src={c.image} tone={i + 1} ratio="aspect-square" className="w-9 flex-none overflow-hidden rounded-full" sizes="36px" />
            {categoryLabel(c, lang)}
          </Link>
        );
      })}
    </div>
  );
}

/** Нүүр хуудсан дахь "Монгол бүтээгдэхүүн" дэд хэсэг: товч танилцуулга, ангилал, шинэ бараа */
export function LocalShowcase({ products, categories, lang, t }: { products: Product[]; categories: Category[]; lang: Lang; t: Dict }) {
  const list = products.slice(0, 4);
  return (
    <section aria-labelledby="local-title" className="container-vm pt-16">
      <div className="flex flex-col gap-6 rounded-[32px] bg-accent-soft p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-[620px] flex-col gap-2">
            <span className="eyebrow">{t.localEyebrow}</span>
            <h2 id="local-title" className="section-title">
              {t.local}
            </h2>
            <p className="text-[15px] text-ink-2">{t.localIntro}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/local" className="btn-primary">
              {t.localBrowse}
            </Link>
            <Link href="/seller/products/new?kind=local" className="btn-outline bg-cream">
              {t.sellLocal}
            </Link>
          </div>
        </div>
        <LocalCategoryChips categories={categories} lang={lang} />
        {list.length > 0 && (
          <ProductGrid>
            {list.map((p) => (
              <ProductCard key={p.id} p={p} lang={lang} t={t} />
            ))}
          </ProductGrid>
        )}
      </div>
    </section>
  );
}
