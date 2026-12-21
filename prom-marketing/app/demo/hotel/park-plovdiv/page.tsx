import type { Metadata, Viewport } from "next";
import { display, tekst } from "./shriftove";
import { serif } from "./_sait/shrift";
import { Stranica } from "./_sait/Stranica";

/**
 * Лично демо за Ваня, управител на Парк Хотел Пловдив (срещата с Ивайло, 16.12.2026):
 * новият сайт с 3D залите, менюто с поръчка и масажите; какво ще върши AI на компютрите на екипа;
 * AI рецепцията (истински ElevenLabs агент); предложението с цените, казани от Ивайло.
 * Старата страница с AI рецепцията е на /demo/hotel/park-plovdiv/recepcia. Не влиза в индекса.
 */

const TITLE = "Демо за Ваня · Новият сайт + AI рецепция · ProMarketing";
const DESCRIPTION =
  "Новият сайт на Парк Хотел Пловдив: 3D залите със заявка, менюто на „Лаута“ с поръчка, масажите. И какво ще върши AI на компютрите на екипа.";
const OG_TITLE = "Новият сайт на Парк Хотел Пловдив · демо";
const OG_DESCRIPTION = "Влезте в зала Пълдин от телефона и вижте какво ще върши AI на компютрите на екипа.";
const URL_PATH = "/demo/hotel/park-plovdiv";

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
    <div data-park="" className={`${display.variable} ${tekst.variable} ${serif.variable}`}>
      <Stranica />
    </div>
  );
}
