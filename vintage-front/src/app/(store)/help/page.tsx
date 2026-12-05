import type { Metadata } from "next";
import { getDict } from "@/lib/lang";
import { StarRating } from "@/components/star-rating";
import { GRADE_NAMES } from "@/lib/i18n";

export const metadata: Metadata = { title: "Тусламж" };

export default async function HelpPage() {
  const { lang, t } = await getDict();
  const mn = lang === "mn";
  const sections: [string, string, string][] = [
    ["delivery", t.delivery, mn ? "Зарагч бүр захиалгыг 2 ажлын өдөрт илгээнэ. Улаанбаатар дотор хаягаар хүргүүлэх эсвэл зарагчаас очиж авах боломжтой. Орон нутаг руу унаагаар илгээнэ." : "Each seller ships within 2 working days. In Ulaanbaatar choose delivery or pick-up; provinces are sent by intercity transport."],
    ["payment", t.payment, mn ? "QPay-ээр шууд, эсвэл бараагаа хүлээн авахдаа бэлнээр төлнө. QPay төлбөрийг бараа хүргэгдэх хүртэл Vintage Mongolia хадгална." : "Pay instantly with QPay or in cash on delivery. QPay payments are held by Vintage Mongolia until delivery."],
    ["fees", t.feesAndPayouts, mn ? "Бараа байршуулж зарах нь үнэгүй. Бараа зарагдсан үед 10% шимтгэл суутгаж, үлдэгдлийг хүргэлт баталгаажсаны дараа шилжүүлнэ." : "Listing and selling items is free. A 10% commission is taken when an item sells; the rest is paid out after delivery."],
    ["sell", t.howToSell, mn ? "Бүртгүүлж нэвтрээд «Бараа зарах» дээр дарна. Өдрийн гэрэлд авсан бодит зураг, барааны төрөл, нөхцөл, үнээ оруулаад нийтэлнэ." : "Sign up, log in and choose “Sell an item”. Add real photos taken in daylight, the item type, condition and price, then publish."],
    ["contact", t.contact, mn ? "Асуулт байвал сайтын доод хэсгийн холбоосоор бидэнтэй холбогдоно уу." : "Questions? Reach us through the links at the bottom of the site."],
  ];
  return (
    <div className="container-vm max-w-[860px] pt-10">
      <h1 className="mb-10 text-[clamp(40px,5vw,56px)] leading-none font-bold tracking-tight">{t.footerHelp}</h1>
      <section id="grades" className="mb-5 flex scroll-mt-6 flex-col gap-3 rounded-3xl border border-line bg-cream p-6">
        <h2 className="text-2xl font-bold tracking-tight">{t.condition}</h2>
        {(["A", "B", "C", "D"] as const).map((g) => (
          <p key={g} className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[15px]">
            <StarRating grade={g} label={t.condition} word={GRADE_NAMES[lang][g].long} size={18} className="w-[110px]" />
            <span>
              <strong>{GRADE_NAMES[lang][g].long}</strong> · {GRADE_NAMES[lang][g].desc}
            </span>
          </p>
        ))}
      </section>
      {sections.map(([id, title, text]) => (
        <section key={id} id={id} className="mb-5 flex scroll-mt-6 flex-col gap-3 rounded-3xl border border-line bg-cream p-6">
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
          <p className="text-[15px] leading-[1.7] text-ink-2">{text}</p>
        </section>
      ))}
    </div>
  );
}
