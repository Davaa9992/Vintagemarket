// Жишээ өгөгдөл. Backend (NEXT_PUBLIC_API_URL) холбогдоогүй үед ашиглагдана.
import type { Category, Product, ProductSeller, SellerOrder } from "./types";

/** Бодит зурагтай жишээ бараа (public/photos/<slug>.jpg, эх сурвалж: public/photos/CREDITS.md) */
export const PHOTO_SLUGS = new Set(["chest", "camera", "denim", "chair", "radio"]);

export const CATEGORIES: Pick<Category, "slug" | "image">[] = [
  { slug: "clothing", image: "/photos/denim.jpg" },
  { slug: "accessories", image: "/items/bag.svg" },
  { slug: "home", image: "/photos/chair.jpg" },
  { slug: "collectibles", image: "/items/stamps.svg" },
  { slug: "antiques", image: "/items/snuff.svg" },
  { slug: "electronics", image: "/photos/radio.jpg" },
  { slug: "media", image: "/items/record.svg" },
  { slug: "toys", image: "/items/car.svg" },
];

/** Дотоодын үйлдвэрлэлийн жишээ ангиллууд (backend-ийн LOCAL_CATEGORIES-тай ижил) */
export const LOCAL_CATEGORIES: Pick<Category, "slug" | "image" | "name" | "nameEn">[] = [
  { slug: "mn-craft", name: "Гар урлал", nameEn: "Handicrafts", image: "/items/bracelet.svg" },
  { slug: "mn-wool", name: "Ноолуур, ноосон эдлэл", nameEn: "Cashmere & Wool", image: "/items/deel.svg" },
  { slug: "mn-leather", name: "Арьсан эдлэл", nameEn: "Leather Goods", image: "/items/bag.svg" },
  { slug: "mn-fashion", name: "Хувцас, загвар", nameEn: "Clothing & Fashion", image: "/items/denim.svg" },
  { slug: "mn-beauty", name: "Гоо сайхан", nameEn: "Beauty & Care", image: "/items/jug.svg" },
  { slug: "mn-food", name: "Хүнс, амттан", nameEn: "Food & Treats", image: "/items/jug.svg" },
  { slug: "mn-home", name: "Гэр ахуй", nameEn: "Home & Living", image: "/items/chest.svg" },
];

/** Жишээ зарагчид (backend-ийн seedData-тай ижил) */
const SELLERS: Record<string, ProductSeller> = {
  ganbold: { id: "ganbold", name: "Д. Ганболд", city: "Улаанбаатар", district: "Сүхбаатар дүүрэг" },
  oyun: { id: "oyun", name: "Б. Оюун", city: "Даланзадгад" },
  munkh: { id: "munkh", name: "Т. Мөнх", city: "Улаанбаатар", district: "Баянзүрх дүүрэг" },
  saran: { id: "saran", name: "Э. Саран", city: "Хархорин" },
};

type Row = [string, string, Product["category"], Product["era"], Product["decade"], number, Product["grade"], string];

const ROWS: Row[] = [
  ["deel", "Ноосон дээл, торгон бүстэй", "clothing", "1970-аад он", "70", 280000, "A", "ganbold"],
  ["chest", "Будгаар чимсэн модон авдар", "home", "1950-аад он", "old", 1200000, "B", "oyun"],
  ["camera", "Хуучин хальсан аппарат", "electronics", "1970-аад он", "70", 185000, "A", "munkh"],
  ["bracelet", "Мөнгөн бугуйвч, оюу шүрэнтэй", "accessories", "1960-аад он", "60", 260000, "A", "ganbold"],
  ["snuff", "Хаш хөөрөг, шүрэн таглаатай", "antiques", "XIX зууны сүүл", "old", 650000, "B", "oyun"],
  ["record", "Ардын дууны пянз", "media", "1960-аад он", "60", 35000, "C", "munkh"],
  ["denim", "Жинсэн хүрэм", "clothing", "1990-ээд он", "90", 120000, "A", "ganbold"],
  ["chair", "Хилэн түшлэгтэй сандал", "home", "1970-аад он", "70", 380000, "B", "ganbold"],
  ["jug", "Зэс домбо, гуулин бүстэй", "antiques", "XX зууны эх", "old", 420000, "B", "oyun"],
  ["radio", "Модон хайрцагтай радио", "electronics", "1960-аад он", "60", 160000, "C", "munkh"],
  ["bag", "Арьсан гар цүнх", "accessories", "1980-аад он", "80", 145000, "B", "ganbold"],
  ["car", "Тугалган тоглоом машин", "toys", "1970-аад он", "70", 48000, "C", "saran"],
  ["stamps", "Шуудангийн маркийн цомог", "collectibles", "1960–80-аад он", "60", 95000, "B", "saran"],
];

