import "server-only";
import { cookies } from "next/headers";
import { apiFetch, hasBackend } from "./api";
import type { SessionUser } from "./types";

/** Backend холбогдоогүй үед харагдах жишээ зарагч */
export const DEMO_SELLER = "ganbold";

/** JWT-г httpOnly cookie-д хадгална (lib/actions.ts) */
export const TOKEN_COOKIE = "vm_token";

export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}

interface BackendMe {
  _id: string;
  number?: number;
  full_name: string;
  phone: string;
  email?: string;
  role: SessionUser["role"];
  city?: string;
  district?: string;
}

/** Нэвтэрсэн хэрэглэгч (token хүчингүй бол null) */
export async function getSession(): Promise<SessionUser | null> {
  if (!hasBackend) return null;
  const token = await getToken();
  if (!token) return null;
  try {
    const me = await apiFetch<BackendMe>("/user/info", { token });
    return { id: me._id, number: me.number, name: me.full_name, phone: me.phone, email: me.email || undefined, role: me.role, city: me.city || undefined, district: me.district || undefined };
  } catch {
    return null;
  }
}
