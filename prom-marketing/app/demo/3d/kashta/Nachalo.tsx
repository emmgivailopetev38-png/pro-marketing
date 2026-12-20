import type { MouseEvent } from "react";
import { variant as nameriVariant } from "./danni";
import { kvm } from "./format";
import { PLAY } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import type { Proekt } from "./tipove";
import st from "./interior.module.css";

/* Началото на страницата и „Къде се губи времето“: анонимно копие на демо,
   което направихме за фирма за къщи и интериор. Всичко е примерно. */

const CHUHME: { glavno: string; oshte: string }[] = [
  {
    glavno: "След първата идея идват най-много промени.",
    oshte: "Първият проект отнема от няколко часа до няколко дни, а клиентът още не е решил.",
  },
  {
    glavno: "Банята на рендера изглежда двойно по-голяма от истинската.",
    oshte: "Тоалетната, вратата и мивката не са в мащаб и клиентът после се разочарова.",
  },
  {
    glavno: "Клиентът пита колко ще му струва, докато влезе да живее.",
    oshte: "Агентът дава бюджет от–до по марките и цените, които са в системата.",
  },
];

export function Nachalo({
  proekt,
  vlez,
}: {
  proekt: Proekt;
  vlez: (e?: MouseEvent) => void;
}) {
  const v = nameriVariant(proekt.vhod.variant);
  return (
    <>
      {/* 1. Начало */}
      <header id="nachalo" className={`${st.hero} ${st.nePechat}`}>
        <div className={`${st.obvivka} ${st.heroMrezha}`}>
          <div>
            <p className={st.nadzaglavie}>
              <a href="/portfolio#3d" className={st.nazad}>← Всички 3D демота</a>
            </p>
            <p className={st.nadzaglavie}>За строители на къщи, интериорни дизайнери и агенции</p>
            <h1 className={st.h1}>
              Даваш чертежа. Клиентът се разхожда в 3 интериора и знае
              бюджета си.
            </h1>
            <p className={st.podzaglavie}>
              Анонимно копие на демо, което направихме за фирма за къщи и интериор.
              Примерна къща 75 кв. м застроена площ, с веранда. Марките и цените са примерни.
            </p>
            <div className={st.heroButoni}>
              <a
                href="#sistema"
                onClick={vlez}
                className={`${st.btn} ${st.btnGlaven}`}
              >
                {PLAY} Влез в къщата
              </a>
            </div>
            <p className={st.heroPod}>Работи на телефона, направо в браузъра.</p>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> безплатна консултация и безплатно демо по
              твоя чертеж, после тестов период. <a href="/booking">Запиши час</a>
            </p>
          </div>

          <figure className={st.heroList}>
            <PlanSvg
              proekt={proekt}
              zaglavie={`Планът на примерната къща в мащаб, вариант „${v.ime}“`}
            />
            <figcaption className={st.shtampa}>
              <span>
                <small>Проект</small>Примерна къща
              </span>
              <span>
                <small>Площ</small>
                {kvm(proekt.plosht)}
              </span>
              <span>
                <small>Вариант</small>
                {v.ime}
              </span>
              <span>
                <small>Чертал</small>🤖 AI агент · примерно
              </span>
            </figcaption>
          </figure>
        </div>
      </header>

      {/* 2. Къде се губи времето */}
      <section className={`${st.sekcia} ${st.nePechat}`} aria-labelledby="chuhme-z">
        <div className={st.obvivka}>
          <h2 id="chuhme-z" className={st.h2}>
            Къде се губи времето днес
          </h2>
          <ol className={st.chuhme}>
            {CHUHME.map((x) => (
              <li key={x.glavno}>
                <b>{x.glavno}</b> {x.oshte}
              </li>
            ))}
          </ol>
          <p className={st.dreben}>
            Къщата, клиентът, марките и цените в демото са примерни. В
            системата влизат твоите.
          </p>
        </div>
      </section>
    </>
  );
}
