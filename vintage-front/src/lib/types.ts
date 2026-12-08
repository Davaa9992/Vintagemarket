// Сайтын үндсэн төрлүүд (front-end талын загвар)

/** Нөхцлийн зэрэглэл: A шинэ, B эдэлгээ байхгүй, C эдэлгээтэй, D эдэлгээ ихтэй (дэлгэц дээр 5/4/3/2 од) */
export type Grade = "A" | "B" | "C" | "D";

/** Жишээ (backend-гүй) горимын ангиллууд. Backend-тэй үед ангиллыг админ удирдана */
export const CATEGORY_SLUGS = [
  "clothing",
  "accessories",
  "home",
  "collectibles",
  "antiques",
  "electronics",
  "media",
  "toys",
] as const;
/** Ангиллын slug (админ шинээр нэмж болох тул ямар ч мөр) */
export type CategorySlug = string;

/** Жишээ горимд нуусан ангиллууд (backend-тэй үед өгөгдлийн сангийн visible талбар) */
export const HOME_HIDDEN_CATEGORIES: readonly string[] = ["accessories", "collectibles", "antiques", "toys", "media"];

/** Он үеийн шүүлтүүр */
export const DECADES = ["old", "60", "70", "80", "90"] as const;
export type Decade = (typeof DECADES)[number];

/**
 * Барааны төрөл: vintage = хуучин бараа, local = дотоодын дотоодын үйлдвэрлэл (үргэлж шинэ).
 * Дотоодын үйлдвэрлэл тусдаа "Дотоодын үйлдвэрлэл" хэсэгт, хуучин бараатай холилдохгүй
 */
export type ProductKind = "vintage" | "local";

export type ProductStatus = "available" | "reserved" | "sold" | "draft";

export interface Category {
  id?: string;
  slug: CategorySlug;
  /** Монгол нэр */
  name: string;
  /** Англи нэр (хоосон бол монгол нэр) */
  nameEn?: string;
  image: string;
  visible: boolean;
  position?: number;
  /** Нийтэд харагдах барааны тоо */
  count?: number;
  /** Хоосон бол vintage */
  kind?: ProductKind;
}

/** Зарагч: бүртгэлтэй хувь хүн */
export interface ProductSeller {
  id: string;
  name: string;
  city?: string;
  district?: string;
}

export interface Measurement {
  label: string;
  cm: number;
}

export interface Product {
  id: string;
  /** Давтагдахгүй дугаар (B-000045) */
  number?: number;
  slug: string;
  name: string;
  description: string;
  category: CategorySlug;
  kind: ProductKind;
  /** Дотоодын үйлдвэрлэл: захиалгаар хийх хугацаа (хоног). Хоосон эсвэл 0 = бэлэн байгаа */
  leadDays?: number;
  /** Backend-ээс ирсэн ангиллын нэр (шинэ ангилалд) */
  categoryName?: { mn: string; en?: string };
  era: string;
  decade: Decade;
  grade: Grade;
  gradeNote?: string;
  price: number;
  /** Зураг: /items/*.svg бол чимэглэл, бусад нь бодит зураг */
  images: string[];
  /** Дэвсгэрийн өнгөний дугаар (0–3) */
  tone: number;
  seller: ProductSeller;
  size?: string;
  /** Брэнд: Монгол бүтээгдэхүүн дэлгүүргүй, брэндээр ангилагдана */
  brand?: string;
  material?: string;
  color?: string;
  measurements: Measurement[];
  status: ProductStatus;
  createdAt: string;
}

/** Худалдан авагчид харагдах захиалга */
export interface OrderView {
  code: string;
  createdAt: string;
  status: SellerOrderStatus;
  total: number;
  delivery: DeliveryMethod;
  items: { name: string; price: number; quantity: number; image?: string }[];
  sellers: { name: string; status: SellerOrderStatus }[];
}

export interface SellerSummary {
  monthSales: number;
  monthCommission: number;
  monthPayout: number;
  monthOrders: number;
  toShip: number;
  activeListings: number;
  drafts: number;
}

export interface SessionUser {
  id: string;
  /** Давтагдахгүй дугаар (U-000123) */
  number?: number;
  name: string;
  phone: string;
  /** Шинэ бүртгэлд заавал, хуучин хэрэглэгчид байхгүй байж болно */
  email?: string;
  role: "customer" | "seller" | "admin";
  /** Бараа нэмэхэд урьдчилан бөглөх байршил */
  city?: string;
  district?: string;
}

export type PaymentMethod = "qpay" | "cash";
export type DeliveryMethod = "ship" | "pickup";

export interface OrderInput {
  customer: { name: string; phone: string; address: string; note?: string };
  items: { product_id: string; quantity: number }[];
  payment_method: PaymentMethod;
  delivery: DeliveryMethod;
}

export interface OrderResult {
  code: string;
  demo: boolean;
}

export type SellerOrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export interface SellerOrder {
  /** Backend-ийн захиалгын _id (төлөв солиход). Жишээ өгөгдөлд байхгүй */
  ref?: string;
  id: string;
  items: string;
  buyer: string;
  total: number;
  status: SellerOrderStatus;
}

export interface ProductQuery {
  categories?: CategorySlug[];
  grades?: Grade[];
  decades?: Decade[];
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sort?: "new" | "low" | "high";
  /** Зарагчийн id */
  seller?: string;
  /** Брэндээр шүүх (яг тэнцүү, том жижиг үсэг ялгахгүй) */
  brand?: string;
  /** Хоосон бол хуучин бараа (Монгол бүтээгдэхүүн тусдаа хэсэгт) */
  kind?: ProductKind;
}
