"use client";

import { useRef } from "react";
import { BANI, VARIANTI, variant as nameriVariant } from "./danni";
import { chislo } from "./format";
import { PLAY, STAPKI, type Demo } from "./obshti";
import st from "./interior.module.css";

/* Водачът „Следваща стъпка“: права пътека от 7 стъпки. Точките отгоре дават
   свобода да скочиш където искаш; видените стъпки получават ✓. На телефон
   картата се плъзга наляво и надясно. */

type Props = {
  d: Demo;
  stapka: number;
  vidyani: number[];
  kamStapka: (i: number) => void;
  kamKraya: () => void;
};

export function Vodach({ d, stapka, vidyani, kamStapka, kamKraya }: Props) {
  const nachalo = useRef<number | null>(null);
  const b = BANI.find((x) => x.id === d.vhod.banya) ?? BANI[0];
  const s = {
    ...STAPKI[stapka],
    tekst: STAPKI[stapka].tekst.replace("{banya}", `${chislo(b.sh)} × ${chislo(b.d)}`),
  };
  const sled = STAPKI[stapka + 1];

  const sledvashtVariant =
    VARIANTI[(VARIANTI.findIndex((x) => x.id === d.vhod.variant) + 1) % VARIANTI.length];

  let deistvie: { tekst: string; pri: () => void } | null = null;
  if (stapka === 0 && d.status === "chaka") {
    deistvie = { tekst: `${PLAY} Влез в апартамента`, pri: d.zapochni3d };
  } else if (stapka === 1) {
    deistvie = {
      tekst: `Смени на „${sledvashtVariant.ime}“`,
      pri: () => d.promeni({ variant: sledvashtVariant.id }),
    };
  } else if (stapka === 3 && d.vhod.gotvene !== "vseki_den") {
    deistvie = {
      tekst: "Отговори „Всеки ден“",
      pri: () => d.promeni({ gotvene: "vseki_den" }),
    };
  }

  return (
    <div
      className={st.vodach}
      onTouchStart={(e) => {
        nachalo.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const x0 = nachalo.current;
        nachalo.current = null;
        const x1 = e.changedTouches[0]?.clientX;
        if (x0 === null || x1 === undefined) return;
        const dx = x1 - x0;
        if (dx < -60 && sled) kamStapka(stapka + 1);
        if (dx > 60 && stapka > 0) kamStapka(stapka - 1);
      }}
    >
      <div className={st.vodachGlava}>
        <p className={st.vodachBroi}>
          Стъпка {stapka + 1} от {STAPKI.length}
        </p>
        <ol className={st.vodachTochki} aria-label="Стъпките на демото">
          {STAPKI.map((x, i) => {
            const vidyana = vidyani.includes(i) && i !== stapka;
            return (
              <li key={x.ime}>
                <button
                  type="button"
                  aria-current={i === stapka ? "step" : undefined}
                  data-vidyana={vidyana ? "1" : undefined}
                  aria-label={`Стъпка ${i + 1}: ${x.ime}${vidyana ? ", видяна" : ""}`}
                  onClick={() => kamStapka(i)}
                >
                  {vidyana ? "✓" : i + 1}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <p className={st.vodachZ}>{s.ime}</p>
      <p className={st.vodachTekst}>
        {stapka === 1
          ? `${s.tekst} Сега е „${nameriVariant(d.vhod.variant).ime}“.`
          : s.tekst}
      </p>

      <div className={st.vodachButoni}>
        {deistvie ? (
          <button
            type="button"
            className={`${st.btn} ${st.btnGlaven}`}
            onClick={deistvie.pri}
          >
            {deistvie.tekst}
          </button>
        ) : null}
        {sled ? (
          <button
            type="button"
            className={`${st.btn} ${deistvie ? st.btnVtori : st.btnGlaven}`}
            onClick={() => kamStapka(stapka + 1)}
          >
            Напред: {sled.ime}
          </button>
        ) : (
          <button
            type="button"
            className={`${st.btn} ${d.klientGotovo ? st.btnGlaven : st.btnVtori}`}
            onClick={kamKraya}
          >
            Към обобщението
          </button>
        )}
        {stapka > 0 ? (
          <button
            type="button"
            className={`${st.btn} ${st.btnTih} ${st.btnMalak}`}
            onClick={() => kamStapka(stapka - 1)}
          >
            Назад
          </button>
        ) : null}
      </div>
    </div>
  );
}
