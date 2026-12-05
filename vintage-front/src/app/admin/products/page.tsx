import Link from "next/link";
import { SearchForm } from "@/components/admin/search-form";
import { StatusSelect } from "@/components/admin/status-select";
import { ProductArt } from "@/components/product-art";
import { adminProductPublishAction } from "@/lib/actions";
import { getAdminContext } from "@/lib/admin";
import { getAdminProducts } from "@/lib/api";
import { formatMNT, serialNo } from "@/lib/format";
import { productCategoryName } from "@/lib/i18n";
import { getDict } from "@/lib/lang";

type Search = Promise<{ q?: string }>;

export default async function AdminProducts({ searchParams }: { searchParams: Search }) {
  const ctx = await getAdminContext();
  if (!ctx) return null;
  const { lang, t } = await getDict();
  const { q = "" } = await searchParams;
  const products = await getAdminProducts(ctx.token, q.trim().slice(0, 60));
  const options = [
    { value: "1", label: t.prodPublished },
    { value: "0", label: t.prodHidden },
  ];
  return (
    <>
      <SearchForm q={q} placeholder={t.searchProducts} label={t.search} />
      <div className="relative overflow-x-auto rounded-3xl border border-line bg-cream">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs font-bold tracking-wider text-muted uppercase">
              <th scope="col" className="px-4 py-3">{t.items}</th>
              <th scope="col" className="px-4 py-3">{t.category}</th>
              <th scope="col" className="px-4 py-3">{t.seller}</th>
              <th scope="col" className="px-4 py-3">{t.location}</th>
              <th scope="col" className="px-4 py-3">{t.amount}</th>
              <th scope="col" className="px-4 py-3 text-right">{t.status}</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">
                  {t.noListings}
                </td>
              </tr>
            )}
            {products.map((p) => (
              <tr key={p.id} className="border-b border-line-soft last:border-b-0">
                <td className="px-4 py-3">
                  <span className="flex items-center gap-3.5">
                    <ProductArt src={p.image} tone={p.tone} className="w-12 flex-none" sizes="48px" />
                    <span className="flex flex-col">
                      <Link href={`/products/${p.slug}`} className="font-semibold">
                        {p.name}
                      </Link>
                      {p.number && <span className="font-mono text-xs text-muted">{serialNo("B", p.number)}</span>}
                    </span>
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{productCategoryName(p, lang)}</td>
                <td className="px-4 py-3 whitespace-nowrap">{p.seller}</td>
                <td className="px-4 py-3 text-muted">{p.city}</td>
                <td className="px-4 py-3 font-bold whitespace-nowrap">{formatMNT(p.price)}</td>
                <td className="px-4 py-3 text-right">
                  {p.status === "sold" ? (
                    <span className="text-muted">{t.sold}</span>
                  ) : (
                    <StatusSelect id={p.id} value={p.status === "draft" ? "0" : "1"} options={options} label={`${t.status} ${p.name}`} action={adminProductPublishAction} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
