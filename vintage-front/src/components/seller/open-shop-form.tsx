"use client";
import { openShopAction } from "@/lib/actions";
import { CATEGORY_NAMES } from "@/lib/i18n";
import { VISIBLE_CATEGORY_SLUGS } from "@/lib/types";
import { useFormAction } from "@/lib/use-form-action";
import { useLang } from "../lang-provider";

export function OpenShopForm() {
  const { lang, t } = useLang();
  const { state, pending, onSubmit } = useFormAction(openShopAction);
  return (
    <form onSubmit={onSubmit} className="flex max-w-[640px] flex-col gap-4.5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4.5">
        <label className="label">
          {t.city}
          <input className="field" name="city" required placeholder="Улаанбаатар" />
        </label>
        <label className="label">
          {t.districtLabel}
          <input className="field" name="district" placeholder={t.optional} />
        </label>
      </div>
      <label className="label">
        {t.focus}
        {/* focus талбарт монгол ангиллын нэрийг хадгална (хуучин чөлөөт бичвэртэй нийцтэй) */}
        <select className="field" name="focus" required defaultValue="">
          <option value="" disabled>
            {t.chooseOption}
          </option>
          {VISIBLE_CATEGORY_SLUGS.map((c) => (
            <option key={c} value={CATEGORY_NAMES.mn[c]}>
              {CATEGORY_NAMES[lang][c]}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t.bio}
        <textarea className="field min-h-28 py-3" name="bio" rows={4} maxLength={1000} />
      </label>
      {state.error && (
        <p role="alert" className="rounded-lg bg-brick-soft px-4 py-3 text-sm font-semibold text-brick-ink">
          {state.error}
        </p>
      )}
      <div>
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? t.sending : t.openShop}
        </button>
      </div>
    </form>
  );
}
