"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { createListingAction, updateListingAction, uploadPhotoAction } from "@/lib/actions";
import { COMMISSION, formatMNT } from "@/lib/format";
import { categoryLabel, GRADE_NAMES, productCategoryName } from "@/lib/i18n";
import type { Category, CategorySlug, Grade, Product, ProductKind } from "@/lib/types";
import { CloseIcon, PlusIcon } from "../icons";
import { useLang } from "../lang-provider";
import { StarRating } from "../star-rating";

const MAX_PHOTOS = 8;
const MAX_PHOTO_MB = 5;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Хэмжээ, материал асуух ангиллууд */
const SIZED_CATEGORIES: readonly CategorySlug[] = ["clothing", "accessories", "home", "antiques"];

/** Шинэ бараа нэмэх, эсвэл initial өгвөл засах форм (нэг карт) */
export function ListingForm({
  live = false,
  categories,
  initial,
  location,
  initialKind = "vintage",
}: {
  live?: boolean;
  /** Сайтад харагдах ангиллууд (хуучин бараа + дотоодын үйлдвэрлэл, админ удирдана) */
  categories: Category[];
  initial?: Product;
  /** Шинэ бараанд урьдчилан сонгох төрөл (/seller/products/new?kind=local) */
  initialKind?: ProductKind;
  /** Профайл дахь байршил: урьдчилан бөглөнө */
  location?: { city?: string; district?: string };
}) {
  const { lang, t } = useLang();
  const [grade, setGrade] = useState<Grade>(initial?.grade ?? "B");
  // Хуучин бараа эсвэл дотоодын үйлдвэрлэл: ангиллын жагсаалт, асуух талбарууд өөр
  const [kind, setKind] = useState<ProductKind>(initial?.kind ?? initialKind);
  const ofKind = (k: ProductKind) => categories.filter((c) => (c.kind ?? "vintage") === k);
  const [category, setCategory] = useState<CategorySlug>(initial?.category ?? ofKind(kind)[0]?.slug ?? "");
  const local = kind === "local";
  // Засах бараа нуусан ангилалд байвал тэр ангиллыг сонголтод үлдээнэ (өөр ангилал руу шилжүүлж болно)
  const options =
    initial && initial.kind === kind && !categories.some((c) => c.slug === initial.category)
      ? [...ofKind(kind).map((c) => ({ slug: c.slug, label: categoryLabel(c, lang) })), { slug: initial.category, label: productCategoryName(initial, lang) }]
      : ofKind(kind).map((c) => ({ slug: c.slug, label: categoryLabel(c, lang) }));
  const chooseKind = (k: ProductKind) => {
    setKind(k);
    setCategory(initial && initial.kind === k ? initial.category : (ofKind(k)[0]?.slug ?? ""));
  };
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  // file-гүй нь аль хэдийн хадгалагдсан зураг
  const [photos, setPhotos] = useState<{ file?: File; url: string; busy?: boolean; white?: boolean }[]>(() => (initial?.images ?? []).map((url) => ({ url })));
  const [published, setPublished] = useState<"" | "publish" | "draft">("");
  const [photoNote, setPhotoNote] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const sized = local || SIZED_CATEGORIES.includes(category);
  const processing = photos.some((p) => p.busy);
  const n = Number(price.replace(/\D/g, "")) || 0;

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const all = Array.from(files);
    const ok = all.filter((f) => PHOTO_TYPES.includes(f.type) && f.size <= MAX_PHOTO_MB * 1024 * 1024);
    setPhotoNote(ok.length < all.length ? t.photoSkipped : undefined);
    const added = ok.slice(0, MAX_PHOTOS - photos.length).map((file) => ({ file, url: URL.createObjectURL(file), busy: live }));
    setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS));
    if (!live) return;
    // Шууд хуулж цагаан дэвсгэртэй болгоно. Амжилтгүй бол file хэвээр үлдэж, нийтлэхэд дахин хуулагдана
    added.forEach(async ({ file, url }) => {
      const data = new FormData();
      data.set("photo", file);
      const up = await uploadPhotoAction(data).catch(() => ({ url: undefined, white: false }));
      setPhotos((p) => p.map((x) => (x.url !== url ? x : up.url ? { url: up.url, white: up.white } : { ...x, busy: false })));
    });
  };

  return (
    <form
      className="flex max-w-[760px] flex-col gap-6 rounded-3xl border border-line bg-cream p-4 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const intent = submitter?.value === "draft" ? "draft" : "publish";
        setError(undefined);
        if (intent === "publish" && photos.length === 0) {
          setError(t.photoRequired);
          return;
        }
        if (!live) {
          setPublished(intent);
          return;
        }
        const data = new FormData(form);
        data.set("intent", intent);
        photos.forEach((p) => (p.file ? data.append("photos", p.file) : data.append("keep", p.url)));
        data.set("extra_measurements", JSON.stringify(initial?.measurements ?? []));
        start(async () => {
          const res = initial ? await updateListingAction(initial.id, data) : await createListingAction({}, data);
          if (res.error) {
            setError(res.error);
            return;
          }
          if (!initial) {
            form.reset();
            setPrice("");
            setPhotos([]);
          }
          setPublished(intent);
        });
      }}
    >
      <fieldset
        className={`flex flex-col gap-3 rounded-2xl ${dragging ? "bg-accent-soft outline-2 outline-offset-4 outline-accent" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFiles(e.dataTransfer.files);
        }}
      >
        <legend className="sr-only">{t.photosHint}</legend>
        <div className="flex flex-col gap-1">
          <strong className="text-base">{t.photosHint}</strong>
          <span className="text-sm text-ink-2">{t.photosIntro}</span>
          <span className="text-xs text-muted">{t.photosRules}</span>
          <span className="text-xs text-muted">{t.whiteBgNote}</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-3">
          {photos.length < MAX_PHOTOS && (
            <label className="relative flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-faint bg-field p-2 text-center text-[13px] font-semibold hover:border-accent hover:bg-paper">
              <PlusIcon size={26} />
              {t.addPhoto}
              <span className="text-[11px] font-normal text-muted">{dragging ? t.dropPhotos : `${photos.length}/${MAX_PHOTOS}`}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => {
                  onFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          {photos.map(({ url: src, busy, white }, i) => (
            <span key={src} className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className={`size-full ${white ? "bg-cream object-contain" : "object-cover"} ${busy ? "opacity-50" : ""}`} />
              {(busy || white) && (
                <span role="status" className="absolute inset-x-1.5 bottom-1.5 rounded-lg bg-cream px-1.5 py-1 text-center text-[10px] leading-tight font-semibold shadow-sm">
                  {busy ? t.whiteBgWorking : `✓ ${t.whiteBg}`}
                </span>
              )}
              {i === 0 && <span className="absolute top-1.5 left-1.5 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-on-ink">{t.cover}</span>}
              <button
                type="button"
                aria-label={`${t.removePhoto} ${i + 1}`}
                onClick={() => setPhotos((p) => p.filter((_, k) => k !== i))}
                className="absolute top-1.5 right-1.5 flex size-8 cursor-pointer items-center justify-center rounded-full bg-cream text-ink shadow-sm"
              >
                <CloseIcon size={16} />
              </button>
            </span>
          ))}
        </div>
        {photoNote && (
          <p role="status" className="text-xs font-semibold text-brick">
            {photoNote}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold">{t.listingKind}</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(["vintage", "local"] as const).map((k) => (
            <label
              key={k}
              className={`flex cursor-pointer flex-col gap-1 rounded-lg border px-3.5 py-3 has-focus-visible:outline-2 has-focus-visible:outline-accent ${k === kind ? "border-accent bg-accent-soft" : "border-edge bg-field hover:border-ink"}`}
            >
              <input type="radio" name="kind" value={k} checked={k === kind} onChange={() => chooseKind(k)} className="sr-only" />
              <span className="text-sm font-bold">{k === "local" ? t.kindLocal : t.kindVintage}</span>
              <span className="text-xs text-muted">{k === "local" ? t.kindLocalHint : t.kindVintageHint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="label">
        {t.listingName}
        <input className="field" name="name" required maxLength={120} defaultValue={initial?.name} />
      </label>

      <label className="label">
        {t.category}
        <select className="field" name="category" required value={category} onChange={(e) => setCategory(e.target.value)}>
          {options.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
        {initial && <input type="hidden" name="initial_category" value={initial.category} />}
      </label>

      {!local && (
      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold">{t.condition}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(["A", "B", "C", "D"] as const).map((g) => (
            <label
              key={g}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-center has-focus-visible:outline-2 has-focus-visible:outline-accent ${g === grade ? "border-accent bg-accent-soft" : "border-edge bg-field hover:border-ink"}`}
            >
              <input type="radio" name="grade" value={g} checked={g === grade} onChange={() => setGrade(g)} className="sr-only" />
              <StarRating grade={g} label={t.condition} word={GRADE_NAMES[lang][g].short} size={14} />
              <span className="text-[13px] font-semibold">{GRADE_NAMES[lang][g].short}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">{GRADE_NAMES[lang][grade].desc}</p>
      </fieldset>
      )}

      {local && (
        <label className="label">
          {t.brand}
          <input className="field" name="brand" required maxLength={60} defaultValue={initial?.brand} aria-describedby="brand-hint" />
          <span id="brand-hint" className="text-xs font-normal text-muted">
            {t.brandHint}
          </span>
        </label>
      )}

      {local && (
        <label className="label">
          {t.leadDays}
          <input
            className="field"
            name="lead_days"
            type="number"
            min={0}
            max={120}
            step={1}
            inputMode="numeric"
            defaultValue={initial?.leadDays ?? 0}
            aria-describedby="lead-days-hint"
          />
          <span id="lead-days-hint" className="text-xs font-normal text-muted">
            {t.leadDaysHint}
          </span>
        </label>
      )}

      <label className="label">
        {t.price}
        <input className="field" name="price" inputMode="numeric" required value={price} onChange={(e) => setPrice(e.target.value)} placeholder="30000" />
        <span className="text-xs font-normal text-muted" aria-live="polite">
          {t.commission10}: {formatMNT(n * COMMISSION)} · {t.youGet}: <strong className="text-ink">{formatMNT(n * (1 - COMMISSION))}</strong>
        </span>
      </label>

      <label className="label">
        {t.shortDescription}
        <textarea className="field min-h-20 py-3" rows={3} name="description" defaultValue={initial?.description} />
      </label>

      {sized && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="label">
            {t.size} ({t.optional})
            <input className="field" name="size" maxLength={60} defaultValue={initial?.size} placeholder={category === "clothing" || local ? "M, 42" : "60 × 40 см"} />
          </label>
          <label className="label">
            {t.material} {local ? "" : `(${t.optional})`}
            <input className="field" name="material" maxLength={60} required={local} defaultValue={initial?.material} />
          </label>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="label">
          {t.city}
          <input className="field" name="city" required maxLength={60} autoComplete="address-level1" defaultValue={initial?.seller.city ?? location?.city ?? "Улаанбаатар"} />
        </label>
        <label className="label">
          {t.districtLabel}
          <input className="field" name="district" maxLength={60} autoComplete="address-level2" defaultValue={initial?.seller.district ?? location?.district} />
        </label>
      </div>

      {published && !error && (
        <p role="status" className="rounded-lg bg-olive-soft px-4 py-3 text-sm font-semibold text-olive-ink">
          {!live ? t.publishedDemo : initial || published === "draft" ? t.listingSaved : t.published}{" "}
          <Link href="/seller/products" className="underline">
            {t.myListings}
          </Link>
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-brick-soft px-4 py-3 text-sm font-semibold text-brick-ink">
          {t.listingFailed}: {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-line pt-6">
        <button type="submit" name="intent" value="publish" className="btn-primary" disabled={pending || processing}>
          {pending ? (photos.some((p) => p.file) ? t.uploading : t.sending) : t.publish}
        </button>
        <button type="submit" name="intent" value="draft" className="btn-outline" disabled={pending || processing}>
          {t.saveDraft}
        </button>
      </div>
    </form>
  );
}
