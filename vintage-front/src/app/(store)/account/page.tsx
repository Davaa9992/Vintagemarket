import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BagIcon, HeartIcon, SearchIcon, TruckIcon } from "@/components/icons";
import { OrderCard } from "@/components/order-card";
import { getMyOrders, hasBackend } from "@/lib/api";
import { logoutAction } from "@/lib/actions";
import { getDict } from "@/lib/lang";
import { getSession, getToken } from "@/lib/session";

export const metadata: Metadata = { title: "Миний бүртгэл" };

/** "Бат Дорж" → "БД" */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
}

export default async function AccountPage() {
  const { lang, t } = await getDict();
  if (!hasBackend) redirect("/seller");
  const [user, token] = await Promise.all([getSession(), getToken()]);
  if (!user || !token) redirect("/login?next=/account");
  const orders = await getMyOrders(token);

  const tile = "flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-cream px-4 py-3 text-sm font-semibold hover:border-ink";
  const icon = "flex size-9 flex-none items-center justify-center rounded-full bg-paper";

  return (
    <div className="container-vm flex max-w-[960px] flex-col gap-8 pt-10 pb-10">
      {/* Профайл */}
      <section aria-label={t.account} className="flex flex-wrap items-center gap-5 rounded-3xl border border-line bg-cream p-5 sm:p-7">
        <span
          aria-hidden="true"
          className="flex size-16 flex-none items-center justify-center rounded-full bg-accent text-xl font-bold text-on-ink"
        >
          {initialsOf(user.name)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[13px] text-muted">{t.hello},</span>
          <h1 className="text-[clamp(24px,3.4vw,32px)] leading-tight font-bold tracking-tight break-words">{user.name}</h1>
          <span className="text-sm text-muted">{user.phone}</span>
          {user.email && <span className="text-sm break-all text-muted">{user.email}</span>}
        </div>
        <form action={logoutAction}>
          <button type="submit" className="btn-outline min-h-10 px-4">
            {t.logout}
          </button>
        </form>
      </section>

      {/* Хурдан холбоосууд */}
      <nav aria-label={t.quickLinks} className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4">
        <a href="#orders" className={tile}>
          <span className={icon}>
            <BagIcon size={18} />
          </span>
          {t.myOrders}
        </a>
        <Link href="/products?saved=1" className={tile}>
          <span className={icon}>
            <HeartIcon size={18} />
          </span>
          {t.favorites}
        </Link>
        <Link href="/track" className={tile}>
          <span className={icon}>
            <TruckIcon size={18} />
          </span>
          {t.trackOrder}
        </Link>
        {user.role === "admin" ? (
          <Link href="/admin" className={tile}>
            <span className={icon}>
              <SearchIcon size={18} />
            </span>
            {t.adminArea}
          </Link>
        ) : user.shop ? (
          <Link href="/seller" className={tile}>
            <span className={icon}>
              <BagIcon size={18} />
            </span>
            {t.sellerDashboard}
          </Link>
        ) : (
          <Link href="/seller" className={`${tile} font-medium text-muted`}>
            <span className={icon}>
              <BagIcon size={18} />
            </span>
            {t.openShop}
          </Link>
        )}
      </nav>
      {user.role === "admin" && user.shop && (
        <Link href="/seller" className="-mt-4 self-start text-sm font-semibold text-accent-dark underline">
          {t.sellerDashboard}
        </Link>
      )}

      {/* Захиалгууд */}
      <section id="orders" aria-labelledby="orders-title" className="flex scroll-mt-6 flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="orders-title" className="section-title">
            {t.myOrders}
          </h2>
          {orders.length > 0 && <span className="text-sm text-muted">{orders.length}</span>}
        </div>
        {orders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl bg-panel px-6 py-12 text-center">
            <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-cream">
              <BagIcon size={24} />
            </span>
            <strong className="text-lg">{t.noMyOrders}</strong>
            <p className="max-w-[360px] text-sm text-muted">{t.noOrdersHint}</p>
            <Link href="/products" className="btn-primary mt-2">
              {t.shopNow}
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {orders.map((o) => (
              <OrderCard key={o.code} o={o} t={t} lang={lang} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
