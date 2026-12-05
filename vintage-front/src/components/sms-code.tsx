"use client";
import { useEffect, useState } from "react";
import { useLang } from "./lang-provider";

/** SMS-ээр ирсэн 6 оронтой кодын талбар */
export function CodeField({ phone }: { phone: string }) {
  const { t } = useLang();
  return (
    <label className="label">
      {t.smsCode}
      <input
        className="field text-center text-2xl tracking-[0.4em]"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        placeholder="••••••"
        required
        autoFocus
      />
      <span className="text-xs font-normal text-muted">{t.smsCodeSent.replace("{phone}", phone)}</span>
    </label>
  );
}

/** «Код дахин авах» товч, 60 секундийн тоолууртай */
export function ResendButton({ onResend }: { onResend: () => Promise<string | undefined> }) {
  const { t } = useLang();
  const [left, setLeft] = useState(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return (
    <p className="text-sm text-muted">
      {left > 0 ? (
        t.smsResendIn.replace("{s}", String(left))
      ) : (
        <button
          type="button"
          disabled={busy}
          className="cursor-pointer font-semibold text-accent-dark underline disabled:opacity-60"
          onClick={async () => {
            setBusy(true);
            const err = await onResend();
            setBusy(false);
            setError(err);
            if (!err) setLeft(60);
          }}
        >
          {busy ? t.sending : t.smsResend}
        </button>
      )}
      {error && (
        <span role="alert" className="mt-1 block font-semibold text-brick">
          {error}
        </span>
      )}
    </p>
  );
}
