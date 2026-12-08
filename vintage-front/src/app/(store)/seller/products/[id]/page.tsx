import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingForm } from "@/components/seller/listing-form";
import { getCategories, getSellerProduct, hasBackend } from "@/lib/api";
import { getDict } from "@/lib/lang";
import { PRODUCTS } from "@/lib/mock-data";
import { getSellerContext } from "@/lib/seller";
import { DEMO_SELLER } from "@/lib/session";

type Params = Promise<{ id: string }>;

export default async function EditListing({ params }: { params: Params }) {
  const { id } = await params;
  const ctx = await getSellerContext(`/seller/products/${id}`);
  const [{ t }, categories] = await Promise.all([getDict(), getCategories("all")]);
  const product =
    ctx.mode === "live" ? await getSellerProduct(ctx.token, id) : PRODUCTS.find((p) => p.id === id && p.seller.id === DEMO_SELLER);
  if (!product) notFound();
  return (
    <>
      <Link href="/seller/products" className="text-[13px] text-olive underline">
        {t.backToListings}
      </Link>
      <h1 className="mt-3 mb-7 text-[clamp(32px,4vw,44px)] leading-none font-bold tracking-tight">{t.editListing}</h1>
      <ListingForm live={hasBackend} categories={categories} initial={product} />
    </>
  );
}
