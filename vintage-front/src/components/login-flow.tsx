"use client";
import Link from "next/link";
import { useState } from "react";
import { loginAction } from "@/lib/actions";
import { useFormAction } from "@/lib/use-form-action";
import { useLang } from "./lang-provider";

const PHONE_RE = /^[0-9]{8}$/;
const clean = (v: string) => v.replace(/\D/g, "").replace(/^976/, "");

/**
 * Хоёр алхамтай нэвтрэлт: эхлээд утасны дугаар → "Үргэлжлүүлэх", дараа нь нууц үг.
 * Backend-ийн одоогийн /user/login (утас + нууц үг)-ийг ашиглана.
 */
export function LoginFlow({ next }: { next: string }) {
  const { t } = useLang();
  const { state, pending, onSubmit } = useFormAction(loginAction);
  const [phone, setPhone] = useState("");
  const [stage, setStage] = useState<"phone" | "password">("phone");
  const [phoneError, setPhoneError] = useState<string>();

  const goPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!PHONE_RE.test(clean(phone))) {
      setPhoneError(t.requiredPhone);
      return;
    }
    setPhoneError(undefined);
    setStage("password");
  };

  return (
    <div className="flex flex-col gap-5">
      {stage === "phone" ? (
        <form onSubmit={goPassword} noValidate className="flex flex-col gap-4">
          <label className="label">
            {t.phone}
            <input
              className="field"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="9911 2233"
              autoFocus
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? "login-phone-error" : undefined}
            />
            {phoneError && (
              <span id="login-phone-error" className="text-xs font-semibold text-brick">
                {phoneError}
              </span>
            )}
          </label>
          <button type="submit" className="btn-primary">
            {t.continue} →
          </button>
        </form>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="phone" value={clean(phone)} />
          <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper px-4 py-3 text-sm">
            <span className="flex flex-col">
              <span className="text-xs text-muted">{t.phone}</span>
              <strong>{clean(phone)}</strong>
            </span>
            <button type="button" onClick={() => setStage("phone")} className="cursor-pointer font-semibold text-accent-dark underline">
              {t.change}
            </button>
          </div>
          <label className="label">
            {t.password}
            <input className="field" name="password" type="password" autoComplete="current-password" minLength={8} required autoFocus />
          </label>
          <Link
            href={`/forgot-password?next=${encodeURIComponent(next)}&phone=${clean(phone)}`}
            className="-mt-1 self-end text-sm font-semibold text-accent-dark underline"
          >
            {t.forgotPassword}
          </Link>
          {state.error && (
            <p role="alert" className="rounded-lg bg-brick-soft px-4 py-3 text-sm font-semibold text-brick-ink">
              {state.error}
            </p>
          )}
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? t.sending : t.login}
          </button>
        </form>
      )}
      <p className="text-center text-sm text-muted">
        {t.newCustomer}{" "}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-accent-dark underline">
          {t.register}
        </Link>
      </p>
      <p className="text-center text-xs leading-relaxed text-muted">{t.loginNote}</p>
    </div>
  );
}
