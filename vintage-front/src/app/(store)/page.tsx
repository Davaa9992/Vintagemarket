import Link from "next/link";
import { NewInTabs } from "@/components/new-in-tabs";
import { SearchIcon } from "@/components/icons";
import { LocalShowcase } from "@/components/local-showcase";
import { ProductArt } from "@/components/product-art";
import { getCategories, getProducts } from "@/lib/api";
import { categoryLabel } from "@/lib/i18n";
import { getDict } from "@/lib/lang";

export default async function HomePage() {
  const { lang, t } = await getDict();
  // Монгол бүтээгдэхүүн: хуучин бараатай холилдохгүй, тусдаа дэд хэсэгт
  const [products, categories, localProducts, localCategories] = await Promise.all([
    getProducts(),
    getCategories(),
    getProducts({ kind: "local" }),
    getCategories("local"),
  ]);
  // Hero зураг тавилгын ангилал руу (нуусан бол бүх бараа руу)
  const heroCat = categories.find((c) => c.slug === "home");

  return (
    <>
      {/* Hero: ирмэгээс ирмэг хүртэл том бодит зураг; толгой дээр нь давхарлана, гарчиг зүүн доод буланд */}
      <section className="relative flex flex-col overflow-hidden bg-panel text-ink md:min-h-[max(520px,80vh)] md:flex-row md:items-end">
        <Link
          href={heroCat ? `/products?category=${heroCat.slug}` : "/products"}
          aria-label={heroCat ? categoryLabel(heroCat, lang) : t.allProducts}
          className="relative mt-[200px] block h-[min(44vh,340px)] sm:mt-[170px] md:absolute md:inset-0 md:mt-0 md:h-auto"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/photos/hero.jpg" alt="" className="h-full w-full object-cover" />
        </Link>
        {/* Толгойн бичиг зураг дээр уншигдахуйц байх цайвар бүдэгрэл (desktop) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 hidden h-[190px] bg-gradient-to-b from-panel via-panel/85 to-transparent md:block" />
        <div className="container-vm relative z-10 pt-4 pb-14 sm:pb-20 md:pt-0">
          {/* Уншигдахуйц болгох хагас тунгалаг цагаан дэвсгэр */}
          <div className="flex max-w-[600px] flex-col items-start gap-5 rounded-3xl bg-cream/85 p-5 backdrop-blur-sm sm:p-7 md:max-w-[min(520px,44vw)]">
            <h1 className="text-[clamp(34px,4.6vw,60px)] leading-[1.05] font-bold tracking-tight">{t.heroTitle}</h1>
            <div className="flex flex-wrap gap-3">
              <Link href="/products" className="btn-primary">
                {t.shopNow}
              </Link>
              <Link href="/seller/products/new" className="btn-outline">
                {t.becomeSeller}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Цагаан бөөрөнхий самбар hero-ийн доод ирмэгийг бага зэрэг давхарлана */}
      <div className="relative z-10 -mt-8 rounded-t-[32px] bg-cream pt-8">
        {/* Хайлт: /products?q=... руу энгийн GET маягт */}
        <div className="container-vm flex justify-center">
          <form action="/products" method="get" role="search" className="flex w-full max-w-[640px] gap-2">
            <label htmlFor="home-search" className="sr-only">
              {t.search}
            </label>
            <input id="home-search" name="q" type="search" placeholder={t.homeSearchPlaceholder} className="field min-h-12 min-w-0 flex-1 text-left" />
            <button type="submit" className="btn-primary shrink-0 px-4 sm:px-5">
              <SearchIcon size={18} />
              <span>{t.search}</span>
            </button>
          </form>
        </div>

        {/* Categories */}
        <section className="container-vm pt-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="section-title">{t.categories}</h2>
            <Link href="/products" className="link-caps">
              {t.seeAll}
            </Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] sm:gap-5">
            {categories.map((c, i) => (
              <Link key={c.slug} href={`/products?category=${c.slug}`} className="group flex flex-col gap-2.5 rounded-3xl border border-line bg-cream p-3">
                <ProductArt src={c.image} tone={i + 1} ratio="aspect-square" />
                <span className="px-1 text-sm font-medium group-hover:underline">{categoryLabel(c, lang)}</span>
              </Link>
            ))}
          </div>
        </section>

        <LocalShowcase products={localProducts} categories={localCategories} lang={lang} t={t} />

        {/* New in */}
        <section className="container-vm pt-16">
          <NewInTabs products={products} categories={categories} />
        </section>
      </div>
    </>
  );
}
