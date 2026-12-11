"use client";

import { IZCHAKVANE, OTCHET, OTZIVI, SALONI } from "./danni";
import { useReveal } from "./hooks";
import { Glava, Primerno } from "./obshto";
import { broiSvobodni, sloveSvobodni } from "./sastoyanie";
import type { Grit } from "./useGrit";
import st from "./ekrani.module.css";

/* Краят на водача: сутрешният отчет в 8:00. Числата са от OTCHET и от
   състоянието на демото (часовете, които AI е записал, отзивите, напомнянията). */

const POKAZATELI: { k: keyof (typeof OTCHET.saloni)["dunav"]; ime: string }[] = [
  { k: "chasove", ime: "Часове" },
  { k: "neyavili", ime: "Неявили се" },
  { k: "novi", ime: "Нови клиенти" },
  { k: "otzivi", ime: "Отзиви" },
  { k: "varnati", ime: "Върнати клиенти" },
];
export const STAPKI_OTCHET = POKAZATELI.length + 4;

export function OtchetTyalo({ g, n }: { g: Grit; n: number }) {
  const sbor = (k: (typeof POKAZATELI)[number]["k"]) => SALONI.reduce((a, s) => a + OTCHET.saloni[s.id][k], 0);
  const neotg = OTZIVI.filter((r) => (g.otzivi[r.id] ?? 0) < 2).length;
  const chakashti = IZCHAKVANE.length - (g.izchakvane === 2 ? 1 : 0);
  const nosht = [
    { v: OTCHET.nosht.otgovoreni + (g.chat ? 1 : 0), t: "отговорени съобщения" },
    { v: OTCHET.nosht.aiChasove + g.aiChasove, t: "часа записани от AI" },
    { v: OTCHET.nosht.predadeni + g.predadeni.length, t: "предадени на салона" },
    { v: OTCHET.nosht.napomnyaniya + g.izprateni.length, t: "напомняния за връщане" },
  ];
  return (
    <div className={st.otchet}>
      <table className={st.tablica}>
        <caption>
          Вчера, {OTCHET.den}, по салони <Primerno />
        </caption>
        <thead>
          <tr>
            <th scope="col">Показател</th>
            {SALONI.map((s) => (
              <th key={s.id} scope="col">
                {s.ime}
              </th>
            ))}
            <th scope="col">Общо</th>
          </tr>
        </thead>
        <tbody>
          {POKAZATELI.map((p, i) =>
            n > i ? (
              <tr key={p.k} className={st.redNov}>
                <th scope="row">{p.ime}</th>
                {SALONI.map((s) => (
                  <td key={s.id}>{OTCHET.saloni[s.id][p.k]}</td>
                ))}
                <td>
                  <b>{sbor(p.k)}</b>
                </td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>

      {n > POKAZATELI.length && (
        <div className={`${st.kutia} ${st.redNov}`}>
          <h4 className={st.kutiaZ}>🤖 AI през нощта</h4>
          <div className={st.noshtPloshtki}>
            {nosht.map((x) => (
              <p key={x.t}>
                <b>{x.v}</b>
                <span>{x.t}</span>
              </p>
            ))}
          </div>
        </div>
      )}
      {n > POKAZATELI.length + 1 && (
        <p className={`${st.vnimanie} ${st.redNov}`}>
          <span>🤖 AI · на какво да обърнеш внимание днес</span>
          {neotg > 0
            ? `${neotg === 1 ? "1 отзив чака" : `${neotg} отзива чакат`} отговор. Черновите са готови, а този с 3 звезди иска мениджъра.`
            : "Всички отзиви са отговорени. Мениджърът няма висящи неща."}
        </p>
      )}
      {n > POKAZATELI.length + 2 && (
        <p className={`${st.vnimanie} ${st.redNov}`}>
          <span>🤖 AI · свободните часове днес</span>
          В Dunav има {sloveSvobodni(broiSvobodni(g.grafik, "sry", "dunav"))}, в City Park 3 има {sloveSvobodni(broiSvobodni(g.grafik, "sry", "citypark"))}. В листа за изчакване {chakashti === 1 ? "чака 1 клиент" : `чакат ${chakashti} клиента`}.
        </p>
      )}
      {n >= STAPKI_OTCHET && (
        <p className={`${st.gotovoZaDen} ${st.redNov}`} role="status">
          Готово за деня ✓
        </p>
      )}
    </div>
  );
}

export function EkranOtchet({ g }: { g: Grit }) {
  const r = useReveal(g.ekran === "otchet", STAPKI_OTCHET);
  return (
    <div>
      <Glava ikona="📊" ime="Сутринта в 8:00" zaKogo="ти" ai />
      <p className={st.ekranTekst}>
        Отчетът за вчера идва сам във Viber и се събира от същите данни като останалите екрани. Без оборот и без класация по майстор.
      </p>
      {!r.gotovo ? (
        <button type="button" className={st.btnKraj} onClick={r.kraj}>
          Покажи края ▸
        </button>
      ) : (
        <button type="button" className={st.btnVtori} onClick={r.nov}>
          ⟲ Пусни отчета отново
        </button>
      )}
      <OtchetTyalo g={g} n={r.n} />
      {!r.gotovo && <p className={st.belezhka}>🤖 AI подрежда отчета…</p>}
    </div>
  );
}
