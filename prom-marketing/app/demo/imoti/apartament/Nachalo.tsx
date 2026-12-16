import type { MouseEvent } from "react";
import { variant as nameriVariant } from "./danni";
import { kvm } from "./format";
import { KLIENT_URL, PLAY } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import type { Proekt } from "./tipove";
import st from "./interior.module.css";

/* Началото на страницата и „Къде се спъва продажбата“: двете неща, които спъват продажбата на апартамент. */

const CHUHME: { glavno: string; oshte: string; vrazka?: boolean }[] = [
  {
    glavno: "Купувачът не може да си представи голите стени обзаведени.",
    oshte: "Агентът му ги показва в 3 варианта, със сметка за довършването.",
  },
  {
    glavno: "Купувач, който взима апартамента до ключ, минава около 50 въпроса за довършването.",
    oshte: "Входът за купувача ги поема: той отговаря сам от телефона си.",
    vrazka: true,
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
              <a href="/demo/imoti" className={st.nazad}>← Всички демота</a>
            </p>
            <p className={st.nadzaglavie}>За собственик на сгради · апартаменти до ключ</p>
            <h1 className={st.h1}>
              Купувачът вижда апартамента си обзаведен в 3 варианта в 3D, със сметка, преди да е подписал.
            </h1>
            <p className={st.podzaglavie}>
              Ето как изглежда при собственик като теб. Купувачът отговаря на въпросите от телефона си, а агентът прави 3-те варианта и сметката. Демото е с примерен апартамент.
            </p>
            <div className={st.heroButoni}>
              <a
                href="#sistema"
                onClick={vlez}
                className={`${st.btn} ${st.btnGlaven}`}
              >
                {PLAY} Влез в апартамента в 3D
              </a>
              <a href={KLIENT_URL} className={`${st.btn} ${st.btnVtori}`}>
                Вход за купувача: 50-те въпроса от телефона →
              </a>
            </div>
            <p className={st.heroPod}>Работи на телефона, направо в браузъра.</p>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> разговор с Ивайло, да го нагласим по твоите апартаменти.
            </p>
          </div>

          <figure className={st.heroList}>
            <PlanSvg
              proekt={proekt}
              zaglavie={`Планът на примерния апартамент в мащаб, вариант „${v.ime}“`}
            />
            <figcaption className={st.shtampa}>
              <span>
                <small>Проект</small>3-стаен, до ключ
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

      {/* 2. Къде се спъва продажбата */}
      <section className={`${st.sekcia} ${st.nePechat}`} aria-labelledby="chuhme-z">
        <div className={st.obvivka}>
          <h2 id="chuhme-z" className={st.h2}>
            Къде се спъва продажбата
          </h2>
          <ol className={st.chuhme}>
            {CHUHME.map((x) => (
              <li key={x.glavno}>
                <b>{x.glavno}</b> {x.oshte}
                {x.vrazka ? (
                  <>
                    {" "}
                    <a href={KLIENT_URL}>Отвори входа →</a>
                  </>
                ) : null}
              </li>
            ))}
          </ol>
          <p className={st.dreben}>
            Купувачът, апартаментът, марките и цените в демото са примерни. В
            системата влизат твоите.
          </p>
        </div>
      </section>
    </>
  );
}
