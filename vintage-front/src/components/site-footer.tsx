import Link from "next/link";
import type { Dict } from "@/lib/i18n";
import { Wordmark } from "./wordmark";

export function SiteFooter({ t }: { t: Dict }) {
  const col = "flex flex-col gap-2.5 text-sm";
  const head = "text-xs font-bold tracking-[0.12em] text-muted uppercase";
  const a = "text-ink-2 hover:text-ink hover:underline";
  return (
    <footer className="mt-24 border-t border-line bg-panel text-ink">
      <div className="container-vm grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-10 pt-16 pb-10">
        <div className="flex flex-col gap-3">
          <Wordmark size="sm" align="start" />
          <p className="max-w-[280px] text-sm leading-relaxed text-muted">{t.footerAbout}</p>
        </div>
        <div className={col}>
          <strong className={head}>{t.footerShop}</strong>
          <Link href="/products" className={a}>{t.newIn}</Link>
          <Link href="/products" className={a}>{t.allCategories}</Link>
        </div>
        <div className={col}>
          <strong className={head}>{t.footerHelp}</strong>
          <Link href="/track" className={a}>{t.trackOrder}</Link>
          <Link href="/help#delivery" className={a}>{t.delivery}</Link>
          <Link href="/help#payment" className={a}>{t.payment}</Link>
          <Link href="/help#contact" className={a}>{t.contact}</Link>
        </div>
        <div className={col}>
          <strong className={head}>{t.footerSeller}</strong>
          <Link href="/seller/products/new" className={a}>{t.becomeSeller}</Link>
          <Link href="/help#fees" className={a}>{t.feesAndPayouts}</Link>
          <Link href="/help#sell" className={a}>{t.howToSell}</Link>
        </div>
      </div>
      <div className="container-vm flex flex-wrap justify-between gap-4 border-t border-line pt-5 pb-8 text-[13px] text-muted">
        <span>© 2026 Vintage Mongolia</span>
        <span>Монгол / English · ₮ MNT</span>
      </div>
    </footer>
  );
}
