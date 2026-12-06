"use client";
import { useEffect, useState } from "react";
import { CloseIcon } from "./icons";
import { useLang } from "./lang-provider";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "vm_install_dismissed";
const DISMISS_DAYS = 14;

const dismissedRecently = () => {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
};

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone/iPad-ийн Safari (бусад хөтөч iOS дээр нүүр дэлгэцэнд нэмэх боломжгүй байж болно) */
const isIosSafari = () => {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
};

/**
 * Service worker бүртгэж, утсан дээр "Апп суулгах" санал харуулна.
 * Android/Chrome: суулгах товч. iPhone Safari: "Хуваалцах → Нүүр дэлгэцэнд нэмэх" заавар.
 * Dev горимд service worker бүртгэхгүй (NEXT_PUBLIC_PWA_DEV=1 бол бүртгэнэ).
 */
export function Pwa() {
  const { t } = useLang();
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && (process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_PWA_DEV === "1")) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    // Зөвхөн утас, таблет дээр санал болгоно (компьютерт хөтөч өөрөө суулгах товчтой)
    if (isStandalone() || dismissedRecently() || !window.matchMedia("(pointer: coarse)").matches) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const onInstalled = () => setInstall(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // Нэг удаа шалгана (useEffect дотор, тул SSR-тэй зөрөхгүй)
    const iosTimer = window.setTimeout(() => setIos(isIosSafari()), 0);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.clearTimeout(iosTimer);
    };
  }, []);

  if (!install && !ios) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* хувийн горимд localStorage байхгүй байж болно */
    }
    setInstall(null);
    setIos(false);
  };

  return (
    <div
      role="region"
      aria-label={t.installApp}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-[520px] items-center gap-3 rounded-3xl border border-line bg-cream p-3 pl-4 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={40} height={40} className="flex-none rounded-xl border border-line" />
      <p className="min-w-0 flex-1 text-sm">
        <strong className="block">{t.installApp}</strong>
        <span className="text-muted">{install ? t.installText : t.installIos}</span>
      </p>
      {install && (
        <button
          type="button"
          className="btn-primary min-h-10 flex-none px-4 text-sm"
          onClick={async () => {
            await install.prompt();
            const { outcome } = await install.userChoice;
            if (outcome === "dismissed") dismiss();
            else setInstall(null);
          }}
        >
          {t.installButton}
        </button>
      )}
      <button type="button" onClick={dismiss} aria-label={t.close} className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-paper">
        <CloseIcon />
      </button>
    </div>
  );
}
