import Link from "next/link";
import { ProductArt } from "@/components/product-art";
import { DeleteListing } from "@/components/seller/delete-listing";
import { OrdersTable } from "@/components/seller/orders-table";
import { getProducts, getSellerOrders, getSellerProducts, getSellerSummary } from "@/lib/api";
import { COMMISSION, formatMNT, serialNo } from "@/lib/format";
import { StarRating } from "@/components/star-rating";
import { productCategoryName, GRADE_NAMES } from "@/lib/i18n";
import { getDict } from "@/lib/lang";
import { SELLER_ORDERS } from "@/lib/mock-data";
import { DEMO_SELLER } from "@/lib/session";
import { getSellerContext } from "@/lib/seller";
import type { Product, SellerOrder, SellerSummary } from "@/lib/types";

const TABS = ["active", "draft", "sold"] as const;
type Tab = (typeof TABS)[number];
type Search = Promise<{ tab?: string }>;

/** Backend байхгүй үеийн жишээ тоо */
const DEMO_SUMMARY: SellerSummary = {
  monthSales: 1845000,
  monthCommission: 1845000 * COMMISSION,
  monthPayout: 1845000 * (1 - COMMISSION),
  monthOrders: 9,
  toShip: SELLER_ORDERS.filter((o) => o.status === "paid").length,
  activeListings: 24,
  drafts: 2,
};

const tabOf = (p: Product): Tab => (p.status === "draft" ? "draft" : p.status === "sold" ? "sold" : "active");

/** Миний бараа: зарагдаж байгаа, ноорог, зарагдсан (захиалга, илгээх үйлдэл, сарын дүн) */
export default async function SellerProducts({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const tab: Tab = TABS.find((x) => x === sp.tab) ?? "active";
  const { lang, t } = await getDict();
  const ctx = await getSellerContext(tab === "active" ? "/seller/products" : `/seller/products?tab=${tab}`);
  const live = ctx.mode === "live";
  let products: Product[];
  let s = DEMO_SUMMARY;
  let orders: SellerOrder[] = SELLER_ORDERS;
  if (ctx.mode === "live") {
    [products, s, orders] = await Promise.all([getSellerProducts(ctx.token), getSellerSummary(ctx.token), getSellerOrders(ctx.token, 100)]);
  } else products = await getProducts({ seller: DEMO_SELLER });
  const list = products.filter((p) => tabOf(p) === tab);
  const tabs = TABS.map((id) => ({
    id,
    label: { active: t.tabActive, draft: t.tabDraft, sold: t.tabSold }[id],
    count: id === "sold" ? 0 : products.filter((p) => tabOf(p) === id).length,
  }));
  const stats = [
    { k: t.salesMonth, v: formatMNT(s.monthSales), note: lang === "mn" ? `${s.monthOrders} захиалга` : `${s.monthOrders} orders` },
    { k: t.payoutLabel, v: formatMNT(s.monthPayout), note: `10% ${t.commission}: ${formatMNT(s.monthCommission)}` },
    { k: t.toShip, v: String(s.toShip), note: t.shipWithin, alert: s.toShip > 0 },
  ];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(32px,4vw,44px)] leading-none font-bold tracking-tight">{t.myListings}</h1>
        <Link href="/seller/products/new" className="btn-primary">
          {t.addListing}
        </Link>
      </div>
      <nav aria-label={t.myListings} className="no-scrollbar relative mb-6 flex gap-2 overflow-x-auto">
        {tabs.map((x) => (
          <Link
            key={x.id}
            href={x.id === "active" ? "/seller/products" : `/seller/products?tab=${x.id}`}
            aria-current={x.id === tab ? "page" : undefined}
            className={`flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap ${
              x.id === tab ? "border-accent bg-accent text-on-ink hover:text-on-ink" : "border-line bg-cream text-ink hover:border-ink"
            }`}
          >
            {x.label}
            {x.count > 0 && <span className="text-xs opacity-80">{x.count}</span>}
            {x.id === "sold" && s.toShip > 0 && (
              <span title={t.toShip} className="rounded-full bg-brick px-2 py-0.5 text-[11px] text-on-ink">
                {s.toShip}
                <span className="sr-only"> {t.toShip}</span>
              </span>
            )}
          </Link>
        ))}
      </nav>
      {tab === "sold" && (
        <>
          <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            {stats.map((x) => (
              <div key={x.k} className="flex flex-col gap-1.5 rounded-3xl border border-line bg-cream p-5">
                <span className="text-[13px] text-muted">{x.k}</span>
                <strong className={`text-3xl font-semibold ${x.alert ? "text-brick" : ""}`}>{x.v}</strong>
                <span className="text-xs text-muted">{x.note}</span>
              </div>
            ))}
          </div>
          <OrdersTable orders={orders} live={live} />
          {list.length > 0 && <h2 className="mt-10 mb-4 text-2xl font-bold tracking-tight">{t.soldItems}</h2>}
        </>
      )}
      {(tab !== "sold" || list.length > 0) && (
          <div className="relative overflow-x-auto rounded-3xl border border-line bg-cream">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs font-bold tracking-wider text-muted uppercase">
                  <th scope="col" className="px-4 py-3">{t.items}</th>
                  <th scope="col" className="px-4 py-3">{t.category}</th>
                  <th scope="col" className="px-4 py-3">{t.condition}</th>
                  <th scope="col" className="px-4 py-3">{t.amount}</th>
                  <th scope="col" className="px-4 py-3">{t.status}</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">{t.actions}</span></th>
                </tr>
              </thead>
              <tbody>
                {list.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted">
                      {t.noListings}
                    </td>
                  </tr>
                )}
                {list.map((p) => (
                  <tr key={p.id} className="border-b border-line-soft last:border-b-0">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3.5">
                        <ProductArt src={p.images[0]} tone={p.tone} className="w-12 flex-none" sizes="48px" />
                        <span className="flex flex-col">
                          <Link href={`/products/${p.slug}`} className="font-semibold">
                            {p.name}
                          </Link>
                          {p.number && <span className="font-mono text-xs text-muted">{serialNo("B", p.number)}</span>}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{productCategoryName(p, lang)}</td>
                    <td className="px-4 py-3">
                      {p.kind === "local" ? (
                        <span className="text-xs font-bold whitespace-nowrap text-olive-ink">{t.local}</span>
                      ) : (
                        <StarRating grade={p.grade} label={t.condition} word={GRADE_NAMES[lang][p.grade].short} size={13} />
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold whitespace-nowrap">{formatMNT(p.price)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                          p.status === "available" ? "bg-fresh text-fresh-ink" : p.status === "draft" ? "bg-chip text-ink" : "bg-paper text-muted"
                        }`}
                      >
                        {p.status === "available" ? t.stActive : p.status === "draft" ? t.stDraft : t.sold}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex flex-wrap items-center justify-end gap-1">
                        <Link href={`/seller/products/${p.id}`} className="inline-flex min-h-10 items-center px-2 text-[13px] font-semibold text-olive underline">
                          {t.edit}
                        </Link>
                        {p.status !== "sold" && <DeleteListing id={p.id} live={live} />}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      )}
    </>
  );
}
