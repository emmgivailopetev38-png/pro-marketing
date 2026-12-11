import type { MouseEvent } from "react";
import { variant as nameriVariant } from "./danni";
import { kvm } from "./format";
import { PLAY } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import type { Proekt } from "./tipove";
import st from "./interior.module.css";

/* Началото на страницата и „Това чухме от теб“ (с неговите думи, по реда,
   в който ги каза най-силно). */

const CHUHME: { glavno: string; oshte: string }[] = [
  {
    glavno: "„Първата идея отнема най-много време. След нея идват най-много промени.“",
    oshte: "Според обекта: от няколко часа до около седмица.",
  },
  {
    glavno: "Мащабът: „Давам му банята 3 на 2, а тя излиза като 5 на 6.“",
    oshte: "Тоалетната, вратата и мивката също не са в мащаб.",
  },
  {
    glavno: "Само вашите марки за плоскости, бои, плочки и смесители.",
    oshte: "Новите колекции, които още не са на сайта на марката, ги добавяте вие.",
  },
  {
    glavno: "Въпросник „като лексикон“.",
    oshte:
      "Колко души сте, имате ли домашни любимци, вечеряте ли заедно или по-често навън, идват ли често гости.",
  },
  {
    glavno: "За клиента на брокера: колко ще му струва, докато влезе да живее.",
    oshte:
      "„Бюджетът ти с този дизайн е от до.“ И малко по-точно, „с цел да не заблудим някой човек без да искаме“.",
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
            <p className={st.nadzaglavie}>За Илиян · дървени къщи и интериор</p>
            <h1 className={st.h1}>
              Даваш размерите. Клиентът се разхожда в 3 интериора и знае
              бюджета си.
            </h1>
            <p className={st.podzaglavie}>
              С Георги Мандаджиев се чухте в петък. Ето как изглежда агентът
              за интериор с примерен апартамент.
            </p>
            <div className={st.heroButoni}>
              <a
                href="#sistema"
                onClick={vlez}
                className={`${st.btn} ${st.btnGlaven}`}
              >
                {PLAY} Влез в апартамента
              </a>
            </div>
            <p className={st.heroPod}>Работи на телефона, направо в браузъра.</p>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> петък, 18.12, 13:00. Разглеждаме го
              заедно с Георги.
            </p>
          </div>

          <figure className={st.heroList}>
            <PlanSvg
              proekt={proekt}
              zaglavie={`Планът на примерния апартамент в мащаб, вариант „${v.ime}“`}
            />
            <figcaption className={st.shtampa}>
              <span>
                <small>Проект</small>3-стаен, стар строеж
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

      {/* 2. Това чухме от теб */}
      <section className={`${st.sekcia} ${st.nePechat}`} aria-labelledby="chuhme-z">
        <div className={st.obvivka}>
          <h2 id="chuhme-z" className={st.h2}>
            Това чухме от теб
          </h2>
          <ol className={st.chuhme}>
            {CHUHME.map((x) => (
              <li key={x.glavno}>
                <b>{x.glavno}</b> {x.oshte}
              </li>
            ))}
          </ol>
          <p className={st.dreben}>
            Клиентът, апартаментът, марките и цените в демото са примерни. В
            системата влизат твоите.
          </p>
        </div>
      </section>
    </>
  );
}
