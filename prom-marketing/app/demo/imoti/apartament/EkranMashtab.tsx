"use client";

import { BANI } from "./danni";
import { chislo } from "./format";
import { Otmetka, type Demo } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import st from "./interior.module.css";

/* „Мащаб“: планът от същите числа, изборът на размер на банята и проверката,
   която агентът прави, преди да покаже банята. Числата идват от proekt. */

export function EkranMashtab({ d }: { d: Demo }) {
  const banya = BANI.find((b) => b.id === d.vhod.banya) ?? BANI[0];
  const banyaR = d.proekt.stai.find((s) => s.id === "banya")?.r;
  const izrez = banyaR
    ? {
        x0: banyaR.x0 - 0.55,
        y0: banyaR.y0 - 0.55,
        x1: banyaR.x1 + 0.55,
        y1: banyaR.y1 + 0.45,
      }
    : undefined;

  const vizhV3d = () => {
    d.setRazmeri(true);
    d.letiDo("banya");
    d.zapochni3d();
    d.idi("3d");
  };

  return (
    <div className={st.mashtab}>
      <div className={st.mashtabPlanove}>
        <figure className={st.list}>
          <PlanSvg
            proekt={d.proekt}
            zaglavie={`План на апартамента в мащаб, ${chislo(d.proekt.plosht)} кв. м, с размерите по стените`}
            razmeri
            akcent="banya"
          />
          <figcaption>Целият апартамент. Планът и 3D-то са от едни и същи числа.</figcaption>
        </figure>
        {izrez ? (
          <figure className={st.list}>
            <PlanSvg
              proekt={d.proekt}
              zaglavie={`Банята отблизо, ${chislo(banya.sh)} на ${chislo(banya.d)} м, с размерите на вратата, тоалетната, мивката и душа`}
              izrez={izrez}
              razmeri
              grupaKoti="banya"
              etiketi
              nadpisi={false}
            />
            <figcaption>Банята отблизо, с всеки предмет в истинския му размер.</figcaption>
          </figure>
        ) : null}
      </div>

      <div className={st.mashtabStrana}>
        <fieldset className={st.izbor}>
          <legend>Размер на банята</legend>
          <div className={st.baniButoni}>
            {BANI.map((b) => (
              <button
                key={b.id}
                type="button"
                className={st.izborBtn}
                aria-pressed={d.vhod.banya === b.id}
                onClick={() => d.promeni({ banya: b.id })}
              >
                <b>
                  {chislo(b.sh)} × {chislo(b.d)} м
                </b>
                {b.belezhka ? <span>{b.belezhka}</span> : null}
              </button>
            ))}
          </div>
          <p className={st.agentRed} aria-live="polite">
            <span>Агентът смени:</span> {d.proekt.belezhki.banya}
          </p>
        </fieldset>

        <section className={st.proverka} aria-labelledby="proverka-z">
          <h4 id="proverka-z">
            Проверка на мащаба · баня {chislo(banya.sh)} × {chislo(banya.d)} м
          </h4>
          <ul aria-live="polite">
            {d.proekt.proverki.map((p) => (
              <li key={p.id} data-ok={p.ok ? "1" : "0"}>
                <span className={st.proverkaZnak} aria-hidden="true">
                  {p.ok ? <Otmetka /> : "!"}
                </span>
                <span>
                  {p.tekst}
                  {p.podrobno ? <small>{p.podrobno}</small> : null}
                </span>
                <span className={st.skrito}>{p.ok ? ", наред" : ", за поправка"}</span>
              </li>
            ))}
          </ul>
          {d.proekt.popravki.length > 0 ? (
            <div className={st.popravka}>
              <p className={st.popravkaZ}>Хваната грешка</p>
              {d.proekt.popravki.map((p) => (
                <p key={p.tekst}>{p.tekst}</p>
              ))}
            </div>
          ) : null}
        </section>

        <button
          type="button"
          className={`${st.btn} ${st.btnVtori}`}
          onClick={vizhV3d}
        >
          📏 Виж банята в 3D с размерите
        </button>
      </div>
    </div>
  );
}
