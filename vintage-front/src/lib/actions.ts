"use server";
// Server actions: token-г httpOnly cookie-д хадгалж, backend-ийг server талаас дуудна.
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError, apiFetch, hasBackend } from "./api";
import { getToken, TOKEN_COOKIE } from "./session";
import type { OrderInput } from "./types";

export interface FormState {
  error?: string;
  ok?: boolean;
}

const MONTH = 30 * 24 * 60 * 60;

/** Зөвхөн сайтын дотоод зам руу буцаана (open redirect-ээс сэргийлнэ) */
function safeNext(v: FormDataEntryValue | null): string {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

const message = (e: unknown) => (e instanceof ApiError ? e.message : "Сервертэй холбогдож чадсангүй");

/**
 * Backend-ийн rate limit жинхэнэ хэрэглэгчийн IP-г харах ёстой (эс бөгөөс бүгд Next server-ийн нэг IP болно).
 * Reverse proxy (Caddy)-ийн нэмсэн хамгийн сүүлийн X-Forwarded-For утгыг дамжуулна.
 */
async function clientIp(): Promise<Record<string, string>> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",").pop()?.trim() || h.get("x-real-ip") || "";
  return ip ? { "X-Forwarded-For": ip } : {};
}

const COOKIE_SECURE = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production";

async function saveToken(token: string) {
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    path: "/",
    maxAge: MONTH,
  });
}

async function requireToken(): Promise<string> {
  const token = await getToken();
  if (!token) redirect("/login?next=/seller/products");
  return token;
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  if (!hasBackend) return { error: "Backend холбогдоогүй байна (NEXT_PUBLIC_API_URL)" };
  try {
    const data = await apiFetch<{ token: string }>("/user/login", {
      method: "POST",
      headers: await clientIp(),
      body: JSON.stringify({ login: String(form.get("phone") ?? "").trim(), password: String(form.get("password") ?? "") }),
    });
    await saveToken(data.token);
  } catch (e) {
    return { error: message(e) };
  }
  redirect(safeNext(form.get("next")));
}

const NO_BACKEND = { error: "Backend холбогдоогүй байна (NEXT_PUBLIC_API_URL)" };

const signupBody = (form: FormData) => ({
  full_name: String(form.get("name") ?? "").trim(),
  phone: String(form.get("phone") ?? "").trim(),
  email: String(form.get("email") ?? "").trim(),
  password: String(form.get("password") ?? ""),
});

/** Бүртгэлийн мэдээллийг шалгаад утсанд код илгээнэ */
export async function signupCodeAction(_: FormState, form: FormData): Promise<FormState> {
  if (!hasBackend) return NO_BACKEND;
  try {
    await apiFetch("/user/sign_up/code", { method: "POST", headers: await clientIp(), body: JSON.stringify(signupBody(form)) });
    return { ok: true };
  } catch (e) {
    return { error: message(e) };
  }
}

/** Код зөв бол бүртгэл үүсгэж нэвтрүүлнэ */
export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  if (!hasBackend) return NO_BACKEND;
  try {
    const data = await apiFetch<{ token: string }>("/user/sign_up", {
      method: "POST",
      headers: await clientIp(),
      body: JSON.stringify({ ...signupBody(form), code: String(form.get("code") ?? "").trim() }),
    });
    await saveToken(data.token);
  } catch (e) {
    return { error: message(e) };
  }
  redirect(safeNext(form.get("next")));
}

/** Нууц үг сэргээх код илгээнэ */
export async function resetCodeAction(_: FormState, form: FormData): Promise<FormState> {
  if (!hasBackend) return NO_BACKEND;
  try {
    await apiFetch("/user/password/code", {
      method: "POST",
      headers: await clientIp(),
      body: JSON.stringify({ phone: String(form.get("phone") ?? "").trim() }),
    });
    return { ok: true };
  } catch (e) {
    return { error: message(e) };
  }
}

/** Код + шинэ нууц үг. Амжилттай бол шууд нэвтрүүлнэ (хаагдсан бүртгэлийг нэвтрүүлэхгүй) */
export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  if (!hasBackend) return NO_BACKEND;
  let token: string | undefined;
  try {
    const data = await apiFetch<{ token?: string }>("/user/password/reset", {
      method: "POST",
      headers: await clientIp(),
      body: JSON.stringify({
        phone: String(form.get("phone") ?? "").trim(),
        code: String(form.get("code") ?? "").trim(),
        newPassword: String(form.get("password") ?? ""),
      }),
    });
    token = data.token;
  } catch (e) {
    return { error: message(e) };
  }
  if (!token) return { ok: true };
  await saveToken(token);
  redirect(safeNext(form.get("next")));
}

export async function logoutAction() {
  (await cookies()).delete(TOKEN_COOKIE);
  redirect("/");
}

