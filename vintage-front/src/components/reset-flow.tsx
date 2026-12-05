"use client";
import Link from "next/link";
import { useState } from "react";
import { resetCodeAction, resetPasswordAction } from "@/lib/actions";
import { useFormAction } from "@/lib/use-form-action";
import { useLang } from "./lang-provider";
import { CodeField, ResendButton } from "./sms-code";

/** Нууц үг сэргээх: утас → SMS код + шинэ нууц үг */
export function ResetFlow({ next, initialPhone = "" }: { next: string; initialPhone?: string }) {
  const { t } = useLang();
  const sendCode = useFormAction(resetCodeAction);
  const reset = useFormAction(resetPasswordAction);
  const [phone, setPhone] = useState(initialPhone);
  const [stage, setStage] = useState<"phone" | "code">("phone");
  const phoneData = () => {
    const data = new FormData();
    data.set("phone", phone);
    return data;
  };
  const alert = (error?: string) =>
    error && (
      <p role="alert" className="rounded-lg bg-brick-soft px-4 py-3 text-sm font-semibold text-brick-ink">
        {error}
      </p>
    );

  if (reset.state.ok) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-lg bg-accent-soft px-4 py-3 text-sm font-semibold text-accent-dark">
          {t.resetDone}
        </p>
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-primary">
          {t.login}
        </Link>
      </div>
    );
  }

  if (stage === "code") {
    return (
      <form onSubmit={reset.onSubmit} className="flex flex-col gap-4.5">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="phone" value={phone} />
        <CodeField phone={phone} />
        <label className="label">
          {t.newPassword}
          <input className="field" name="password" type="password" autoComplete="new-password" minLength={8} required />
          <span className="text-xs font-normal text-muted">{t.passwordHint}</span>
        </label>
        {alert(reset.state.error)}
        <button type="submit" className="btn-primary" disabled={reset.pending}>
          {reset.pending ? t.sending : t.resetSave}
        </button>
        <ResendButton onResend={async () => (await resetCodeAction({}, phoneData())).error} />
        <button type="button" onClick={() => setStage("phone")} className="cursor-pointer self-start text-sm font-semibold text-accent-dark underline">
          ← {t.changePhone}
        </button>
      </form>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sendCode.run(phoneData(), (res) => res.ok && setStage("code"));
      }}
      className="flex flex-col gap-4.5"
    >
      <label className="label">
        {t.phone}
        <input
          className="field"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="9911 2233"
          required
          autoFocus
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      {alert(sendCode.state.error)}
      <button type="submit" className="btn-primary" disabled={sendCode.pending}>
        {sendCode.pending ? t.sending : t.smsGetCode}
      </button>
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-sm font-semibold text-accent-dark underline">
        ← {t.login}
      </Link>
    </form>
  );
}
