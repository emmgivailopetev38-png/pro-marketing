import type { Metadata, Viewport } from "next";
import { GostiDemo } from "./GostiDemo";
import { display, tekst } from "./shriftove";

/**
 * Лично демо за собственичка на 2 апартамента под наем (Airbnb и Booking):
 * AI асистент, който отговаря на гостите на техния език, предава на нея само
 * каквото иска нея и праща отчет в 8:00. Всичко е примерно.
 * Не влиза в индекса. Линкът се праща от Георги Мандаджиев.
 */

const TITLE = "Демо за Дияна · асистент за гостите на апартаментите · ProMarketing";
const DESCRIPTION =
  "Гостът пише по всяко време, на своя език. AI асистентът отговаря след секунди и предава на домакинята само важното. Демо с примерни гости.";
const OG_TITLE = "Гостите получават отговор за секунди · демо";
const OG_DESCRIPTION = "AI асистент за апартаменти под наем: на езика на госта, денем и нощем.";
const URL_PATH = "/demo/gosti/diyana";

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
  themeColor: "#f4efe6",
  colorScheme: "light",
};

export default function GostiDiyanaPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <GostiDemo />
    </div>
  );
}
