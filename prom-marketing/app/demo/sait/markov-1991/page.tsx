import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { shriftKlasove } from "./shriftove";
import st from "./osnova.module.css";
import { Lenta } from "./Lenta";
import { Vhod } from "./Vhod";
import { Vitrina } from "./Vitrina";
import { Kolichka } from "./Kolichka";
import { DolnaLenta, Futar, Istoriya, Krai, Pekarna, ZaRestoranti } from "./Sekcii";

/**
 * Концепция за новия сайт на „Месарска къща Марков 1991“ (с. Студено буче). Показва се на собственика.
 * Продуктите, цените, часовете и контактите са от markov1991.com към 16.12.2026; отзивите са истински, от Google Карти.
 * Поръчката, формите, чатът и AI телефонът са симулация: нищо не се изпраща. Не влиза в индекса.
 */

const Paketi = dynamic(() => import("./Paketi").then((m) => m.Paketi));
const Otzivi = dynamic(() => import("./Otzivi").then((m) => m.Otzivi));
const Obekti = dynamic(() => import("./Obekti").then((m) => m.Obekti));
const AiTelefon = dynamic(() => import("./AiTelefon").then((m) => m.AiTelefon));
const Karavani = dynamic(() => import("./Karavani").then((m) => m.Karavani));
const Ishleme = dynamic(() => import("./Ishleme").then((m) => m.Ishleme));
const Chat = dynamic(() => import("./Chat").then((m) => m.Chat));

const TITLE = "Концепция за сайт · Марков 1991 · ProMarketing";
const DESCRIPTION =
  "Как може да изглежда новият сайт на Месарска къща Марков 1991: витрината с цените, кутиите, отзивите от Google, обектите и караваните.";
const OG_TITLE = "Марков 1991 · концепция за новия сайт";
const OG_DESCRIPTION = "Влизаш в месарницата от телефона: витрина, кутии, отзиви и карта.";
const URL_PATH = "/demo/sait/markov-1991";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_PATH },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: URL_PATH,
    siteName: "ProMarketing",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
    images: [{ url: "/demo/markov-1991/og.jpg", width: 1200, height: 630, alt: "Магазинът на Марков 1991 отвътре: витрината с месото" }],
  },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION, images: ["/demo/markov-1991/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#140c15", colorScheme: "dark" };

export default function Markov1991Page() {
  return (
    <div className={`${shriftKlasove} ${st.sait}`} lang="bg">
      <Lenta />
      <main>
        <Vhod />
        <Vitrina />
        <Paketi />
        <Otzivi />
        <Obekti />
        <AiTelefon />
        <Karavani />
        <Ishleme />
        <ZaRestoranti />
        <Pekarna />
        <Istoriya />
        <Krai />
      </main>
      <Futar />
      <DolnaLenta />
      <Kolichka />
      <Chat />
    </div>
  );
}
