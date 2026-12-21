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
    glavno: "Чертежът на къщата, който прати: план кота ±0,00 от 11.12.2026.",
    oshte: "Демото е построено по него, със 7-те помещения и верандата.",
  },
  {
    glavno: "„Винаги след първата идея са най-много промените.“",
    oshte: "Първото време за проекта е трудоемко: от няколко часа до няколко дни.",
  },
  {
    glavno: "Мащабът: давам му баня 3 на 2, а тя „изглежда, че е 5 на 6“.",
    oshte: "Тоалетната, вратата и мивката също не са в мащаб.",
  },
  {
    glavno: "Твоите марки: Egger и Kronospan, Keros, Леко и Tikkurila, Blum и още 10.",
    oshte:
      "„Където са две опции са две отделни марки за среден и по-висок клас.“ Новите колекции, които още не са на сайта на марката, ги добавяш ти.",
  },
  {
    glavno: "Таблата SFERA, които прати, и рендерите за мерка на качеството.",
    oshte:
      "Рендерите са матови, с истински фуги и осветени ниши. Нивата са твоите: Essential, Premium, Signature. Вариантът „Organic Modern“ е сглобен по таблото ти STYLE 06.",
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
              Даваш чертежа. Клиентът се разхожда в 3 интериора и знае
              бюджета си.
            </h1>
            <p className={st.podzaglavie}>
              С Георги Мандаджиев се чухте в петък. Това е агентът за интериор,
              с къщата от твоя чертеж: 75 кв. м застроена площ, план кота ±0,00 от 11.12.2026.
              Вътре са и твоите марки и форматът на таблата SFERA.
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
              <b>Следващата стъпка:</b> петък, 18.12, 13:00. Разглеждаме го
              заедно с Георги.
            </p>
          </div>

          <figure className={st.heroList}>
            <PlanSvg
              proekt={proekt}
              zaglavie={`Планът по твоя чертеж в мащаб, вариант „${v.ime}“`}
            />
            <figcaption className={st.shtampa}>
              <span>
                <small>Проект</small>Къща по твоя чертеж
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
            Това чухме от теб и това прати
          </h2>
          <ol className={st.chuhme}>
            {CHUHME.map((x) => (
              <li key={x.glavno}>
                <b>{x.glavno}</b> {x.oshte}
              </li>
            ))}
          </ol>
          <p className={st.dreben}>
            Планът и площите са от твоя чертеж. Клиентът в демото и цените са
            примерни. Марките са твоите. В системата влизат и твоите цени.
          </p>
        </div>
      </section>
    </>
  );
}
