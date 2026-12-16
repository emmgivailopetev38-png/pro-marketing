import type { Metadata, Viewport } from "next";
import { shriftKlasove } from "../shriftove";
import st from "./analiz.module.css";
import { Gore, Dobre, Vazmozhnosti, GoogleSkrinshoti } from "./Chast1";
import { Konkurencia, Svetovni, KadeAi, NoviyatSait, PoKasno, Dolu } from "./Chast2";

/**
 * Анализ на сегашния сайт на Марков 1991 и на конкурентите. Наш документ за Жоро (собственика).
 * Числата са от измерване на 16.12.2026, от Google Карти и от konkurenti.json. Не влиза в индекса.
 */

const TITLE = "Анализ на сайта и конкурентите · Марков 1991 · ProMarketing";
const DESCRIPTION = "Какво вече работи на markov1991.com, къде е голямата възможност и какво правят 10 месарници в България и 8 в света.";
const OG_TITLE = "Марков 1991 · анализ на сайта";
const OG_DESCRIPTION = "234 отзива в Google, 10 конкуренти и какво носи новият сайт.";
const URL_PATH = "/demo/sait/markov-1991/analiz";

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
    images: [{ url: "/demo/markov-1991/og-analiz.jpg", width: 1200, height: 630, alt: "Сушено месо на Марков 1991 и надпис Анализ на сайта и конкурентите" }],
  },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION, images: ["/demo/markov-1991/og-analiz.jpg"] },
};

export const viewport: Viewport = { themeColor: "#efe2c6", colorScheme: "light" };

export default function Markov1991Analiz() {
  return (
    <div className={`${shriftKlasove} ${st.dok}`} lang="bg">
      <main>
        <Gore />
        <Dobre />
        <Vazmozhnosti />
        <GoogleSkrinshoti />
        <Konkurencia />
        <Svetovni />
        <KadeAi />
        <NoviyatSait />
        <PoKasno />
      </main>
      <Dolu />
    </div>
  );
}
