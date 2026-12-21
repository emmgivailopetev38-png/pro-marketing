import type { Metadata, Viewport } from "next";
import { FitnesDemo } from "./FitnesDemo";
import { display, tekst } from "./shriftove";

/**
 * Лична страница „демо“ за собственика на fitnesdobavki.bg и фитнеса на
 * самообслужване в Казанлък: молба със селфи от телефона, одобрение от
 * собственика с един бутон, плащане с карта (симулация), членска карта с QR,
 * вратата и турникетът, вечерен отчет. Всичко е примерно.
 * Лично демо: не влиза в индекса. Линкът се праща от Теодор Стоев.
 */

const TITLE = "Демо за фитнеса в Казанлък · достъп с одобрение от телефона · ProMarketing";
const DESCRIPTION =
  "Новият човек пуска молба със селфи, собственикът натиска „Одобри“, човекът плаща и влиза с QR код. Демо с примерни хора.";
const OG_TITLE = "Фитнесът пуска само одобрените · демо";
const OG_DESCRIPTION = "Молба със селфи, „Одобри“ от телефона и вход с QR код. Примерни хора.";
const URL_PATH = "/demo/fitnes/kazanlak";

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
  themeColor: "#e3e8eb",
  colorScheme: "light",
};

export default function FitnesKazanlakPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <FitnesDemo />
    </div>
  );
}
