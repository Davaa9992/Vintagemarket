import type { Metadata } from "next";
import { Wordmark } from "@/components/wordmark";
import { getDict } from "@/lib/lang";

export const metadata: Metadata = { title: "Офлайн", robots: { index: false } };

/** Интернэтгүй үед service worker энэ хуудсыг харуулна (public/sw.js) */
export default async function OfflinePage() {
  const { t } = await getDict();
  return (
    <main className="container-vm flex min-h-screen flex-col items-center justify-center gap-5 py-16 text-center">
      <Wordmark />
      <h1 className="text-[clamp(26px,4vw,36px)] font-bold tracking-tight">{t.offlineTitle}</h1>
      <p className="max-w-[420px] text-muted">{t.offlineText}</p>
      {/* Энгийн холбоос: бүтэн ачаалалт хийж сүлжээг дахин шалгана (Link бол офлайн үед ажиллахгүй) */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="btn-primary min-h-11 px-6">
        {t.offlineRetry}
      </a>
    </main>
  );
}
