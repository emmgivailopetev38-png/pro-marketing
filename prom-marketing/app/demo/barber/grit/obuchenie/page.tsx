import type { Metadata, Viewport } from "next";
import { display, tekst } from "../shriftove";
import { Sedmici } from "./Sedmici";
import { Probvai } from "./Probvai";
import { Mozhesh } from "./Mozhesh";
import { Poluchavash, Vaprosi, Krai } from "./Dolu";
import st from "./obuchenie.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/**
 * Демо Б за GRIT Barber Studio: „Обучението по AI · 2 месеца“.
 * Лично демо: не влиза в индекса. Единствената цена тук е за обучението.
 */


const PATH = "/demo/barber/grit/obuchenie";
const TITLE = "Обучението по AI за GRIT · 8 седмици · ProMarketing";
const DESCRIPTION = "Какво научаваш всяка седмица и какво излиза готово за GRIT Barber Studio. Примерна програма на обучение по AI.";
const OG_TITLE = "Обучението по AI за GRIT · 8 седмици";
const OG_DESCRIPTION = "Какво научаваш всяка седмица и какво излиза готово за GRIT. Примерна програма.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: { type: "website", locale: "bg_BG", url: PATH, siteName: "ProMarketing", title: OG_TITLE, description: OG_DESCRIPTION },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function ObuchenieGritPage() {
  return (
    <div className={`${st.koren} ${display.variable} ${tekst.variable}`}>
      <header className={st.gore}>
        <div className={`${st.obvivka} ${st.goreVut}`}>
          <span className={`${st.disp} ${st.logo}`}>GRIT</span>
          <a className={st.nazad} href="/demo/barber/grit">← Виж системата GRIT OS</a>
        </div>
      </header>

      <main>
        <section className={st.uvod}>
          <div className={st.obvivka}>
            <DemoDiorama tema="obuchenie" ton="tamno" kade="desktop" className={dk.plava} />
            <p className={st.nad}>За собственика на GRIT Barber Studio · обучение по AI</p>
            <h1 className={`${st.disp} ${st.h1}`}>След 2 месеца AI работи за GRIT, <em>а ти знаеш как.</em></h1>
            <DemoDiorama tema="obuchenie" ton="tamno" kade="telefon" className={dk.podH1} />
            <p className={st.podh1}>Говорихме за обучение по AI. Ето какво учиш всяка седмица и какво излиза готово в GRIT към края ѝ.</p>

            <div className={st.cena}>
              <div className={`${st.disp} ${st.cenaSuma}`}>
                <b>1 000 €</b>
                <span>без ДДС</span>
              </div>
              <p className={st.cenaRed}>8 седмици · само обучението</p>
            </div>
            <p className={st.format}>
              1 среща на живо всяка седмица с Ивайло + задача за GRIT
              <small>Срещите са онлайн. Записите са твои.</small>
            </p>
            <p className={st.bel}>Цената е за обучението. В него правиш сам първите версии, а готовата GRIT OS за двата салона я правим ние, отделно.</p>
            <a className={`${st.btn} ${st.btnR} ${st.skok}`} href="#sedmici">▼ Разгледай 8-те седмици</a>

            <div className={st.chuhme}>
              <h2 className={st.disp}>Това чухме от теб</h2>
              <ul>
                <li>Искаш обучение по AI.</li>
                <li>Искаш да можеш сам. Приятел около теб вече работи с Claude Code.</li>
                <li>Искаш да видиш какво още може AI в барбършопа.</li>
                <li>Обучението е 2 месеца и 1 000 € без ДДС е само за него.</li>
              </ul>
            </div>
          </div>
        </section>

        <Sedmici />
        <Probvai />
        <Mozhesh />
        <Poluchavash />
        <Vaprosi />
        <Krai />
      </main>

      <footer className={st.dolu}>
        <div className={st.obvivka}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</div>
      </footer>
    </div>
  );
}
