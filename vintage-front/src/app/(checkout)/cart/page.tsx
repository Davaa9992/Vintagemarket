import type { Metadata } from "next";
import { Checkout } from "@/components/checkout";
import { getSellers, hasBackend } from "@/lib/api";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Сагс" };

type Search = Promise<{ step?: string }>;

export default async function CartPage({ searchParams }: { searchParams: Search }) {
  const [sellers, user, sp] = await Promise.all([getSellers(), getSession(), searchParams]);
  const customer = user ? { name: user.name, phone: user.phone } : null;
  // Нэвтэрсний дараа /cart?step=delivery руу буцаж ирээд хүргэлтийн алхмаас үргэлжилнэ
  return <Checkout sellers={sellers} customer={customer} loginRequired={hasBackend} resumeDelivery={sp.step === "delivery" && !!customer} />;
}
