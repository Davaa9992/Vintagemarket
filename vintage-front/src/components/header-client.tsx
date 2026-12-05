"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useCart, useFavorites } from "@/lib/cart";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "./icons";
import { LangSwitch, useLang } from "./lang-provider";

const Badge = ({ n }: { n: number }) =>
  n > 0 ? (
    <span
      aria-hidden="true"
      className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-ink"
    >
      {n}
    </span>
  ) : null;

const iconBtn = "relative inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-paper";

export function CartLink({ label }: { label: string }) {
  const n = useCart().length;
  return (
    <Link href="/cart" aria-label={`${label}, ${n}`} className={iconBtn}>
      <BagIcon />
      <Badge n={n} />
    </Link>
  );
}

export function FavCount({ label }: { label: string }) {
  const n = useFavorites().length;
  return (
    <Link href="/products?saved=1" aria-label={`${label}, ${n}`} className={iconBtn}>
      <HeartIcon />
      <Badge n={n} />
    </Link>
  );
}

/** Нэвтэрсэн бол /account, үгүй бол /account нь /login руу шилжүүлнэ */
export function AccountLink({ label }: { label: string }) {
  return (
    <Link href="/account" aria-label={label} className={iconBtn}>
      <UserIcon />
    </Link>
  );
}

/** Нээгдсэн хуудсаа санана: өөр хуудас руу шилжихэд автоматаар хаагдана (effect шаардлагагүй) */
function usePanel() {
  const path = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  const close = useCallback(() => setOpenAt(null), []);
  const toggle = useCallback(() => setOpenAt((cur) => (cur === path ? null : path)), [path]);
  return { open, close, toggle, path };
}

/** Esc дарахад хаана */
function useEscape(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);
}

/** Хайлтын товч: дарахад дээрээс хайлтын мөр гарч, /products?q=... руу илгээнэ */
export function SearchButton() {
  const { t } = useLang();
  const { open, close, toggle } = usePanel();
  useEscape(open, close);
  return (
    <>
      <button type="button" aria-label={t.search} aria-expanded={open} aria-controls="site-search" onClick={toggle} className={iconBtn}>
        <SearchIcon />
      </button>
      {open && (
        <div id="site-search" className="fixed inset-x-0 top-0 z-50 border-b border-line bg-cream shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
          <form action="/products" method="get" role="search" onSubmit={close} className="container-vm flex items-center gap-2 py-4">
            <label htmlFor="site-search-input" className="sr-only">
              {t.search}
            </label>
            <input
              id="site-search-input"
              name="q"
              type="search"
              autoFocus
              placeholder={t.homeSearchPlaceholder}
              className="field min-h-12 min-w-0 flex-1"
            />
            <button type="submit" className="btn-primary shrink-0 px-4 sm:px-5">
              <SearchIcon size={18} />
              <span className="hidden sm:inline">{t.search}</span>
            </button>
            <button type="button" onClick={close} aria-label={t.close} className={iconBtn}>
              <CloseIcon size={14} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

/** Утсан дээрх цэс: ☰ дарахад хажуугаас цэс гарна */
export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const { t } = useLang();
  const { open, close, toggle, path } = usePanel();
  useEscape(open, close);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  const row = "flex min-h-12 items-center rounded-lg px-3 text-[15px] font-semibold hover:bg-paper";
  return (
    <>
      <button type="button" aria-label={t.menu} aria-expanded={open} aria-controls="mobile-menu" onClick={toggle} className={`${iconBtn} sm:hidden`}>
        <MenuIcon />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 sm:hidden">
          <button type="button" aria-label={t.close} onClick={close} className="absolute inset-0 cursor-default bg-black/30" />
          <nav
            id="mobile-menu"
            aria-label={t.menu}
            className="absolute inset-y-0 left-0 flex w-[min(320px,85vw)] flex-col gap-1 overflow-y-auto bg-cream p-4 shadow-[8px_0_24px_rgba(0,0,0,0.12)]"
          >
            <div className="mb-2 flex items-center justify-between">
              <strong className="text-lg">{t.menu}</strong>
              <button type="button" onClick={close} aria-label={t.close} className={iconBtn}>
                <CloseIcon size={14} />
              </button>
            </div>
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={close} aria-current={path === l.href ? "page" : undefined} className={`${row} ${path === l.href ? "text-accent-dark" : ""}`}>
                {l.label}
              </Link>
            ))}
            <hr className="my-2 border-line" />
            <Link href="/products?saved=1" onClick={close} className={row}>
              {t.favorites}
            </Link>
            <Link href="/account" onClick={close} className={row}>
              {t.account}
            </Link>
            <Link href="/cart" onClick={close} className={row}>
              {t.cart}
            </Link>
            <Link href="/seller/products" onClick={close} className={row}>
              {t.myListings}
            </Link>
            <Link href="/seller/products/new" onClick={close} className={row}>
              {t.becomeSeller}
            </Link>
            <div className="mt-auto flex items-center gap-3 px-3 pt-4">
              <LangSwitch />
              <span className="text-[13px] text-faint">₮ MNT</span>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

/** Цэсний холбоос: одоогийн хуудсанд байвал тод харагдана */
export function HomeNavLink({ label }: { label: string }) {
  const active = usePathname() === "/";
  return (
    <Link href="/" aria-current={active ? "page" : undefined} className={active ? "font-bold text-accent-dark" : undefined}>
      {label}
    </Link>
  );
}

/** Нүүр хуудсан дээр толгой hero самбар дээр давхарлана, бусад хуудсанд цагаан дэвсгэртэй */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const home = usePathname() === "/";
  return <header className={home ? "absolute inset-x-0 top-0 z-20" : "border-b border-line bg-cream"}>{children}</header>;
}
