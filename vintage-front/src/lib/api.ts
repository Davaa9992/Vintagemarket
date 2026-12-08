// Backend-тэй харилцах давхарга.
// NEXT_PUBLIC_API_URL (жишээ нь http://localhost:5000/v1) тохируулаагүй бол жишээ өгөгдөл ашиглана.
// API_SERVER_URL: server талаас дуудах дотоод хаяг (Docker-т http://back:5000/v1). Хоосон бол NEXT_PUBLIC_API_URL.
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { CATEGORY_NAMES } from "./i18n";
import { CATEGORIES, LOCAL_CATEGORIES, PRODUCTS } from "./mock-data";
import type {
  Category,
  CategorySlug,
  Decade,
  Grade,
  OrderResult,
  OrderView,
  Product,
  ProductKind,
  ProductQuery,
  SellerOrder,
  SellerOrderStatus,
  SellerSummary,
} from "./types";
import { DECADES, HOME_HIDDEN_CATEGORIES } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
export const hasBackend = API_URL.length > 0;
const SERVER_URL = (process.env.API_SERVER_URL || "").replace(/\/$/, "") || API_URL;

/** Server дээр дотоод хаяг, browser дээр нийтийн хаяг */
export const apiBase = () => (typeof window === "undefined" ? SERVER_URL : API_URL);

export interface ApiEnvelope<T> {
  data: T;
  status: "success" | "error";
  message?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
  }
}

