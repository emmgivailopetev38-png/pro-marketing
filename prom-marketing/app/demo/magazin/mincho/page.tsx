import type { Metadata, Viewport } from "next";
import { MinchoDemo } from "./MinchoDemo";
import { display, tekst } from "./shriftove";

/**
 * Лично демо за собственика на fitnesdobavki.bg (онлайн магазин за добавки):
 * таблото „Откъде дойдоха поръчките“, SEO текстове с „Одобри“, видео от снимката
 * на продукта и отчетът в понеделник в 8:00. Всички числа са примерни.
 * Лично демо: не влиза в индекса. Линкът се праща от Теодор Стоев.
 */

const TITLE = "Демо за Минчо · табло за магазина, SEO и видеа · ProMarketing";
const DESCRIPTION =
  "Едно табло показва откъде дойде всяка поръчка и колко се върна от рекламата. SEO текстовете и видеата чакат само „Одобри“. Примерни числа.";
const OG_TITLE = "Откъде дойдоха поръчките · демо за магазин";
const OG_DESCRIPTION = "Всяка поръчка с източника си. Колко се върна от всеки 10 € реклама.";
const URL_PATH = "/demo/magazin/mincho";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_PATH },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: URL_PATH,
    siteName: "ProMarketing",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#f3efe6",
  colorScheme: "light",
};

export default function MinchoMagazinPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <MinchoDemo />
    </div>
  );
}
