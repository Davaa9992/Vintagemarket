import Link from "next/link";
import { formatMNT } from "@/lib/format";
import { productCategoryName, GRADE_NAMES, type Dict, type Lang } from "@/lib/i18n";
import type { Product } from "@/lib/types";
import { FavButton } from "./fav-button";
import { StarRating } from "./star-rating";
import { ProductArt } from "./product-art";

export function ProductCard({
  p,
  lang,
  t,
  showCategory = true,
  showSeller = true,
  isNew = false,
}: {
  p: Product;
  lang: Lang;
  t: Dict;
  showCategory?: boolean;
  showSeller?: boolean;
  /** "Шинэ" тэмдэг харуулах эсэх (хамгийн сүүлд нэмэгдсэн бараа) */
  isNew?: boolean;
}) {
  const sold = p.status === "sold";
  const pill = "rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap";
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-3xl border border-line bg-cream p-3 sm:p-4">
      <div className="relative">
        <Link href={`/products/${p.slug}`} aria-label={p.name} className="block">
          <ProductArt src={p.images[0]} tone={p.tone} className={sold ? "opacity-60" : undefined} />
          <span className="absolute top-2 right-12 left-2 flex flex-wrap gap-1.5">
            {sold ? (
              <span className={`${pill} bg-ink tracking-wide text-on-ink uppercase`}>{t.sold}</span>
            ) : (
              <>
                {isNew && <span className={`${pill} bg-fresh tracking-wide text-fresh-ink uppercase`}>{t.newBadge}</span>}
                {p.kind === "local" ? (
                  <span className={`${pill} bg-olive-soft text-olive-ink`} title={t.localBadge}>
                    {t.localCard}
                  </span>
                ) : (
                  <span className={`${pill} inline-flex items-center bg-chip`}>
                    <StarRating grade={p.grade} label={t.condition} word={GRADE_NAMES[lang][p.grade].short} size={11} />
                  </span>
                )}
              </>
            )}
          </span>
        </Link>
        {!sold && <FavButton id={p.id} label={t.save} round className="absolute top-2 right-2" />}
      </div>
      <div className="flex flex-col gap-1">
        {showCategory && <span className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">{productCategoryName(p, lang)}</span>}
        <Link href={`/products/${p.slug}`} className="text-[15px] leading-snug font-normal hover:underline">
          {p.name}
        </Link>
        <div className="mt-0.5 flex items-baseline justify-between gap-2">
          <span className="text-[17px] font-semibold">{formatMNT(p.price)}</span>
          {p.kind === "local" && p.brand ? (
            <span className="truncate text-xs font-semibold text-muted">{p.brand}</span>
          ) : (
            showSeller && p.seller.name && <span className="truncate text-xs text-muted">{p.seller.name}</span>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ children, min = 230 }: { children: React.ReactNode; min?: number }) {
  return (
    <div className="grid gap-3 sm:gap-5" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}px, 44%), 1fr))` }}>
      {children}
    </div>
  );
}
