import type { Metadata } from "next";
import { SellerNav } from "@/components/seller/seller-nav";

export const metadata: Metadata = { title: "Бараа зарах" };

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-vm pt-8">
      <SellerNav />
      {children}
    </div>
  );
}
