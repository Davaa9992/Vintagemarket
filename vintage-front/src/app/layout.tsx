import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { LangProvider } from "@/components/lang-provider";
import { getDict } from "@/lib/lang";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

/** Сайтын meta тайлбар нь сонгосон хэлээр (footerAbout-тай ижил) */
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return {
    title: { default: "Vintage Mongolia", template: "%s · Vintage Mongolia" },
    description: t.footerAbout,
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getDict();
  return (
    <html lang={lang} className={`${playfair.variable} ${inter.variable}`}>
      <body className="min-h-screen">
        <LangProvider lang={lang}>
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
