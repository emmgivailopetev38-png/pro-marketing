import type { Metadata, Viewport } from "next";
import { LICA } from "@/lib/demo-firma/lica";
import type { Firma } from "@/lib/demo-firma/tipove";

/* Общите метаданни на /demo/firma и /demo/firma/<slug>.
   И двата пътя са noindex и не влизат в картата на сайта. */

export function metadanni(firma: Firma | null, put: string): Metadata {
  const ogTitle = firma ? `${firma.ime} · сутринта с AI` : "Сутринта на фирмата с AI · демо";
  const opisanie = firma
    ? `${LICA[firma.bransh].vid}: отчет в 8:00 и AI, който работи вечерта. Примерни данни.`
    : "Счетоводство, магазин, адвокат: отчет в 8:00 и AI, който работи вечерта. Примерни данни.";
  return {
    title: { absolute: `Демо · ${firma ? firma.ime : "AI автоматизации за фирми"} · ProMarketing` },
    description: opisanie,
    alternates: { canonical: put },
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    openGraph: {
      type: "website",
      locale: "bg_BG",
      url: put,
      siteName: "ProMarketing",
      title: ogTitle,
      description: opisanie,
    },
    twitter: { card: "summary_large_image", title: ogTitle, description: opisanie },
  };
}

export const viewport: Viewport = { themeColor: "#eef1ef", colorScheme: "light" };