const num = (v: FormDataEntryValue | null) => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Зураг: browser-оос base64 биш, File-ээр ирнэ. Backend руу биеэр нь урсгана */
async function uploadImage(token: string, file: File): Promise<{ url: string; white: boolean }> {
  const data = await apiFetch<{ url: string; white_background?: boolean }>(`/seller/upload/image?name=${encodeURIComponent(file.name || "photo.jpg")}`, {
    method: "POST",
    token,
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: await file.arrayBuffer(),
  });
  return { url: data.url, white: data.white_background === true };
}

/** Сонгосон зургийг шууд хуулж, цагаан дэвсгэртэй хувилбарыг (боломжгүй бол эхийг) буцаана */
export async function uploadPhotoAction(form: FormData): Promise<{ url?: string; white?: boolean; error?: string }> {
  const token = await requireToken();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Зураг алга" };
  try {
    return await uploadImage(token, file);
  } catch (e) {
    return { error: message(e) };
  }
}

/** Формоос backend-ийн барааны бие үүсгэнэ (шинэ зургийг хуулна, хуучныг "keep"-ээр үлдээнэ) */
async function listingBody(token: string, form: FormData): Promise<{ body?: Record<string, unknown>; error?: string }> {
  const category = String(form.get("category") ?? "");
  if (!category) return { error: "Ангилал сонгоно уу" };
  // /category нь зөвхөн харагдах ангиллыг буцаана (kind=all: хуучин бараа + дотоодын үйлдвэрлэл)
  const categories = await apiFetch<{ _id: string; slug: string }[]>("/category?kind=all");
  const category_id = categories.find((c) => c.slug === category)?._id;
  // Засварт: одоогийн ангилал нь нуугдсан бол хэвээр үлдээнэ (category_id илгээхгүй)
  if (!category_id && category !== String(form.get("initial_category") ?? "")) return { error: "Ангилал олдсонгүй" };

  const keep = form.getAll("keep").map(String).filter(Boolean);
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const images = keep.slice(0, 8);
  // Нийтлэх бараанд дор хаяж нэг бодит зураг заавал
  if (form.get("intent") !== "draft" && images.length + files.length === 0) {
    return { error: "Нийтлэхийн тулд дор хаяж нэг бодит зураг оруулна уу." };
  }
  for (const f of files.slice(0, 8 - images.length)) images.push((await uploadImage(token, f)).url);

  let extra: { label: string; cm: number }[] = [];
  try {
    const parsed = JSON.parse(String(form.get("extra_measurements") ?? "[]"));
    if (Array.isArray(parsed)) extra = parsed.filter((m) => m && typeof m.label === "string" && typeof m.cm === "number");
  } catch {
    extra = [];
  }
  const dims = [
    ["Урт", form.get("length")],
    ["Өргөн", form.get("width")],
    ["Өндөр", form.get("height")],
  ]
    .map(([label, v]) => ({ label: String(label), cm: num(v as FormDataEntryValue | null) }))
    .filter((m): m is { label: string; cm: number } => m.cm !== undefined);

  // Ангилалд хамаагүй учир маягтад гараагүй талбарыг илгээхгүй (хуучин утга хэвээр)
  const text = (k: string) => (form.has(k) ? { [k]: String(form.get(k) ?? "").trim() } : {});

  return {
    body: {
      name: String(form.get("name") ?? "").trim(),
      category_id,
      // Дотоодын үйлдвэрлэл шинэ тул зэрэглэлгүй, оронд нь хийх хугацаа (backend ангиллаас төрлийг тогтооно)
      ...(form.get("kind") === "local"
        ? { lead_days: Math.min(120, Math.max(0, Math.round(num(form.get("lead_days")) ?? 0))) }
        : { grade: String(form.get("grade") ?? "B") }),
      price: Math.round(num(form.get("price")?.toString().replace(/\D/g, "") ?? null) ?? 0),
      description: String(form.get("description") ?? "").trim(),
      measurements: [...extra, ...dims].slice(0, 12),
      ...text("size"),
      ...text("material"),
      ...text("brand"),
      ...text("city"),
      ...text("district"),
      images,
      published: form.get("intent") === "draft" ? 0 : 1,
    },
  };
}

function revalidateListings() {
  revalidatePath("/seller", "layout");
  revalidatePath("/products", "layout");
}

export async function createListingAction(_: FormState, form: FormData): Promise<FormState> {
  const token = await requireToken();
  try {
    const { body, error } = await listingBody(token, form);
    if (error) return { error };
    await apiFetch("/seller/product", { method: "POST", token, body: JSON.stringify({ ...body, quantity: 1 }) });
  } catch (e) {
    return { error: message(e) };
  }
  revalidateListings();
  return { ok: true };
}

export async function updateListingAction(id: string, form: FormData): Promise<FormState> {
  const token = await requireToken();
  try {
    const { body, error } = await listingBody(token, form);
    if (error) return { error };
    await apiFetch(`/seller/product/${encodeURIComponent(id)}`, { method: "PATCH", token, body: JSON.stringify(body) });
  } catch (e) {
    return { error: message(e) };
  }
  revalidateListings();
  return { ok: true };
}

