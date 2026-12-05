"use client";
import Link from "next/link";
import { useState } from "react";
import { loginAction, registerAction, signupCodeAction } from "@/lib/actions";
import { useFormAction } from "@/lib/use-form-action";
import { useLang } from "./lang-provider";
import { CodeField, ResendButton } from "./sms-code";

/** Бүртгэл: мэдээллээ бөглөнө → утсанд ирсэн кодоо оруулна. login горим нь энгийн нэвтрэх форм */
export function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const { t } = useLang();
  const login = useFormAction(loginAction);
  const sendCode = useFormAction(signupCodeAction);
  const register = useFormAction(registerAction);
  // Алдаа гарахад React формыг цэвэрлэдэг тул утга хадгална. Нууц үг зөвхөн энэ хуудасны санах ойд
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [stage, setStage] = useState<"form" | "code">("form");
  const other = mode === "login" ? "/register" : "/login";
  const details = () => {
    const data = new FormData();
    data.set("name", name);
    data.set("phone", phone);
    data.set("email", email);
    data.set("password", password);
    return data;
  };

  if (mode === "register" && stage === "code") {
    return (
      <form onSubmit={register.onSubmit} className="flex flex-col gap-4.5">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="password" value={password} />
        <CodeField phone={phone} />
        {register.state.error && (
          <p role="alert" className="rounded-lg bg-brick-soft px-4 py-3 text-sm font-semibold text-brick-ink">
            {register.state.error}
          </p>
        )}
        <button type="submit" className="btn-primary" disabled={register.pending}>
          {register.pending ? t.sending : t.smsConfirm}
        </button>
        <ResendButton onResend={async () => (await signupCodeAction({}, details())).error} />
        <button type="button" onClick={() => setStage("form")} className="cursor-pointer self-start text-sm font-semibold text-accent-dark underline">
          ← {t.smsEditDetails}
        </button>
      </form>
    );
  }

  const { state, pending } = mode === "login" ? login : sendCode;
  return (
    <form
      onSubmit={(e) => {
        if (mode === "login") return login.onSubmit(e);
        e.preventDefault();
        sendCode.run(details(), (res) => res.ok && setStage("code"));
      }}
      className="flex flex-col gap-4.5"
    >
      <input type="hidden" name="next" value={next} />
      {mode === "register" && (
        <label className="label">
          {t.fullName}
          <input className="field" name="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
      )}
      <label className="label">
        {t.phone}
        <input className="field" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="9911 2233" required value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      {mode === "register" && (
        <label className="label">
          {t.email}
          <input
            className="field"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t.emailPlaceholder}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
      )}
      <label className="label">
        {t.password}
        <input
          className="field"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === "register" && <span className="text-xs font-normal text-muted">{t.passwordHint}</span>}
      </label>
      {state.error && (
        <p role="alert" className="rounded-lg bg-brick-soft px-4 py-3 text-sm font-semibold text-brick-ink">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? t.sending : mode === "login" ? t.login : t.smsGetCode}
      </button>
      {mode === "register" && <p className="text-xs text-muted">{t.smsWhy}</p>}
      <p className="text-sm text-muted">
        {mode === "login" ? t.noAccount : t.haveAccount}{" "}
        <Link href={`${other}?next=${encodeURIComponent(next)}`} className="font-semibold text-olive underline">
          {mode === "login" ? t.register : t.login}
        </Link>
      </p>
    </form>
  );
}
