import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Android app нь сайтыг (Next.js) WebView дотор нээнэ.
 * CAP_SERVER_URL: сайтын хаяг. Хоосон бол http://localhost:3000 — эмулятор/USB утсанд
 * `adb reverse tcp:3000 tcp:3000` болон `adb reverse tcp:5000 tcp:5000`-ээр компьютер руу дамжина.
 * Бодит хувилбарт https хаяг өгнө (тэгвэл http цэвэр трафик автоматаар хаагдана).
 */
const url = process.env.CAP_SERVER_URL || "http://localhost:3000";

const config: CapacitorConfig = {
  appId: "mn.vintage.app",
  appName: "Vintage Mongolia",
  // Сайт ачаалагдахгүй үеийн нөөц хуудас
  webDir: "capacitor-www",
  server: { url, cleartext: url.startsWith("http://") },
  android: { allowMixedContent: false },
};

export default config;