export async function deleteListingAction(id: string): Promise<FormState> {
  const token = await requireToken();
  try {
    await apiFetch(`/seller/product/${encodeURIComponent(id)}`, { method: "DELETE", token });
  } catch (e) {
    return { error: message(e) };
  }
  revalidateListings();
  return { ok: true };
}

export async function markShippedAction(ref: string): Promise<FormState> {
  const token = await requireToken();
  try {
    await apiFetch(`/seller/order/${encodeURIComponent(ref)}/status`, {
      method: "PATCH",
      token,
      body: JSON.stringify({ status: "shipped" }),
    });
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/seller", "layout");
  return { ok: true };
}

/** Захиалга: нэвтэрсэн бол token-той илгээж "Миний захиалга"-д холбоно */
export async function placeOrderAction(input: OrderInput): Promise<{ code?: string; error?: string }> {
  const token = await getToken();
  try {
    const data = await apiFetch<{ code: string }>("/order", {
      method: "POST",
      token,
      headers: await clientIp(),
      body: JSON.stringify({
        customer: { name: input.customer.name, phone: input.customer.phone, address: input.customer.address },
        items: input.items.slice(0, 50).map((i) => ({ product_id: String(i.product_id), quantity: Math.max(1, Math.floor(i.quantity)) })),
        payment_method: input.payment_method,
        delivery: input.delivery,
        note: input.customer.note || undefined,
      }),
    });
    revalidatePath("/products", "layout");
    return { code: data.code };
  } catch (e) {
    return { error: message(e) };
  }
}

// ---- Админ ----

async function adminPatch(path: string, body: unknown): Promise<FormState> {
  const token = await getToken();
  if (!token) return { error: "Нэвтэрнэ үү" };
  try {
    await apiFetch(path, { method: "PATCH", token, body: JSON.stringify(body) });
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function adminOrderStatusAction(id: string, status: string): Promise<FormState> {
  return adminPatch(`/admin/order/${encodeURIComponent(id)}/status`, { status });
}

/** Барааг нийтэд харуулах/нуух */
export async function adminProductPublishAction(id: string, published: string): Promise<FormState> {
  const res = await adminPatch(`/admin/product/${encodeURIComponent(id)}`, { published: published === "1" ? 1 : 0 });
  if (res.ok) revalidatePath("/products", "layout");
  return res;
}

// ---- Админ: ангилал ----

/** Ангилал толгойн цэс, нүүр, шүүлтүүр, бараа нэмэх формд харагддаг тул бүх хуудсыг шинэчилнэ */
async function adminCategoryCall(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<FormState> {
  const token = await getToken();
  if (!token) return { error: "Нэвтэрнэ үү" };
  try {
    await apiFetch(path, { method, token, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Нэмэх (id хоосон) эсвэл засах форм */
export async function adminCategorySaveAction(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("id") ?? "");
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const name = text("name");
  if (!name) return { error: "Монгол нэр оруулна уу" };
  const position = parseInt(text("position"), 10);
  const body: Record<string, unknown> = {
    name,
    name_en: text("name_en"),
    image: text("image"),
    visible: form.get("visible") === "on",
    ...(Number.isFinite(position) ? { position } : {}),
  };
  if (!id) {
    const slug = text("slug");
    if (slug) body.slug = slug;
    // Төрлийг зөвхөн үүсгэхэд сонгоно
    body.kind = form.get("kind") === "local" ? "local" : "vintage";
    if (!slug && !body.name_en) return { error: "Англи нэр эсвэл хаяг (slug)-ийг латинаар оруулна уу" };
    return adminCategoryCall("/admin/category", "POST", body);
  }
  if (!/^[0-9a-f]{24}$/i.test(id)) return { error: "Ангилал олдсонгүй" };
  return adminCategoryCall(`/admin/category/${id}`, "PATCH", body);
}

export async function adminCategoryVisibleAction(id: string, visible: string): Promise<FormState> {
  return adminCategoryCall(`/admin/category/${encodeURIComponent(id)}`, "PATCH", { visible: visible === "1" });
}

export async function adminCategoryDeleteAction(id: string): Promise<FormState> {
  return adminCategoryCall(`/admin/category/${encodeURIComponent(id)}`, "DELETE");
}

/** Ангиллын зураг: эх зургийг (цагаан дэвсгэргүй) хадгална */
export async function adminCategoryImageAction(form: FormData): Promise<{ url?: string; error?: string }> {
  const token = await getToken();
  if (!token) return { error: "Нэвтэрнэ үү" };
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Зураг алга" };
  try {
    const data = await apiFetch<{ url: string; original_url?: string }>(`/admin/upload/image?name=${encodeURIComponent(file.name || "category.jpg")}`, {
      method: "POST",
      token,
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: await file.arrayBuffer(),
    });
    return { url: data.original_url ?? data.url };
  } catch (e) {
    return { error: message(e) };
  }
}

export async function adminUserBlockAction(id: string, blocked: string): Promise<FormState> {
  return adminPatch(`/admin/user/${encodeURIComponent(id)}/block`, { blocked: blocked === "1" ? 1 : 0 });
}
