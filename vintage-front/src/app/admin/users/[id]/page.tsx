import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusSelect } from "@/components/admin/status-select";
import { statusLabel } from "@/components/order-card";
import { ProductArt } from "@/components/product-art";
import { adminUserBlockAction } from "@/lib/actions";
import { getAdminContext } from "@/lib/admin";
import { getAdminUser, type AdminOrderStatus } from "@/lib/api";
import { formatMNT, serialNo } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { getDict } from "@/lib/lang";
import type { Product } from "@/lib/types";

type Params = Promise<{ id: string }>;

const orderStatus = (t: Dict, s: AdminOrderStatus) =>
  ({ pending: t.stPendingBuyer, paid: t.stPaidBuyer, shipped: t.stShipped, completed: t.stCompleted, cancelled: t.stCancelled })[s] ?? s;

const productStatus = (t: Dict, s: Product["status"]) =>
  ({ available: t.tabActive, draft: t.tabDraft, sold: t.sold, reserved: t.reserved })[s] ?? s;

/** Админ: нэг хэрэглэгчийн профайл, бараа, борлуулалт (зарагчаар), худалдан авалт */
export default async function AdminUserPage({ params }: { params: Params }) {
  const ctx = await getAdminContext();
  if (!ctx) return null;
  const { id } = await params;
  if (!/^[0-9a-f]{24}$/i.test(id)) notFound();
  const { lang, t } = await getDict();
  const d = await getAdminUser(ctx.token, id);
  if (!d) notFound();
  const { user: u, totals } = d;
  const date = (s?: string) => (s ? new Date(s).toLocaleDateString(lang === "mn" ? "mn-MN" : "en-GB") : "—");
  const roles: Record<string, string> = { customer: t.roleCustomer, seller: t.roleSeller, admin: t.roleAdmin };
  const card = "rounded-3xl border border-line bg-cream";
  const th = "px-4 py-3";
  const td = "px-4 py-3";
  const stats = [
    { k: t.userListings, v: String(totals.listings), note: `${t.sold}: ${totals.sold}` },
    { k: t.salesTotal, v: formatMNT(totals.salesAmount), note: `${totals.salesCount} · ${t.commission} ${formatMNT(totals.commission)}` },
    { k: t.payoutLabel, v: formatMNT(totals.payout), note: t.countedNote },
    { k: t.purchasesTotal, v: formatMNT(totals.purchasesAmount), note: `${totals.purchasesCount}` },
  ];
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/users" className="self-start text-sm font-semibold text-accent-dark underline">
        ← {t.backToUsers}
      </Link>

      <section aria-label={u.name} className={`${card} flex flex-wrap items-start justify-between gap-5 p-5 sm:p-7`}>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="font-mono text-sm text-muted">{serialNo("U", u.number) || "—"}</span>
          <h1 className="text-[clamp(26px,3.4vw,36px)] leading-tight font-bold tracking-tight break-words">{u.name}</h1>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">{t.phone}</dt>
            <dd>{u.phone}</dd>
            <dt className="text-muted">{t.email}</dt>
            <dd className="break-all">{u.email ?? "—"}</dd>
            <dt className="text-muted">{t.location}</dt>
            <dd>{u.city ?? "—"}</dd>
            <dt className="text-muted">{t.role}</dt>
            <dd>{roles[u.role] ?? u.role}</dd>
            <dt className="text-muted">{t.joined}</dt>
            <dd>{date(u.createdAt)}</dd>
            <dt className="text-muted">{t.lastLogin}</dt>
            <dd>{date(u.lastLogin)}</dd>
          </dl>
        </div>
        <div className="flex flex-col items-end gap-1 text-sm">
          <span className="text-muted">{t.status}</span>
          {u.id === ctx.user.id ? (
            <span>{t.userActive}</span>
          ) : (
            <StatusSelect
              id={u.id}
              value={u.blocked ? "1" : "0"}
              options={[
                { value: "0", label: t.userActive },
                { value: "1", label: t.userBlocked },
              ]}
              label={`${t.status} ${u.name}`}
              action={adminUserBlockAction}
            />
          )}
        </div>
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {stats.map((x) => (
          <div key={x.k} className={`${card} flex flex-col gap-1.5 p-5`}>
            <span className="text-[13px] text-muted">{x.k}</span>
            <strong className="text-2xl font-semibold">{x.v}</strong>
            <span className="text-xs text-muted">{x.note}</span>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">
          {t.userListings} <span className="text-base font-normal text-muted">{d.products.length}</span>
        </h2>
        <div className={`relative overflow-x-auto ${card}`}>
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-bold tracking-wider text-muted uppercase">
                <th scope="col" className={th}>{t.items}</th>
                <th scope="col" className={th}>{t.amount}</th>
                <th scope="col" className={th}>{t.joined}</th>
                <th scope="col" className={`${th} text-right`}>{t.status}</th>
              </tr>
            </thead>
            <tbody>
              {d.products.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted">{t.noListings}</td>
                </tr>
              )}
              {d.products.map((p, i) => (
                <tr key={p.id} className="border-b border-line-soft last:border-b-0">
                  <td className={td}>
                    <span className="flex items-center gap-3.5">
                      <ProductArt src={p.image} tone={i % 4} className="w-12 flex-none" sizes="48px" />
                      <span className="flex flex-col">
                        <Link href={`/products/${p.slug}`} className="font-semibold">{p.name}</Link>
                        {p.number && <span className="font-mono text-xs text-muted">{serialNo("B", p.number)}</span>}
                      </span>
                    </span>
                  </td>
                  <td className={`${td} font-bold whitespace-nowrap`}>{formatMNT(p.price)}</td>
                  <td className={`${td} whitespace-nowrap`}>{date(p.createdAt)}</td>
                  <td className={`${td} text-right whitespace-nowrap`}>{productStatus(t, p.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">
          {t.userSales} <span className="text-base font-normal text-muted">{d.sales.length}</span>
        </h2>
        <div className={`relative overflow-x-auto ${card}`}>
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-bold tracking-wider text-muted uppercase">
                <th scope="col" className={th}>{t.orderNumber}</th>
                <th scope="col" className={th}>{t.buyer}</th>
                <th scope="col" className={th}>{t.items}</th>
                <th scope="col" className={th}>{t.amount}</th>
                <th scope="col" className={th}>{t.commission10}</th>
                <th scope="col" className={`${th} text-right`}>{t.status}</th>
              </tr>
            </thead>
            <tbody>
              {d.sales.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">{t.noSales}</td>
                </tr>
              )}
              {d.sales.map((s) => (
                <tr key={s.id} className="border-b border-line-soft last:border-b-0">
                  <td className={td}>
                    <span className="flex flex-col">
                      <strong className="font-mono">{s.code}</strong>
                      <span className="text-xs text-muted">{date(s.createdAt)}</span>
                    </span>
                  </td>
                  <td className={td}>
                    <span className="flex flex-col">
                      {s.buyer.name}
                      <span className="text-xs text-muted">{s.buyer.phone}</span>
                    </span>
                  </td>
                  <td className={`${td} max-w-[240px]`}>{s.items}</td>
                  <td className={`${td} font-bold whitespace-nowrap`}>{formatMNT(s.subtotal)}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatMNT(s.commission)}</td>
                  <td className={`${td} text-right whitespace-nowrap`}>{statusLabel(t, s.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">
          {t.userPurchases} <span className="text-base font-normal text-muted">{d.purchases.length}</span>
        </h2>
        <div className={`relative overflow-x-auto ${card}`}>
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-bold tracking-wider text-muted uppercase">
                <th scope="col" className={th}>{t.orderNumber}</th>
                <th scope="col" className={th}>{t.items}</th>
                <th scope="col" className={th}>{t.seller}</th>
                <th scope="col" className={th}>{t.total}</th>
                <th scope="col" className={`${th} text-right`}>{t.status}</th>
              </tr>
            </thead>
            <tbody>
              {d.purchases.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted">{t.noPurchases}</td>
                </tr>
              )}
              {d.purchases.map((o) => (
                <tr key={o.id} className="border-b border-line-soft last:border-b-0">
                  <td className={td}>
                    <span className="flex flex-col">
                      <strong className="font-mono">{o.code}</strong>
                      <span className="text-xs text-muted">{date(o.createdAt)}</span>
                    </span>
                  </td>
                  <td className={`${td} max-w-[260px]`}>{o.items}</td>
                  <td className={td}>{o.sellers}</td>
                  <td className={`${td} font-bold whitespace-nowrap`}>{formatMNT(o.total)}</td>
                  <td className={`${td} text-right whitespace-nowrap`}>{orderStatus(t, o.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
