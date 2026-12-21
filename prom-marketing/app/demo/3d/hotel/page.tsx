import type { Metadata, Viewport } from "next";
import { display, tekst } from "../../imoti/hotel/shriftove";
import { serif } from "../../imoti/hotel/_sait/shrift";
import sait from "../../imoti/hotel/_sait/sait.module.css";
import { HotelZali } from "./HotelZali";
import st from "./stil.module.css";

/**
 * Анонимно демо „Хотелът в 3D“: залите на примерен хотел в 3D. Гостът избира зала, подредба,
 * брой гости и екстри, влиза в залата и праща запитване (симулация). Копие на 3D-то, което
 * направихме за хотел, без нищо от него: имената, площите и капацитетите са примерни.
 * Целият примерен хотел (сайт + AI рецепция) е на /demo/imoti/hotel. Не влиза в индекса.
 */

const TITLE = "Хотелът в 3D · демо · ProMarketing";
const DESCRIPTION =
  "Примерен хотел: гостът влиза в залата в 3D, избира подредба и брой гости и праща запитване. Демо от ProMarketing.";
const URL_PATH = "/demo/3d/hotel";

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
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/portfolio/3d/hotel.jpg", width: 1200, height: 750, alt: "3D зала на примерен хотел" }],
  },
};

export const viewport: Viewport = { themeColor: "#3a2417", colorScheme: "light" };

export default function Hotel3DPage() {
  return (
    <div data-hotel="" className={`${display.variable} ${tekst.variable} ${serif.variable}`}>
      <div className={sait.sait}>
        <div className={st.lenta}>
          <a href="/portfolio#3d">← Всички 3D демота</a>
          <span className={st.znachka}>Анонимно демо · примерни данни</span>
        </div>

        <header className={st.uvod}>
          <h1>Хотелът в 3D: залите се разглеждат от телефона</h1>
          <p>
            Избира зала, подредба и брой гости и вижда залата в 3D от телефона. После праща запитване
            с всичко избрано. Това е анонимно копие на демо, което направихме за хотел. Хотелът,
            залите и капацитетите са примерни.
          </p>
        </header>

        <HotelZali />

        <section className={st.krai} aria-labelledby="krai-z">
          <div className={st.kraiVatre}>
            <h2 id="krai-z">Искаш същото за твоя хотел или зала?</h2>
            <p>
              Безплатна консултация и безплатно демо с твоите зали. После тестов период, преди да решиш.
            </p>
            <div className={st.butoni}>
              <a className={st.btnGlaven} href="/booking">
                📅 Запиши безплатна консултация
              </a>
              <a className={st.btnVtori} href="/demo/imoti/hotel">
                Целият примерен хотел с AI рецепцията
              </a>
            </div>
            <p className={st.dreben}>Запитването в демото е симулация, нищо не се праща.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
