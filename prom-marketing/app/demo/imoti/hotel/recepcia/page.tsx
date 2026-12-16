import type { Metadata, Viewport } from "next";
import { RecepciaDemo } from "../RecepciaDemo";
import { display, tekst } from "../shriftove";

/**
 * Анонимно демо „AI рецепция“ за примерен хотел. Без жив разговор: примерният разговор
 * и отчетът в 8:00 са примерни. Не влиза в индекса.
 */

const TITLE = "Демо · AI рецепция за хотел · ProMarketing";
const DESCRIPTION =
  "AI рецепцията отговаря денем и нощем, на езика на госта, и дава запитването на рецепцията готово. Примерен разговор.";
const OG_TITLE = "AI рецепция за хотел · демо";
const OG_DESCRIPTION = "Отговаря денем и нощем, на езика на госта. Примерен разговор.";
const URL_PATH = "/demo/imoti/hotel/recepcia";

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
    <div className={`${display.variable} ${tekst.variable}`}>
      <RecepciaDemo />
    </div>
  );
}
