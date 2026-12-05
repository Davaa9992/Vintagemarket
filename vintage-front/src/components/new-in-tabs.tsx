"use client";
import Link from "next/link";
import { useState } from "react";
import type { Category, Product } from "@/lib/types";
import { categoryLabel } from "@/lib/i18n";
import { useLang } from "./lang-provider";
import { ProductCard, ProductGrid } from "./product-card";

export function NewInTabs({ products, categories }: { products: Product[]; categories: Category[] }) {
  const { lang, t } = useLang();
  const [tab, setTab] = useState("all");
  const tabs = ["all", ...categories.map((c) => c.slug)];
  const label = (id: string) => {
    const c = categories.find((x) => x.slug === id);
    return c ? categoryLabel(c, lang) : t.all;
  };
  const list = products.filter((p) => tab === "all" || p.category === tab).slice(0, 8);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">{t.newIn}</h2>
          <Link href={tab === "all" ? "/products" : `/products?category=${tab}`} className="link-caps">
            {t.seeAll}
          </Link>
        </div>
        <div>
          <div role="group" aria-label={t.filters} className="flex flex-wrap gap-2">
            {tabs.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={`min-h-9 cursor-pointer rounded-full border px-4 text-[13px] font-medium ${
                  tab === id ? "border-accent bg-accent text-on-ink" : "border-line bg-cream text-ink hover:border-ink"
                }`}
              >
                {id === "all" ? t.all : label(id)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ProductGrid min={240}>
        {list.map((p, i) => (
          <ProductCard key={p.id} p={p} lang={lang} t={t} isNew={tab === "all" && i < 3} />
        ))}
      </ProductGrid>
    </>
  );
}
