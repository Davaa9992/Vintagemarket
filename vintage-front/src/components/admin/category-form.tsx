"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { adminCategoryDeleteAction, adminCategoryImageAction, adminCategorySaveAction } from "@/lib/actions";
import type { AdminCategory } from "@/lib/api";
import { useFormAction } from "@/lib/use-form-action";
import { useLang } from "../lang-provider";
import { ProductArt } from "../product-art";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Ангилал нэмэх (initial-гүй) эсвэл засах форм */
export function CategoryForm({ initial }: { initial?: AdminCategory }) {
  const { t } = useLang();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  // image: хадгалах хаяг, preview: харуулах хаяг
  const [image, setImage] = useState({ raw: initial?.rawImage ?? "", preview: initial?.rawImage ? initial.image : "" });
  const [imageError, setImageError] = useState<string>();
  const [uploading, startUpload] = useTransition();
  const { state, pending, run } = useFormAction(adminCategorySaveAction);
  const [saved, setSaved] = useState(false);

  const upload = (file?: File) => {
    setImageError(undefined);
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setImageError("JPG, PNG, WEBP · 5MB");
      return;
    }
    const data = new FormData();
    data.set("photo", file);
    startUpload(async () => {
      const res = await adminCategoryImageAction(data).catch(() => ({ url: undefined, error: undefined }));
      if (res.url) setImage({ raw: res.url, preview: res.url });
      else setImageError(res.error ?? "Зураг хуулж чадсангүй");
    });
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaved(false);
    run(new FormData(e.currentTarget), (res) => {
      if (!res.ok) return;
      if (initial) {
        router.push("/admin/categories");
      } else {
        formRef.current?.reset();
        setImage({ raw: "", preview: "" });
        setSaved(true);
      }
      router.refresh();
    });
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-4 rounded-3xl border border-line bg-cream p-5 sm:p-7" aria-labelledby="cat-form-title">
      <h2 id="cat-form-title" className="text-xl font-bold tracking-tight">
        {initial ? t.catEditTitle : t.catAdd}
      </h2>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="image" value={image.raw} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          {t.catNameMn}
          <input className="field" name="name" required maxLength={60} defaultValue={initial?.name} />
        </label>
        <label className="label">
          {t.catNameEn}
          <input className="field" name="name_en" maxLength={60} defaultValue={initial?.nameEn} lang="en" />
        </label>
        <label className="label">
          {t.catSlug}
          {initial ? (
            <input className="field font-mono text-muted" value={initial.slug} readOnly aria-readonly />
          ) : (
            <input className="field font-mono" name="slug" maxLength={60} pattern="[A-Za-z0-9\- ]*" placeholder="books" aria-describedby="cat-slug-hint" />
          )}
          <span id="cat-slug-hint" className="text-xs font-normal text-muted">
            {t.catSlugHint}
          </span>
        </label>
        <label className="label">
          {t.catKind}
          {initial ? (
            <input className="field text-muted" value={initial.kind === "local" ? t.local : t.kindVintage} readOnly aria-readonly />
          ) : (
            <select className="field" name="kind" defaultValue="vintage" aria-describedby="cat-kind-hint">
              <option value="vintage">{t.kindVintage}</option>
              <option value="local">{t.local}</option>
            </select>
          )}
          <span id="cat-kind-hint" className="text-xs font-normal text-muted">
            {t.catKindHint}
          </span>
        </label>
        <label className="label">
          {t.catOrder}
          <input className="field" name="position" type="number" min={0} max={9999} step={1} defaultValue={initial?.position} inputMode="numeric" />
        </label>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="label pb-2">{t.catImage}</legend>
        <div className="flex flex-wrap items-center gap-4">
          {image.preview ? <ProductArt src={image.preview} ratio="aspect-square" className="w-20 flex-none" sizes="80px" /> : null}
          <label className="btn-outline min-h-10 cursor-pointer px-4 text-sm">
            {uploading ? t.uploading : t.addPhoto}
            <input type="file" accept={PHOTO_TYPES.join(",")} className="sr-only" disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          {image.raw && (
            <button type="button" className="min-h-10 cursor-pointer text-sm font-semibold text-brick underline" onClick={() => setImage({ raw: "", preview: "" })}>
              {t.remove}
            </button>
          )}
        </div>
        <span className="text-xs text-muted">{t.catImageHint}</span>
        {imageError && (
          <span role="alert" className="text-xs font-semibold text-brick">
            {imageError}
          </span>
        )}
      </fieldset>

      <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-semibold">
        <input type="checkbox" name="visible" className="size-[18px] accent-olive" defaultChecked={initial?.visible ?? true} />
        {t.catVisible}
      </label>

      {state.error && (
        <p role="alert" className="text-sm font-semibold text-brick">
          {state.error}
        </p>
      )}
      {saved && !state.error && (
        <p role="status" className="text-sm font-semibold text-olive">
          {t.catSaved}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary min-h-11 px-6" disabled={pending || uploading}>
          {initial ? t.save : t.catAdd}
        </button>
        {initial && (
          <Link href="/admin/categories" className="btn-outline min-h-11 px-6">
            {t.cancel}
          </Link>
        )}
      </div>
    </form>
  );
}

/** Бараагүй ангиллыг устгана (бараатай бол товч идэвхгүй) */
export function DeleteCategoryButton({ id, name, total }: { id: string; name: string; total: number }) {
  const { t } = useLang();
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  if (total > 0) {
    return (
      <span className="block max-w-[180px] text-right text-xs text-muted">
        {t.catDeleteBlocked}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        className="min-h-10 cursor-pointer text-sm font-semibold text-brick underline disabled:opacity-50"
        aria-label={`${t.catDelete}: ${name}`}
        onClick={() => {
          if (!window.confirm(`«${name}» ${t.catDeleteConfirm}`)) return;
          setError(undefined);
          start(async () => {
            const res = await adminCategoryDeleteAction(id);
            if (res.error) setError(res.error);
            else router.refresh();
          });
        }}
      >
        {t.catDelete}
      </button>
      {error && (
        <span role="alert" className="max-w-[220px] text-right text-xs text-brick">
          {error}
        </span>
      )}
    </span>
  );
}
