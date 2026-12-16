import type { Metadata, Viewport } from "next";
import { display, tekst } from "./shriftove";
import { serif } from "./_sait/shrift";
import { Stranica } from "./_sait/Stranica";

/**
 * Анонимно демо за хотел: новият сайт с 3D залите, менюто с поръчка и масажите; какво върши AI
 * на компютрите на екипа; AI рецепцията (само примерен разговор, без жив агент). Хотелът е измислен.
 * AI рецепцията отделно: /demo/imoti/hotel/recepcia. Не влиза в индекса.
 */

const TITLE = "Демо · новият сайт на хотела + AI рецепция · ProMarketing";
const DESCRIPTION =
  "Примерен хотел: 3D залите със заявка, менюто с поръчка, масажите. И какво върши AI на компютрите на екипа.";
const OG_TITLE = "Новият сайт на хотела · демо";
const OG_DESCRIPTION = "Влезте в залата от телефона и вижте какво върши AI на компютрите на екипа.";
const URL_PATH = "/demo/imoti/hotel";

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

export default function HotelPanoramaPage() {
  return (
    <div data-hotel="" className={`${display.variable} ${tekst.variable} ${serif.variable}`}>
      <Stranica />
    </div>
  );
}
