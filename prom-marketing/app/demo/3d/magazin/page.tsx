import type { Metadata, Viewport } from "next";
import { withSocial } from "@/lib/seo/social";
import { IME_MAGAZIN } from "./danni";
import { Vitrina } from "./Vitrina";
import { Kutii } from "./Kutii";
import { Obekti } from "./Obekti";
import { Chat } from "./Chat";
import { Kolichka } from "./Kolichka";
import Link from "next/link";
import st from "./stil.module.css";

/**
 * Анонимно демо за портфолиото: магазин за месо в 3D (витрина, кутии, карта), количка и AI чат.
 * Магазинът, продуктите, цените, часовете и обектите са примерни. Поръчката и чатът са симулация. Не влиза в индекса.
 */

const TITLE = "Магазинът в 3D · демо · ProMarketing";
const DESCRIPTION = "Примерен магазин за месо в 3D: витрина с цените, готови кутии, карта с обектите, количка и AI асистент. Демо от ProMarketing.";
const URL_PATH = "/demo/3d/magazin";
const OG = "/demo/3d-magazin/og.jpg";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL_PATH },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    url: URL_PATH,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: OG, width: 1200, height: 630, alt: "3D витрина на примерен магазин за месо" }],
  },
});

export const viewport: Viewport = { themeColor: "#140c15", colorScheme: "dark" };

export default function Magazin3DPage() {
  return (
    <div className={st.sait} lang="bg">
      <header className={st.lenta}>
        <Link href="/" className={st.lentaLink}>
          ProMarketing
        </Link>
        <span className={st.primerni}>Примерни данни · демо</span>
      </header>

      <main>
        <section className={st.vhod} aria-labelledby="vhod-h">
          <div className={st.vatreshno}>
            <p className={st.znak}>{IME_MAGAZIN} · примерен магазин</p>
            <h1 id="vhod-h" className={st.h1}>
              Магазинът в 3D
            </h1>
            <p className={st.vavod}>
              Така изглежда онлайн магазин за месо, в който клиентът разглежда витрината в 3D, избира готова кутия, вижда обектите на картата и поръчва от телефона. Името, продуктите, цените и
              обектите са примерни.
            </p>
            <div className={st.btnRed}>
              <a href="#vitrina" className={st.btn}>
                Към витрината
              </a>
              <Link href="/booking" className={`${st.btn} ${st.btnPrazen}`}>
                Искам такъв за моя магазин
              </Link>
            </div>
          </div>
        </section>

        <Vitrina />
        <Kutii />
        <Obekti />
        <Chat />

        <section className={st.krai} aria-labelledby="krai-h">
          <div className={st.vatreshno}>
            <h2 id="krai-h" className={st.h2}>
              Искаш такъв магазин за твоята фирма?
            </h2>
            <p className={st.vavod}>Безплатна консултация, безплатно демо с твоите продукти и тестов период. Записваш час и го показваме на живо.</p>
            <Link href="/booking" className={st.btn}>
              Запиши безплатна консултация
            </Link>
          </div>
        </section>
      </main>

      <footer className={st.futar}>
        <p>Демо от ProMarketing. Магазинът, продуктите, цените и обектите са примерни. Поръчката и чатът са симулация: нищо не се изпраща.</p>
        <p>
          🌐 <a href="https://petevai.com">petevai.com</a> · <Link href="/">promarketing.pw</Link>
        </p>
      </footer>

      <Kolichka />
    </div>
  );
}