const DETAILS: Record<string, Partial<Product>> = {
  deel: {
    description:
      "Хар ногоон торгон бүстэй, тоосгон улаан ноосон дээл. Энгэр нь алтан шаргал утсаар хөвөөлсөн, гар оёдолтой. Дотор талдаа хөвөн доторлогоотой, намар болон хаврын улиралд өмсөхөд тохиромжтой.",
    gradeNote: "Урагдал, толбо, хорхойн идэлт байхгүй. Бүсний үзүүрт өнгө бага зэрэг гандсан. Зарагч хими цэвэрлэгээнд оруулсан.",
    size: "M · 48",
    material: "Ноос, торго",
    color: "Тоосгон улаан",
    measurements: [
      { label: "Нийт урт", cm: 128 },
      { label: "Мөрний өргөн", cm: 46 },
      { label: "Цээж (хавтгайгаар)", cm: 54 },
      { label: "Ханцуйн урт", cm: 62 },
    ],
  },
  chest: {
    description: "Улаан суурьтай, алтан хээгээр будаж чимсэн модон авдар. Түгжээ нь бүтэн, дотор тал цэвэр.",
    material: "Нарс мод, будаг",
    measurements: [
      { label: "Өргөн", cm: 92 },
      { label: "Гүн", cm: 48 },
      { label: "Өндөр", cm: 56 },
    ],
  },
  camera: {
    description: "Хальсан толин аппарат, Helios-44 линзтэй. Хөшиг, гэрэл хэмжигч ажиллаж байгаа.",
    material: "Метал",
    measurements: [
      { label: "Өргөн", cm: 15 },
      { label: "Өндөр", cm: 10 },
    ],
  },
};

const DEFAULT_DESC = "Зарагч нөхцөл, хэмжээг шалгаж бичсэн. Нэмэлт зураг хэрэгтэй бол зарагчаас асуугаарай.";

export const PRODUCTS: Product[] = ROWS.map((r, i) => {
  const [img, name, category, era, decade, price, grade, seller] = r;
  const d = DETAILS[img] ?? {};
  return {
    id: `p${String(i + 1).padStart(3, "0")}`,
    slug: img,
    name,
    description: d.description ?? DEFAULT_DESC,
    gradeNote: d.gradeNote,
    category,
    era,
    decade,
    grade,
    price,
    images: [PHOTO_SLUGS.has(img) ? `/photos/${img}.jpg` : `/items/${img}.svg`],
    tone: i,
    seller: SELLERS[seller],
    size: d.size,
    material: d.material,
    color: d.color,
    measurements: d.measurements ?? [],
    status: "available",
    kind: "vintage",
    createdAt: new Date(Date.UTC(2026, 10, 18 - i)).toISOString(),
  };
});

/** Монгол бүтээгдэхүүний жишээ бараа (шинэ, элэгдлийн зэрэглэлгүй) */
const LOCAL: Omit<Product, "id" | "tone" | "measurements" | "status" | "createdAt" | "era" | "decade" | "grade">[] = [
  {
    slug: "mn-leather-bag",
    name: "Арьсан мөрөвч цүнх, гар оёдолтой",
    description: "Монгол үхрийн арьсаар гараар оёсон мөрөвч цүнх. Өнгө, урт оосрыг захиалгаар өөрчилж болно.",
    category: "mn-leather",
    categoryName: { mn: "Арьсан эдлэл", en: "Leather Goods" },
    kind: "local",
    leadDays: 7,
    brand: "Saran Leather",
    price: 165000,
    images: ["/items/bag.svg"],
    seller: { id: "saran", name: "Э. Саран", city: "Хархорин" },
    material: "Үхрийн арьс, лааны утас",
    color: "Хүрэн",
  },
  {
    slug: "mn-silver-bracelet",
    name: "Мөнгөн бугуйвч, хээтэй",
    description: "Уламжлалт хээгээр гараар сийлсэн мөнгөн бугуйвч. Бэлэн байгаа, шууд илгээнэ.",
    category: "mn-craft",
    categoryName: { mn: "Гар урлал", en: "Handicrafts" },
    kind: "local",
    leadDays: 0,
    brand: "Говийн мөнгө",
    price: 210000,
    images: ["/items/bracelet.svg"],
    seller: { id: "oyun", name: "Б. Оюун", city: "Даланзадгад" },
    material: "925 мөнгө",
  },
];

PRODUCTS.push(
  ...LOCAL.map((p, i) => ({
    ...p,
    id: `h${String(i + 1).padStart(3, "0")}`,
    tone: i + 1,
    era: "",
    decade: "old" as const,
    grade: "A" as const,
    measurements: [],
    status: "available" as const,
    createdAt: new Date(Date.UTC(2026, 11, 5 - i)).toISOString(),
  })),
);

export const SELLER_ORDERS: SellerOrder[] = [
  { id: "VM-261118-0042", items: "Ноосон дээл, Мөнгөн бугуйвч", buyer: "Б. Батболд", total: 540000, status: "paid" },
  { id: "VM-261117-0039", items: "Арьсан гар цүнх", buyer: "Т. Тэмүүлэн", total: 145000, status: "shipped" },
  { id: "VM-261115-0031", items: "Жинсэн хүрэм", buyer: "Э. Номин", total: 120000, status: "delivered" },
  { id: "VM-261112-0024", items: "Хилэн түшлэгтэй сандал", buyer: "Г. Ану", total: 380000, status: "delivered" },
];
