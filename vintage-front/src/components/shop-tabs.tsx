"use client";
import { useState } from "react";
import { useLang } from "./lang-provider";

type Tab = "items" | "reviews" | "about";

export function ShopTabs({
  labels,
  items,
  reviews,
  about,
}: {
  labels: Record<Tab, string>;
  items: React.ReactNode;
  reviews: React.ReactNode;
  about: React.ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("items");
  const panels: Record<Tab, React.ReactNode> = { items, reviews, about };
  return (
    <>
      <div role="tablist" className="no-scrollbar mt-12 flex gap-2 overflow-x-auto">
        {(Object.keys(labels) as Tab[]).map((k) => (
          <button
            key={k}
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            onClick={() => setTab(k)}
            className={`min-h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold whitespace-nowrap ${
              tab === k ? "border-accent bg-accent text-on-ink" : "border-line bg-cream text-ink hover:border-ink"
            }`}
          >
            {labels[k]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-9">
        {panels[tab]}
      </div>
    </>
  );
}

export function FollowButton() {
  const { t } = useLang();
  const [on, setOn] = useState(false);
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn(!on)} className={on ? "btn-outline" : "btn-primary"}>
      {on ? t.following : t.follow}
    </button>
  );
}
