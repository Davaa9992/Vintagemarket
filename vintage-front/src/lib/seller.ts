import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { hasBackend } from "./api";
import { getSession, getToken } from "./session";
import type { SessionUser } from "./types";

export type SellerContext = { mode: "demo" } | { mode: "live"; token: string; user: SessionUser };

/** Зарах хуудас бүрт: нэвтрээгүй бол нэвтэрсний дараа тухайн хуудас руу (next) буцаана */
export const getSellerContext = cache(async (next: string): Promise<SellerContext> => {
  if (!hasBackend) return { mode: "demo" };
  const [user, token] = await Promise.all([getSession(), getToken()]);
  if (!user || !token) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { mode: "live", token, user };
});
