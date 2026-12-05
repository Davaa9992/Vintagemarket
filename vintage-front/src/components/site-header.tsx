import Link from "next/link";
import { CATEGORY_NAMES, type Dict, type Lang } from "@/lib/i18n";
import { VISIBLE_CATEGORY_SLUGS } from "@/lib/types";
import { LangSwitch } from "./lang-provider";
import { AccountLink, CartLink, FavCount, HeaderShell, HomeNavLink, MobileMenu, SearchButton } from "./header-client";
import { Wordmark } from "./wordmark";

export function SiteHeader({ lang, t }: { lang: Lang; t: Dict }) {
  const menuLinks = [
    { href: "/", label: t.homePage },
    { href: "/products", label: t.newIn },
    ...VISIBLE_CATEGORY_SLUGS.map((c) => ({ href: `/products?category=${c}`, label: CATEGORY_NAMES[lang][c] })),
  ];
  return (
    <HeaderShell>
      <div className="border-b border-line bg-panel text-xs tracking-wide text-ink-2">
        <div className="container-vm flex flex-wrap justify-between gap-x-4 gap-y-1 py-2">
          <span>{t.topbar}</span>
          <Link href="/seller/products/new" className="font-semibold text-ink hover:underline">
            {t.becomeSeller} →
          </Link>
        </div>
      </div>
      <div className="container-vm grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 pt-4">
        <div className="flex items-center gap-3">
          <MobileMenu links={menuLinks} />
          <div className="hidden items-center gap-3 sm:flex">
            <LangSwitch />
            <span className="text-[13px] text-faint">₮ MNT</span>
          </div>
        </div>
        <Link href="/" aria-label="Vintage Mongolia" className="col-start-2 text-ink hover:text-ink">
          <Wordmark />
        </Link>
        <div className="col-start-3 flex justify-end">
          <SearchButton />
          <span className="hidden min-[380px]:contents">
            <FavCount label={t.favorites} />
          </span>
          <AccountLink label={t.account} />
          <CartLink label={t.cart} />
        </div>
      </div>
      <nav aria-label={t.categoriesNav} className="no-scrollbar container-vm nav-caps flex gap-7 overflow-x-auto py-4 whitespace-nowrap sm:justify-center">
        <HomeNavLink label={t.homePage} />
        <Link href="/products">
          {t.newIn}
        </Link>
        {VISIBLE_CATEGORY_SLUGS.map((c) => (
          <Link key={c} href={`/products?category=${c}`}>
            {CATEGORY_NAMES[lang][c]}
          </Link>
        ))}
      </nav>
    </HeaderShell>
  );
}
