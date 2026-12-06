import Link from "next/link";
import { CategoryForm, DeleteCategoryButton } from "@/components/admin/category-form";
import { StatusSelect } from "@/components/admin/status-select";
import { ProductArt } from "@/components/product-art";
import { adminCategoryVisibleAction } from "@/lib/actions";
import { getAdminContext } from "@/lib/admin";
import { getAdminCategories } from "@/lib/api";
import { getDict } from "@/lib/lang";

type Search = Promise<{ edit?: string }>;

/** Админ: ангилал нэмэх, засах, нуух, (бараагүй бол) устгах */
export default async function AdminCategories({ searchParams }: { searchParams: Search }) {
  const ctx = await getAdminContext();
  if (!ctx) return null;
  const [{ t }, categories, { edit }] = await Promise.all([getDict(), getAdminCategories(ctx.token), searchParams]);
  const editing = edit ? categories.find((c) => c.id === edit) : undefined;
  const options = [
    { value: "1", label: t.catShown },
    { value: "0", label: t.catHidden },
  ];
  const th = "px-4 py-3";
  const td = "px-4 py-3";
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[760px] text-sm text-muted">{t.catHiddenNote}</p>
      <CategoryForm key={editing?.id ?? "new"} initial={editing} />
      <div className="relative overflow-x-auto rounded-3xl border border-line bg-cream">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs font-bold tracking-wider text-muted uppercase">
              <th scope="col" className={th}>{t.categoriesAdmin}</th>
              <th scope="col" className={th}>{t.catSlug}</th>
              <th scope="col" className={th}>{t.catOrder}</th>
              <th scope="col" className={th}>
                <abbr title={t.catCountNote} className="no-underline">{t.catCount}</abbr>
              </th>
              <th scope="col" className={th}>{t.status}</th>
              <th scope="col" className={`${th} text-right`}>
                <span className="sr-only">{t.edit}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted">{t.catNone}</td>
              </tr>
            )}
            {categories.map((c, i) => (
              <tr key={c.id} className={`border-b border-line-soft last:border-b-0 ${c.id === editing?.id ? "bg-panel" : ""}`}>
                <td className={td}>
                  <span className="flex items-center gap-3.5">
                    <ProductArt src={c.image} tone={i % 4} ratio="aspect-square" className="w-12 flex-none" sizes="48px" />
                    <span className="flex flex-col">
                      <strong className={c.visible ? "" : "text-muted"}>{c.name}</strong>
                      <span className="text-xs text-muted" lang="en">{c.nameEn ?? "—"}</span>
                    </span>
                  </span>
                </td>
                <td className={`${td} font-mono text-xs`}>
                  {c.slug}
                  {c.kind === "local" && <span className="mt-1 block font-sans font-bold text-olive-ink">{t.local}</span>}
                </td>
                <td className={td}>{c.position ?? "—"}</td>
                <td className={`${td} whitespace-nowrap`} title={t.catCountNote}>
                  {c.count ?? 0} / {c.total}
                </td>
                <td className={td}>
                  <StatusSelect id={c.id} value={c.visible ? "1" : "0"} options={options} label={`${t.status} ${c.name}`} action={adminCategoryVisibleAction} />
                </td>
                <td className={`${td} text-right`}>
                  <span className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                    <Link href={`/admin/categories?edit=${c.id}`} className="min-h-10 content-center text-sm font-semibold text-accent-dark underline" aria-label={`${t.edit}: ${c.name}`}>
                      {t.edit}
                    </Link>
                    <DeleteCategoryButton id={c.id} name={c.name} total={c.total} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
