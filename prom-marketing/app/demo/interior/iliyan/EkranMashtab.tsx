"use client";

import { MIVKI } from "./danni";
import { kvm } from "./format";
import { Otmetka, type Demo } from "./obshti";
import { PlanSvg } from "./PlanSvg";
import st from "./interior.module.css";

/* „Мащаб“: планът по чертежа, изборът на мивка в банята и проверката,
   която агентът прави, преди да покаже банята. Числата идват от proekt. */

export function EkranMashtab({ d }: { d: Demo }) {
  const banya = d.proekt.stai.find((s) => s.id === "banya");
  const banyaR = banya
    ? banya.chasti.reduce((a, c) => ({ x0: Math.min(a.x0, c.x0), y0: Math.min(a.y0, c.y0), x1: Math.max(a.x1, c.x1), y1: Math.max(a.y1, c.y1) }))
    : undefined;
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
            zaglavie={`План по твоя чертеж, в мащаб, ${kvm(d.proekt.plosht)} полезна площ и веранда, с размерите`}
            razmeri
            akcent="banya"
          />
          <figcaption>Цялата къща по чертежа ти. Размерите са светли, между стените. Планът и 3D-то са от едни и същи числа.</figcaption>
        </figure>
        {izrez ? (
          <figure className={st.list}>
            <PlanSvg
              proekt={d.proekt}
              zaglavie={`Банята отблизо, ${kvm(banya?.plosht ?? 0)}, с размерите на вратата, тоалетната, мивката и душа`}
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
          <legend>Мивка в банята</legend>
          <div className={st.baniButoni}>
            {MIVKI.map((m) => (
              <button
                key={m.id}
                type="button"
                className={st.izborBtn}
                aria-pressed={d.vhod.mivka === m.id}
                onClick={() => d.promeni({ mivka: m.id })}
              >
                <b>{m.id} см</b>
                <span>{m.id === "80" ? "пробвай я" : m.id === "60" ? "стандартна" : "по-малка"}</span>
              </button>
            ))}
          </div>
          <p className={st.agentRed} aria-live="polite">
            <span>Агентът смени:</span> {d.proekt.belezhki.banya}
          </p>
        </fieldset>

        <section className={st.proverka} aria-labelledby="proverka-z">
          <h4 id="proverka-z">
            Проверка на мащаба · баня {kvm(banya?.plosht ?? 0)}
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
