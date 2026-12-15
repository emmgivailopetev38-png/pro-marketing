import type { Metadata, Viewport } from "next";
import { ErikDemo } from "./ErikDemo";
import { display, tekst } from "./shriftove";

/**
 * Лична страница „демо“ за Ерик (рекламна агенция и вътрешни ремонти):
 * маркетинг асистент за двата бизнеса. Папка със снимки → подредена седмица
 * → съобщения → реклама → отчет в понеделник. Всичко е примерно.
 * Лично демо: не влиза в индекса. Линкът се праща от Теодор Стоев.
 */

const TITLE = "Демо за Ерик · маркетинг асистент · ProMarketing";
const DESCRIPTION =
  "Пускаш снимките от обекта и седмицата във Facebook е подредена: постове, сторита, съобщения, реклама и отчет в понеделник. Демо с примерни данни.";
const OG_TITLE = "Маркетинг асистент за 2 бизнеса · демо";
const OG_DESCRIPTION = "Пускаш снимките от обекта и седмицата във Facebook е подредена. Примерна седмица.";
const URL = "https://promarketing.pw/demo/marketing/erik";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: URL,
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
  themeColor: "#f5f1e8",
  colorScheme: "light",
};

export default function ErikMarketingPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <ErikDemo />
    </div>
  );
}
