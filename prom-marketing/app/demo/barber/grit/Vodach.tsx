"use client";

import { VODACH } from "./danni";
import type { Grit } from "./useGrit";
import st from "./grit.module.css";

/* Водачът „Следваща стъпка“: права пътека от 6 стъпки. Номерата са бутони
   (свобода да скачаш), видените стъпки получават ✓. */

export function Vodach({ g, kamKraya }: { g: Grit; kamKraya: () => void }) {
  const stapka = VODACH.findIndex((s) => s.ekran === g.ekran);
  const vanShtastie = stapka < 0;
  const tek = vanShtastie ? 0 : stapka;
  const sled = VODACH[tek + 1];
  const vidyana = (i: number) => g.vidyani.includes(VODACH[i].ekran);
  const sledvashtaNevidyana = VODACH.findIndex((s) => !g.vidyani.includes(s.ekran));

  return (
    <footer className={st.vodach}>
      <p className={st.vodachTekst}>
        {vanShtastie ? <>Модул извън водача. Разгледай го колкото искаш.</> : <>Сега: {VODACH[tek].ime}</>}
      </p>
      <ol className={st.stapki}>
        {VODACH.map((s, i) => (
          <li key={s.ekran}>
            <button
              type="button"
              className={`${st.stapkaBtn} ${i === stapka ? st.stapkaAktivna : ""} ${vidyana(i) ? st.stapkaVidyana : ""}`}
              aria-current={i === stapka ? "step" : undefined}
              aria-label={`Стъпка ${i + 1}: ${s.ime}${vidyana(i) ? ", видяна" : ""}`}
              onClick={() => g.otvori(s.ekran)}
            >
              {i + 1}
              {vidyana(i) && i !== stapka ? " ✓" : ""}
            </button>
          </li>
        ))}
      </ol>
      <div className={st.vodachBtns}>
        <button
          type="button"
          className={st.btnNazad}
          disabled={vanShtastie || tek === 0}
          onClick={() => g.otvori(VODACH[Math.max(0, tek - 1)].ekran)}
          aria-label="Предишна стъпка"
        >
          ←
        </button>
        {vanShtastie ? (
          <button
            type="button"
            className={st.btnNapred}
            onClick={() => g.otvori(VODACH[Math.max(0, sledvashtaNevidyana)].ekran)}
          >
            Към водача →
          </button>
        ) : sled ? (
          <button type="button" className={st.btnNapred} onClick={() => g.otvori(sled.ekran)}>
            <small>
              Стъпка {tek + 1} от {VODACH.length}
            </small>
            Следваща стъпка →
          </button>
        ) : (
          <button type="button" className={st.btnNapred} onClick={kamKraya}>
            <small>
              Стъпка {tek + 1} от {VODACH.length}
            </small>
            Виж какво получаваш ↓
          </button>
        )}
      </div>
    </footer>
  );
}
