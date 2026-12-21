import type { Metadata, Viewport } from "next";
import { ParkDemo } from "../ParkDemo";
import { display, tekst } from "../shriftove";

/**
 * Лично демо за управителката на Парк Хотел Пловдив: AI рецепция на телефона на хотела.
 * Живият разговор е истински ElevenLabs агент (публичен, allowlist за promarketing.pw);
 * примерният разговор и отчетът в 8:00 са примерни. Не влиза в индекса.
 */

const TITLE = "Демо за Ваня · AI рецепция · ProMarketing";
const DESCRIPTION =
  "Говорете с AI рецепцията с едно натискане. Отговаря денем и нощем, на езика на госта, и дава запитването на рецепцията готово.";
const OG_TITLE = "AI рецепция за хотел · демо";
const OG_DESCRIPTION = "Говорете с AI рецепцията с едно натискане. Отговаря денем и нощем, на езика на госта.";
const URL_PATH = "/demo/hotel/park-plovdiv/recepcia";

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
  themeColor: "#12392c",
  colorScheme: "light",
};

export default function ParkPlovdivPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <ParkDemo />
    </div>
  );
}
