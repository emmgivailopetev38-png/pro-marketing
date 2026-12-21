import type { Metadata, Viewport } from "next";
import { MilenDemo } from "./MilenDemo";
import { display, tekst } from "./shriftove";

/**
 * Лична страница „демо“ за Милен (домашен патронаж, Стара Загора): AI асистент
 * вдига обажданията, промените сами сменят маршрутите на шофьорите и листа за
 * кухнята, шофьорите отбелязват „Доставено“, в 5:00 идва готовият ден.
 * Всичко е примерно. Лично демо: не влиза в индекса. Линкът се праща от Теодор Стоев.
 */

const TITLE = "Демо за Милен · системата за патронажа · ProMarketing";
const DESCRIPTION =
  "Асистентът вдига обажданията, а всяка промяна сама сменя маршрута на шофьора и бройките за кухнята. Примерен ден с примерни данни.";
const OG_TITLE = "Демо · системата за домашен патронаж";
const OG_DESCRIPTION = "Едно обаждане сменя маршрута на шофьора и бройките за кухнята. Примерен ден.";
const URL = "https://promarketing.pw/demo/patronazh/milen";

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
  themeColor: "#0f4423",
  colorScheme: "light",
};

export default function MilenPatronazhPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <MilenDemo />
    </div>
  );
}
