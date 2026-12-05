import { ListingForm } from "@/components/seller/listing-form";
import { getCategories, hasBackend } from "@/lib/api";
import { getDict } from "@/lib/lang";
import { getSellerContext } from "@/lib/seller";

export default async function NewListing() {
  const ctx = await getSellerContext("/seller/products/new");
  const [{ t }, categories] = await Promise.all([getDict(), getCategories()]);
  return (
    <>
      <h1 className="mb-2 text-[clamp(32px,4vw,44px)] leading-none font-bold tracking-tight">{t.newListing}</h1>
      <p className="mb-6 text-sm text-muted">{t.newListingHint}</p>
      <ListingForm live={hasBackend} categories={categories} location={ctx.mode === "live" ? { city: ctx.user.city, district: ctx.user.district } : undefined} />
    </>
  );
}