/** Backend дуудах. token өгвөл Bearer-ээр илгээнэ */
export async function apiFetch<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const res = await fetch(`${apiBase()}${path}`, {
    cache: "no-store",
    ...rest,
    headers: {
      ...(rest.body && !(rest.body instanceof Blob) && !(rest.body instanceof ArrayBuffer) ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
  const body = (await res.json().catch(() => ({}))) as Partial<ApiEnvelope<T>>;
  if (!res.ok || body.status !== "success") throw new ApiError(body.message || `API ${res.status}`, res.status);
  return body.data as T;
}

const apiGet = <T>(path: string) => apiFetch<T>(path);

// ---- Backend → front-end загвар руу хөрвүүлэх ----

export interface BackendProduct {
  _id: string;
  number?: number;
  name: string;
  slug: string;
  description?: string;
  category_id?: { slug?: string; name?: string; name_en?: string } | string;
  seller_id?: string;
  seller_name?: string;
  kind?: string;
  lead_days?: number;
  brand?: string;
  city?: string;
  district?: string;
  price: number;
  size?: string;
  era?: string;
  decade?: string;
  grade?: string;
  grade_note?: string;
  material?: string;
  color?: string;
  measurements?: { label: string; cm: number }[];
  images?: string[];
  status?: "available" | "reserved" | "sold";
  published?: number;
  createdAt?: string;
}

/** /items/*.svg (чимэглэл) болон /photos/*.jpg (жишээ зураг) нь front-end-ийн файл тул хэвээр, бусад нь backend-ийн зураг */
function imageUrl(src: string): string {
  if (/^https?:\/\//.test(src) || src.startsWith("/items/") || src.startsWith("/photos/")) return src;
  const origin = API_URL.replace(/\/v\d+$/, "");
  return `${origin}${src.startsWith("/") ? "" : "/"}${src}`;
}

const GRADES: readonly string[] = ["A", "B", "C", "D"];

export function mapProduct(p: BackendProduct, i = 0): Product {
  const cat = typeof p.category_id === "object" ? p.category_id : undefined;
  const category: CategorySlug = cat?.slug || "clothing";
  return {
    id: p._id,
    number: p.number,
    slug: p.slug,
    name: p.name,
    description: p.description ?? "",
    gradeNote: p.grade_note || undefined,
    category,
    kind: p.kind === "local" ? "local" : "vintage",
    leadDays: typeof p.lead_days === "number" ? p.lead_days : undefined,
    categoryName: cat?.name ? { mn: cat.name, en: cat.name_en || undefined } : undefined,
    era: p.era ?? "",
    decade: (DECADES as readonly string[]).includes(p.decade ?? "") ? (p.decade as Decade) : "old",
    grade: GRADES.includes(p.grade ?? "") ? (p.grade as Grade) : "B",
    price: p.price,
    images: p.images?.length ? p.images.map(imageUrl) : ["/items/deel.svg"],
    tone: i % 4,
    seller: { id: p.seller_id ?? "", name: p.seller_name ?? "", city: p.city || undefined, district: p.district || undefined },
    size: p.size || undefined,
    brand: p.brand?.trim() || undefined,
    material: p.material || undefined,
    color: p.color || undefined,
    measurements: p.measurements ?? [],
    status: p.published === 0 ? "draft" : (p.status ?? "available"),
    createdAt: p.createdAt ?? new Date().toISOString(),
  };
}

// ---- Шүүлт ----

/** Жишээ горимд нуусан ангиллын бараа гарахгүй (backend-тэй үед backend өөрөө шүүнэ) */
export function isPublicCategory(p: Product): boolean {
  return !HOME_HIDDEN_CATEGORIES.includes(p.category);
}

export function filterProducts(list: Product[], q: ProductQuery): Product[] {
  const needle = q.q?.trim().toLowerCase();
  let out = list.filter(
    (p) =>
      p.status !== "draft" &&
      isPublicCategory(p) &&
      p.kind === (q.kind ?? "vintage") &&
      (!q.categories?.length || q.categories.includes(p.category)) &&
      (!q.grades?.length || q.grades.includes(p.grade)) &&
      (!q.decades?.length || q.decades.includes(p.decade)) &&
      (q.minPrice === undefined || p.price >= q.minPrice) &&
      (q.maxPrice === undefined || p.price <= q.maxPrice) &&
      (!q.seller || p.seller.id === q.seller) &&
      (!q.brand || p.brand?.toLowerCase() === q.brand.toLowerCase()) &&
      (!needle || `${p.name} ${p.era} ${p.description}`.toLowerCase().includes(needle)),
  );
  if (q.sort === "low") out = [...out].sort((a, b) => a.price - b.price);
  else if (q.sort === "high") out = [...out].sort((a, b) => b.price - a.price);
  else out = [...out].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return out;
}

function toSearch(q: ProductQuery): string {
  const s = new URLSearchParams({ limit: "100" });
  if (q.categories?.length) s.set("category", q.categories.join(","));
  if (q.grades?.length) s.set("grade", q.grades.join(","));
  if (q.decades?.length) s.set("era", q.decades.join(","));
  if (q.seller) s.set("seller", q.seller);
  if (q.kind) s.set("kind", q.kind);
  if (q.brand) s.set("brand", q.brand);
  if (q.q?.trim()) s.set("search", q.q.trim());
  if (q.minPrice !== undefined) s.set("min_price", String(q.minPrice));
  if (q.maxPrice !== undefined) s.set("max_price", String(q.maxPrice));
  s.set("sort", q.sort === "low" ? "price_asc" : q.sort === "high" ? "price_desc" : "newest");
  return s.toString();
}

// ---- Нийтийн функцууд ----

export async function getProducts(q: ProductQuery = {}): Promise<Product[]> {
  if (!hasBackend) return filterProducts(PRODUCTS, q);
  try {
    const items = await apiGet<BackendProduct[]>(`/product?${toSearch(q)}`);
    return items.map(mapProduct);
  } catch (e) {
    // Next.js-ийн dynamic/redirect дохиог залгихгүй
    unstable_rethrow(e);
    console.error("[api] products:", e);
    return [];
  }
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  if (!hasBackend) return PRODUCTS.find((p) => p.slug === slug && isPublicCategory(p));
  try {
    // Нуусан ангиллын бараанд backend 404 буцаана
    return mapProduct(await apiGet<BackendProduct>(`/product/${encodeURIComponent(slug)}`));
  } catch (e) {
    // Next.js-ийн dynamic/redirect дохиог залгихгүй
    unstable_rethrow(e);
    if (!(e instanceof ApiError && e.statusCode === 404)) console.error("[api] product:", e);
    return undefined;
  }
}

export interface BackendCategory {
  _id: string;
  name: string;
  name_en?: string;
  slug: string;
  image?: string;
  position?: number;
  visible?: boolean;
  product_count?: number;
  total_count?: number;
  kind?: string;
}

/** Зураггүй ангилалд сайтын жишээ зураг */
const categoryImage = (slug: string, image?: string) =>
  image ? imageUrl(image) : (CATEGORIES.find((c) => c.slug === slug)?.image ?? "/items/bag.svg");

export function mapCategory(c: BackendCategory): Category {
  return {
    id: c._id,
    slug: c.slug,
    name: c.name,
    nameEn: c.name_en || undefined,
    image: categoryImage(c.slug, c.image),
    visible: c.visible !== false,
    position: c.position,
    count: c.product_count,
    kind: c.kind === "local" ? "local" : "vintage",
  };
}

/** Жишээ горимын ангиллууд */
function mockCategories(kind: ProductKind | "all"): Category[] {
  const count = (slug: string) => PRODUCTS.filter((p) => p.category === slug && p.status === "available").length;
  const vintage: Category[] = CATEGORIES.filter((c) => !HOME_HIDDEN_CATEGORIES.includes(c.slug)).map((c, i) => ({
    ...c,
    name: CATEGORY_NAMES.mn[c.slug],
    nameEn: CATEGORY_NAMES.en[c.slug],
    visible: true,
    position: i + 1,
    count: count(c.slug),
    kind: "vintage",
  }));
  const local: Category[] = LOCAL_CATEGORIES.map((c, i) => ({ ...c, visible: true, position: 100 + i, count: count(c.slug), kind: "local" }));
  return kind === "vintage" ? vintage : kind === "local" ? local : [...vintage, ...local];
}

/**
 * Нийтэд харагдах ангиллууд (админы тохируулсан дарааллаар). Нэг хүсэлтэд нэг удаа татна.
 * kind: vintage (анхдагч) = хуучин бараа, local = дотоодын үйлдвэрлэл, all = хоёулаа (бараа нэмэх форм)
 */
export const getCategories = cache(async (kind: ProductKind | "all" = "vintage"): Promise<Category[]> => {
  if (!hasBackend) return mockCategories(kind);
  try {
    return (await apiGet<BackendCategory[]>(`/category?kind=${kind}`)).map(mapCategory);
  } catch (e) {
    unstable_rethrow(e);
    console.error("[api] categories:", e);
    return [];
  }
});

export interface BrandCount {
  brand: string;
  count: number;
}

/** Монгол бүтээгдэхүүний брэндүүд (дэлгүүргүй: брэндээр ангилна), барааны тоотой */
export async function getBrands(kind: ProductKind = "local"): Promise<BrandCount[]> {
  if (!hasBackend) {
    const m = new Map<string, BrandCount>();
    for (const p of PRODUCTS)
      if (p.kind === kind && p.brand && p.status === "available") {
        const k = p.brand.toLowerCase();
        m.set(k, { brand: m.get(k)?.brand ?? p.brand, count: (m.get(k)?.count ?? 0) + 1 });
      }
    return [...m.values()].sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
  }
  try {
    return await apiGet<BrandCount[]>(`/product/brands?kind=${kind}`);
  } catch (e) {
    unstable_rethrow(e);
    console.error("[api] brands:", e);
    return [];
  }
}

// ---- Миний бараа, борлуулалт (token шаардлагатай, server талаас) ----

interface BackendSellerOrder {
  _id: string;
  code: string;
  customer?: { name?: string };
  items: { name: string }[];
  subtotal: number;
  status: SellerOrderStatus;
}

export async function getSellerOrders(token: string, limit = 50): Promise<SellerOrder[]> {
  const items = await apiFetch<BackendSellerOrder[]>(`/seller/order?limit=${limit}`, { token });
  return items.map((o) => ({
    ref: o._id,
    id: o.code,
    items: o.items.map((i) => i.name).join(", "),
    buyer: o.customer?.name ?? "",
    total: o.subtotal,
    status: o.status,
  }));
}

export async function getSellerProducts(token: string): Promise<Product[]> {
  return (await apiFetch<BackendProduct[]>("/seller/product?limit=100", { token })).map(mapProduct);
}

export async function getSellerProduct(token: string, id: string): Promise<Product | undefined> {
  try {
    return mapProduct(await apiFetch<BackendProduct>(`/seller/product/${encodeURIComponent(id)}`, { token }));
  } catch (e) {
    // Next.js-ийн dynamic/redirect дохиог залгихгүй
    unstable_rethrow(e);
    if (e instanceof ApiError && (e.statusCode === 404 || e.statusCode === 400)) return undefined;
    throw e;
  }
}

export async function getSellerSummary(token: string): Promise<SellerSummary> {
  const s = await apiFetch<Record<string, number>>("/seller/summary", { token });
  return {
    monthSales: s.month_sales,
    monthCommission: s.month_commission,
    monthPayout: s.month_payout,
    monthOrders: s.month_orders,
    toShip: s.to_ship,
    activeListings: s.active_listings,
    drafts: s.drafts,
  };
}

// ---- Худалдан авагчийн захиалга ----

interface BackendOrder {
  code: string;
  createdAt: string;
  status: SellerOrderStatus;
  total: number;
  delivery?: "ship" | "pickup";
  items: { name: string; price: number; quantity: number; image?: string }[];
  sellers?: { seller_name: string; status: SellerOrderStatus }[];
}

/** Ерөнхий захиалгын "completed" нь худалдан авагчид "хүргэгдсэн" */
const buyerStatus = (s: string): SellerOrderStatus => (s === "completed" ? "delivered" : (s as SellerOrderStatus));

const mapOrder = (o: BackendOrder): OrderView => ({
  code: o.code,
  createdAt: o.createdAt,
  status: buyerStatus(o.status),
  total: o.total,
  delivery: o.delivery ?? "ship",
  items: o.items.map((i) => ({ ...i, image: i.image ? imageUrl(i.image) : undefined })),
  sellers: (o.sellers ?? []).map((s) => ({ name: s.seller_name, status: buyerStatus(s.status) })),
});

/** Захиалгын дугаар + утсаар (нэвтрээгүй ч болно) */
export async function trackOrder(code: string, phone: string): Promise<OrderView | undefined> {
  if (!hasBackend) return undefined;
  try {
    const q = new URLSearchParams({ code, phone });
    return mapOrder(await apiGet<BackendOrder>(`/order/track?${q}`));
  } catch (e) {
    // Next.js-ийн dynamic/redirect дохиог залгихгүй
    unstable_rethrow(e);
    if (e instanceof ApiError && (e.statusCode === 404 || e.statusCode === 400)) return undefined;
    throw e;
  }
}

export async function getMyOrders(token: string): Promise<OrderView[]> {
  return (await apiFetch<BackendOrder[]>("/order/my?limit=50", { token })).map(mapOrder);
}

/** Backend байхгүй үеийн жишээ захиалга (browser-оос). Backend-тэй үед lib/actions.ts placeOrderAction */
export function demoOrder(): OrderResult {
  const d = new Date();
  const code = `VM-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(
    2,
    "0",
  )}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  return { code, demo: true };
}

// ---- Админ (token шаардлагатай, server талаас) ----

export type AdminOrderStatus = "pending" | "paid" | "shipped" | "completed" | "cancelled";
export const ADMIN_ORDER_STATUSES: AdminOrderStatus[] = ["pending", "paid", "shipped", "completed", "cancelled"];

export interface AdminOrder {
  id: string;
  code: string;
  createdAt: string;
  status: AdminOrderStatus;
  total: number;
  customer: { name: string; phone: string; address: string };
  payment: string;
  delivery: string;
  sellers: { name: string; status: SellerOrderStatus }[];
  items: string;
}

export interface AdminSummary {
  byStatus: Partial<Record<AdminOrderStatus, number>>;
  revenue: number;
  commission: number;
}

export interface AdminProduct {
  id: string;
  number?: number;
  slug: string;
  name: string;
  image: string;
  tone: number;
  price: number;
  category: CategorySlug;
  categoryName?: Product["categoryName"];
  seller: string;
  city: string;
  status: Product["status"];
}

export interface AdminUser {
  id: string;
  number?: number;
  name: string;
  phone: string;
  email?: string;
  role: string;
  blocked: boolean;
  createdAt: string;
  city?: string;
  lastLogin?: string;
}

export async function getAdminSummary(token: string): Promise<AdminSummary> {
  const s = await apiFetch<{ by_status: AdminSummary["byStatus"]; revenue: number; commission: number }>("/admin/order/summary", { token });
  return { byStatus: s.by_status ?? {}, revenue: s.revenue ?? 0, commission: s.commission ?? 0 };
}

export async function getAdminOrders(token: string, q: { status?: string; search?: string } = {}): Promise<AdminOrder[]> {
  const s = new URLSearchParams({ limit: "100" });
  if (q.status) s.set("status", q.status);
  if (q.search) s.set("search", q.search);
  const items = await apiFetch<
    (BackendOrder & {
      _id: string;
      customer: AdminOrder["customer"];
      payment_method: string;
      status: AdminOrderStatus;
    })[]
  >(`/admin/order?${s}`, { token });
  return items.map((o) => ({
    id: o._id,
    code: o.code,
    createdAt: o.createdAt,
    status: o.status,
    total: o.total,
    customer: o.customer,
    payment: o.payment_method,
    delivery: o.delivery ?? "ship",
    sellers: (o.sellers ?? []).map((x) => ({ name: x.seller_name, status: x.status })),
    items: o.items.map((i) => i.name).join(", "),
  }));
}

/** Бүх бараа: ноорог, зарагдсан, нуусан ангиллынх ч орно */
export async function getAdminProducts(token: string, search?: string): Promise<AdminProduct[]> {
  const s = new URLSearchParams({ limit: "100" });
  if (search) s.set("search", search);
  const items = await apiFetch<BackendProduct[]>(`/admin/product?${s}`, { token });
  return items.map((x, i) => {
    const p = mapProduct(x, i);
    return {
      id: p.id,
      number: p.number,
      slug: p.slug,
      name: p.name,
      image: p.images[0],
      tone: p.tone,
      price: p.price,
      category: p.category,
      categoryName: p.categoryName,
      seller: p.seller.name,
      city: [p.seller.city, p.seller.district].filter(Boolean).join(", "),
      status: p.status,
    };
  });
}

export async function getAdminUsers(token: string, search?: string): Promise<AdminUser[]> {
  const s = new URLSearchParams({ limit: "100" });
  if (search) s.set("search", search);
  const items = await apiFetch<BackendUser[]>(
    `/admin/user?${s}`,
    { token },
  );
  return items.map(mapUser);
}

interface BackendUser {
  _id: string;
  number?: number;
  full_name: string;
  phone: string;
  email?: string;
  role: string;
  blocked?: number;
  city?: string;
  district?: string;
  createdAt: string;
  last_login_at?: string;
}

const mapUser = (u: BackendUser): AdminUser => ({
  id: u._id,
  number: u.number,
  name: u.full_name,
  phone: u.phone,
  email: u.email || undefined,
  role: u.role,
  blocked: u.blocked === 1,
  createdAt: u.createdAt,
  city: [u.city, u.district].filter(Boolean).join(", ") || undefined,
  lastLogin: u.last_login_at,
});

export interface AdminUserDetail {
  user: AdminUser;
  products: { id: string; number?: number; name: string; slug: string; price: number; status: Product["status"]; image: string; createdAt: string }[];
  sales: { id: string; code: string; createdAt: string; buyer: { name: string; phone: string }; items: string; status: SellerOrderStatus; subtotal: number; commission: number; payout: number }[];
  purchases: { id: string; code: string; createdAt: string; status: AdminOrderStatus; total: number; sellers: string; items: string }[];
  totals: { listings: number; sold: number; salesCount: number; salesAmount: number; commission: number; payout: number; purchasesCount: number; purchasesAmount: number };
}

/** Нэг хэрэглэгчийн профайл, бараа, борлуулалт, худалдан авалт. Олдохгүй бол undefined */
export async function getAdminUser(token: string, id: string): Promise<AdminUserDetail | undefined> {
  type Raw = {
    user: BackendUser;
    products: (BackendProduct & { createdAt: string })[];
    sales: { _id: string; code: string; createdAt: string; buyer: { name: string; phone: string }; items: string[]; status: SellerOrderStatus; subtotal: number; commission: number; payout: number }[];
    purchases: { _id: string; code: string; createdAt: string; status: AdminOrderStatus; total: number; sellers: string[]; items: string[] }[];
    totals: Record<string, number>;
  };
  let d: Raw;
  try {
    d = await apiFetch<Raw>(`/admin/user/${encodeURIComponent(id)}`, { token });
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ApiError && (e.statusCode === 404 || e.statusCode === 400)) return undefined;
    throw e;
  }
  const n = (k: string) => d.totals[k] ?? 0;
  return {
    user: mapUser(d.user),
    products: d.products.map((x, i) => {
      const p = mapProduct(x, i);
      return { id: p.id, number: p.number, name: p.name, slug: p.slug, price: p.price, status: p.status, image: p.images[0], createdAt: p.createdAt };
    }),
    sales: d.sales.map((s) => ({ ...s, id: s._id, items: s.items.join(", ") })),
    purchases: d.purchases.map((o) => ({ ...o, id: o._id, sellers: o.sellers.join(", "), items: o.items.join(", ") })),
    totals: {
      listings: n("listings"),
      sold: n("sold"),
      salesCount: n("sales_count"),
      salesAmount: n("sales_amount"),
      commission: n("commission"),
      payout: n("payout"),
      purchasesCount: n("purchases_count"),
      purchasesAmount: n("purchases_amount"),
    },
  };
}

/** Админы ангилал: нуусан нь орно, хадгалсан зургийн эх хаяг, бүх барааны тоо (ноорог, зарагдсан орно) */
export interface AdminCategory extends Category {
  id: string;
  rawImage: string;
  total: number;
}

export async function getAdminCategories(token: string): Promise<AdminCategory[]> {
  const items = await apiFetch<BackendCategory[]>("/admin/category", { token });
  return items.map((c) => ({ ...mapCategory(c), id: c._id, rawImage: c.image ?? "", total: c.total_count ?? 0 }));
}
