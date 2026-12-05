"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "../lang-provider";

export function AdminNav() {
  const { t } = useLang();
  const path = usePathname();
  const items = [
    { href: "/admin", label: t.allOrders },
    { href: "/admin/products", label: t.productsAdmin },
    { href: "/admin/users", label: t.usersAdmin },
    { href: "/admin/categories", label: t.categoriesAdmin },
  ];
  return (
    <nav aria-label={t.adminArea} className="no-scrollbar mb-8 flex gap-2 overflow-x-auto">
      {items.map((i) => {
        const on = i.href === "/admin" ? path === i.href : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap ${on ? "border-accent bg-accent text-on-ink" : "border-line bg-cream text-ink hover:border-ink"}`}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
