import Link from "next/link";
import { NewInTabs } from "@/components/new-in-tabs";
import { ProductArt } from "@/components/product-art";
import { getCategories, getProducts, getSellers } from "@/lib/api";
import { CATEGORY_NAMES } from "@/lib/i18n";
import { getDict } from "@/lib/lang";
import { HOME_HIDDEN_CATEGORIES } from "@/lib/types";

export default async function HomePage() {
  const { lang, t } = await getDict();
  const [products, categories, sellers] = await Promise.all([getProducts(), getCategories(), getSellers()]);

  return (
    <>
      {/* Hero: цайвар самбар, голлуулсан гарчиг; толгой дээр нь давхарлана */}
      <section className="relative overflow-hidden bg-panel pt-[230px] pb-14 text-ink sm:pt-[190px] sm:pb-20">
        <div className="container-vm flex flex-col items-center gap-6 text-center">
          <h1 className="max-w-[820px] text-[clamp(38px,6vw,64px)] leading-[1.05] font-bold tracking-tight">{t.heroTitle}</h1>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/products" className="btn-primary">
              {t.shopNow}
            </Link>
            <Link href="/seller" className="btn-outline">
              {t.becomeSeller}
            </Link>
          </div>
          <Link href="/products?category=home" aria-label={CATEGORY_NAMES[lang].home} className="mt-4 block w-full max-w-[560px] rounded-3xl border border-line bg-cream p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/items/chest.svg" alt="" className="mx-auto w-[min(360px,80%)]" />
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section className="container-vm pt-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">{t.categories}</h2>
          <Link href="/products" className="link-caps">
            {t.seeAll}
          </Link>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] sm:gap-5">
          {categories.filter((c) => !HOME_HIDDEN_CATEGORIES.includes(c.slug)).map((c, i) => (
            <Link key={c.slug} href={`/products?category=${c.slug}`} className="group flex flex-col gap-2.5 rounded-3xl border border-line bg-cream p-3">
              <ProductArt src={c.image} tone={i + 1} ratio="aspect-square" />
              <span className="px-1 text-sm font-medium group-hover:underline">{CATEGORY_NAMES[lang][c.slug]}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* New in */}
      <section className="container-vm pt-16">
        <NewInTabs products={products} sellers={sellers} />
      </section>

      {/* How it works */}
      <section className="container-vm pt-16">
        <h2 className="section-title mb-6">{t.howTitle}</h2>
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-8">
          {[
            [t.how1t, t.how1],
            [t.how2t, t.how2],
            [t.how3t, t.how3],
          ].map(([title, text], i) => (
            <li key={title} className="flex flex-col gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-accent text-base font-bold text-on-ink">{i + 1}</span>
              <strong className="text-xl font-bold">{title}</strong>
              <span className="text-[15px] leading-relaxed text-muted">{text}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
