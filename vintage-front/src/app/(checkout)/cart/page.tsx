import type { Metadata } from "next";
import { Checkout } from "@/components/checkout";
import { hasBackend } from "@/lib/api";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Сагс" };

type Search = Promise<{ step?: string }>;

export default async function CartPage({ searchParams }: { searchParams: Search }) {
  const [user, sp] = await Promise.all([getSession(), searchParams]);
  const customer = user ? { name: user.name, phone: user.phone } : null;
  // Нэвтэрсний дараа /cart?step=delivery руу буцаж ирээд хүргэлтийн алхмаас үргэлжилнэ
  return <Checkout customer={customer} loginRequired={hasBackend} resumeDelivery={sp.step === "delivery" && !!customer} />;
}
