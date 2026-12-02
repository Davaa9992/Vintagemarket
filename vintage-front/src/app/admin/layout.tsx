import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/admin-nav";
import { Wordmark } from "@/components/wordmark";
import { logoutAction } from "@/lib/actions";
import { getAdminContext } from "@/lib/admin";
import { getDict } from "@/lib/lang";

export const metadata: Metadata = { title: "Админ", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getDict();
  const ctx = await getAdminContext();
  return (
    <>
      <header className="border-b border-line bg-cream">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" aria-label="Vintage Mongolia" className="flex items-center gap-3 text-ink hover:text-ink">
            <Wordmark size="sm" align="start" />
            <span className="rounded-full bg-chip px-2.5 py-1 text-xs font-semibold">{t.adminArea}</span>
          </Link>
          {ctx && (
            <div className="flex items-center gap-4 text-sm">
              <span className="hidden text-muted sm:inline">{ctx.user.name}</span>
              <form action={logoutAction}>
                <button type="submit" className="btn-outline min-h-9 px-4">
                  {t.logout}
                </button>
              </form>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-[1360px] px-4 pt-8 pb-20 sm:px-6">
        {ctx ? (
          <>
            <AdminNav />
            {children}
          </>
        ) : (
          <p className="rounded-lg bg-paper px-4 py-3 text-sm text-ink-2">{t.adminNeedsBackend}</p>
        )}
      </main>
    </>
  );
}
