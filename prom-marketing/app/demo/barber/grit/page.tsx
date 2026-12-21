import type { Metadata, Viewport } from "next";
import { GritDemo } from "./GritDemo";
import { display, tekst } from "./shriftove";

/**
 * Лична страница „демо“ за GRIT Barber Studio (Пловдив): примерна система
 * „GRIT OS“ за целия барбършоп с AI (рецепционист, график, връщане на клиенти,
 * отзиви, клуб, Академия, съдържание и сутрешен отчет). Всичко е примерно.
 * Лично демо: не влиза в индекса.
 */

const TITLE = "GRIT OS · примерна система с AI за GRIT Barber Studio · ProMarketing";
const DESCRIPTION =
  "Примерна система с AI за целия барбършоп: AI рецепционист, график, връщане на клиенти и отчет в 8:00. Всичко е примерно.";
const OG_TITLE = "GRIT OS · AI за целия барбършоп · демо";
const OG_DESCRIPTION = "AI рецепционист, график и отчет в 8:00. Примерна система за GRIT Barber Studio.";
const URL_PATH = "/demo/barber/grit";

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
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export default function GritPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <GritDemo />
    </div>
  );
}
