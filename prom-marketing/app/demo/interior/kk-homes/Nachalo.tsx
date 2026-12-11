import type { MouseEvent } from "react";
import { variant as nameriVariant } from "./danni";
import { kvm } from "./format";
import { KLIENT_URL, PLAY } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import type { Proekt } from "./tipove";
import st from "./interior.module.css";

/* Началото на страницата и „Това чухме от теб“: само двете неща, които
   Ивайло знае от срещата на живо. */

const CHUHME: { glavno: string; oshte: string; vrazka?: boolean }[] = [
  {
    glavno: "Когато правиш апартамент до ключ, сядаш с клиента за цял ден.",
    oshte: "Част от този ден агентът ти го връща.",
  },
  {
    glavno: "С клиента минавате около 50 въпроса.",
    oshte: "Входът за клиента ги поема: клиентът отговаря сам от телефона си.",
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
            <p className={st.nadzaglavie}>За KK Homes · апартаменти до ключ · Пловдив</p>
            <h1 className={st.h1}>
              Клиентът ти вижда апартамента си в 3 варианта в 3D, със сметка, преди да е почнал ремонтът.
            </h1>
            <p className={st.podzaglavie}>
              С Ивайло Петев се видяхте на живо. При теб клиентът отговаря на въпросите от телефона си, а агентът прави 3-те варианта и сметката. Демото е с примерен апартамент.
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
                Вход за клиента: 50-те въпроса от телефона →
              </a>
            </div>
            <p className={st.heroPod}>Работи на телефона, направо в браузъра.</p>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> разговор с Ивайло, да го нагласим по твоите въпроси.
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
            Клиентът, апартаментът, марките и цените в демото са примерни. В
            системата влизат твоите.
          </p>
        </div>
      </section>
    </>
  );
}
