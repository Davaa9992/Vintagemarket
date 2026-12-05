import { formatMNT } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import type { OrderView, SellerOrderStatus } from "@/lib/types";
import { ProductArt } from "./product-art";

const PILL: Record<SellerOrderStatus, string> = {
  pending: "bg-chip text-ink",
  paid: "bg-chip text-ink",
  shipped: "bg-accent-soft text-accent-dark",
  delivered: "bg-fresh text-fresh-ink",
  cancelled: "bg-paper text-muted",
};

export function statusLabel(t: Dict, s: SellerOrderStatus): string {
  return { pending: t.stPendingBuyer, paid: t.stPaidBuyer, shipped: t.stShipped, delivered: t.stDelivered, cancelled: t.stCancelled }[s];
}

/** Худалдан авагчийн захиалга: дугаар, огноо, төлөв, бараанууд, зарагч тус бүрийн төлөв, нийт дүн */
export function OrderCard({ o, t, lang }: { o: OrderView; t: Dict; lang: "mn" | "en" }) {
  const date = new Date(o.createdAt).toLocaleDateString(lang === "mn" ? "mn-MN" : "en-GB");
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-line bg-cream">
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs text-muted">{t.orderNumber}</span>
          <strong className="text-lg tracking-tight break-all">{o.code}</strong>
          <span className="text-[13px] text-muted">{date}</span>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${PILL[o.status]}`}>{statusLabel(t, o.status)}</span>
      </header>

      {o.sellers.length > 1 && (
        <ul className="flex flex-wrap gap-2 px-5 pb-4 text-[13px]">
          {o.sellers.map((s) => (
            <li key={s.name} className="flex items-center gap-2 rounded-full border border-line px-3 py-1">
              <span className="font-medium">{s.name}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${PILL[s.status]}`}>{statusLabel(t, s.status)}</span>
            </li>
          ))}
        </ul>
      )}

      <ul className="flex flex-col border-t border-line-soft">
        {o.items.map((i, k) => (
          <li key={k} className="flex items-center gap-3.5 border-b border-line-soft px-5 py-3 last:border-b-0">
            {i.image ? (
              <ProductArt src={i.image} tone={0} ratio="aspect-square" className="w-14 flex-none" sizes="56px" />
            ) : (
              <span aria-hidden="true" className="size-14 flex-none rounded-xl bg-paper" />
            )}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="line-clamp-2 text-sm font-medium">{i.name}</span>
              {i.quantity > 1 && <span className="text-xs text-muted">× {i.quantity}</span>}
            </span>
            <span className="text-sm font-semibold whitespace-nowrap">{formatMNT(i.price * i.quantity)}</span>
          </li>
        ))}
      </ul>

      <footer className="flex flex-wrap items-center justify-between gap-3 bg-paper px-5 py-4 text-sm">
        <span className="text-muted">{o.delivery === "pickup" ? t.pickup : t.delivery}</span>
        <span className="flex items-baseline gap-2">
          <span className="text-muted">{t.total}</span>
          <strong className="text-lg">{formatMNT(o.total)}</strong>
        </span>
      </footer>
    </article>
  );
}
