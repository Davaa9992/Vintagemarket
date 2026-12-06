import type { MetadataRoute } from "next";

/** Утсанд "app" болгон суулгах тохиргоо (PWA) */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Vintage Mongolia",
    short_name: "Vintage",
    description: "Монголын винтаж бараа худалдаж авах, зарах зах",
    lang: "mn",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
