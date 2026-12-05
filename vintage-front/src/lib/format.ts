/** Хэрэглэгч, барааны дугаар: serialNo("U", 123) → "U-000123". Дугааргүй бол хоосон */
export function serialNo(prefix: "U" | "B", n?: number): string {
  return n ? `${prefix}-${String(n).padStart(6, "0")}` : "";
}

/** 280000 → "280,000₮" */
export function formatMNT(n: number): string {
  return `${Math.round(n).toLocaleString("en-US")}₮`;
}

/** Шимтгэлийн хувь (blueprint: 10%) */
export const COMMISSION = 0.1;

/** Нэг зарагчийн хүргэлтийн үнэ (backend-ийн DELIVERY_FEE-тэй ижил) */
export const DELIVERY_FEE = 6000;

/** Чимэглэл зураг эсэх (/items/*.svg) */
export function isIllustration(src: string): boolean {
  return src.startsWith("/items/");
}

const TONES: [string, string][] = [["var(--tone-wall)", "var(--tone-floor)"]];

/** Студийн хана + шалны хоёр өнгөт дэвсгэр */
export function toneBackground(tone: number, split = 74): string {
  const [wall, floor] = TONES[((tone % TONES.length) + TONES.length) % TONES.length];
  return `linear-gradient(${wall} 0 ${split}%, ${floor} ${split}% 100%)`;
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** "Бат Дорж" → "БД" */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/[\s.]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
}
