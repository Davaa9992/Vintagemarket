"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart, useFavorites } from "@/lib/cart";
import { BagIcon, HeartIcon } from "./icons";

const Badge = ({ n }: { n: number }) =>
  n > 0 ? (
    <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-on-ink">
      {n}
    </span>
  ) : null;

export function CartLink({ label }: { label: string }) {
  const n = useCart().length;
  return (
    <Link href="/cart" aria-label={`${label}, ${n}`} className="relative inline-flex size-11 items-center justify-center text-ink">
      <BagIcon />
      <Badge n={n} />
    </Link>
  );
}

export function FavCount({ label }: { label: string }) {
  const n = useFavorites().length;
  return (
    <Link
      href="/products?saved=1"
      aria-label={`${label}, ${n}`}
      className="relative hidden size-11 items-center justify-center text-ink sm:inline-flex"
    >
      <HeartIcon />
      <Badge n={n} />
    </Link>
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
