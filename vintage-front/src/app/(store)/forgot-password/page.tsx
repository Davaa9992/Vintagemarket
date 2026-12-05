import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetFlow } from "@/components/reset-flow";
import { hasBackend } from "@/lib/api";
import { getDict } from "@/lib/lang";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Нууц үг сэргээх" };

type Search = Promise<{ next?: string; phone?: string }>;

export default async function Page({ searchParams }: { searchParams: Search }) {
  const { t } = await getDict();
  const sp = await searchParams;
  const raw = sp.next ?? "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  if (await getSession()) redirect(next);
  return (
    <div className="container-vm flex justify-center pt-14 pb-10">
      <div className="flex w-full max-w-[440px] flex-col gap-6 rounded-3xl border border-line bg-cream p-6 sm:p-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold tracking-tight">{t.resetTitle}</h1>
          <p className="text-[15px] text-ink-2">{t.resetIntro}</p>
        </div>
        {!hasBackend && <p className="rounded-lg bg-paper px-4 py-3 text-sm text-ink-2">{t.demoNote}</p>}
        <ResetFlow next={next} initialPhone={(sp.phone ?? "").replace(/\D/g, "").slice(0, 11)} />
      </div>
    </div>
  );
}
