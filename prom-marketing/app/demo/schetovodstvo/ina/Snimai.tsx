"use client";

import { useState } from "react";
import { SNIMKI, evro, firma } from "./danni";
import { useTiker, type Sistema } from "./obshti";
import st from "./sistema.module.css";

/* „📸 Снимай фактура“: Ина избира една от 3 примерни снимки (нарисувани с CSS),
   полетата се попълват пред очите ѝ и документът влиза във фирмата. */

const T_POLE = 380;
const BROI_POLETA = 5;

type Snimka = (typeof SNIMKI)[number];

function Kartinka({ d, golyama }: { d: Snimka; golyama?: boolean }) {
  const klas = `${st.foto} ${st[`foto_${d.vidSnimka}`]} ${golyama ? st.fotoGolyama : ""}`;
  return (
    <div className={klas} aria-hidden="true">
      <span className={st.fotoGlava}>{d.dostavchik}</span>
      {d.vidSnimka === "belezhka" ? (
        <>
          <span className={st.fotoRed}>ДИЗЕЛ · 31,40 л</span>
          <span className={st.fotoRed}>ДДС Б 20%</span>
          <span className={st.fotoTotal}>ОБЩО {evro(d.osnova + d.dds)}</span>
          <span className={st.fotoMalko}>№ {d.nomer} · {d.data}</span>
        </>
      ) : (
        <>
          <span className={st.fotoMalko}>ФАКТУРА № {d.nomer}</span>
          <span className={st.fotoMalko}>Получател: {firma(d.firma).ime}</span>
          <span className={st.fotoLinii}>
            <span />
            <span />
            <span />
          </span>
          <span className={st.fotoRed}>Основа {evro(d.osnova)}</span>
          <span className={st.fotoRed}>ДДС {evro(d.dds)}</span>
          <span className={st.fotoTotal}>Общо {evro(d.osnova + d.dds)}</span>
        </>
      )}
    </div>
  );
}

export function Snimai({ s }: { s: Sistema }) {
  const [izbrana, setIzbrana] = useState<string | null>(null);
  const [ms, setMs] = useState(0);
  const d = SNIMKI.find((x) => x.id === izbrana) ?? null;
  const veche = d ? s.snimani.includes(d.id) : false;
  const kraj = BROI_POLETA * T_POLE + 300;
  const teche = d !== null && !veche && !s.namaleno && ms < kraj;

  useTiker(teche, (dt) => {
    const novo = ms + dt;
    setMs(novo);
    if (novo >= kraj && d) s.dobaviSnimka(d.id);
  });

  const izberi = (id: string) => {
    setIzbrana(id);
    setMs(0);
    if (s.namaleno) s.dobaviSnimka(id);
  };

  const poleta: [string, string][] = d
    ? [
        ["Доставчик", d.dostavchik],
        ["№ и дата", `${d.nomer} · ${d.data}`],
        ["Данъчна основа", evro(d.osnova)],
        ["ДДС 20 %", evro(d.dds)],
        ["За фирма", firma(d.firma).kratko],
      ]
    : [];
  const gotova = veche || ms >= kraj;

  return (
    <div className={st.snimai} aria-live="polite">
      <p className={st.snimaiZaglavie}>📸 Снимай фактура · избери снимка</p>
      <div className={st.snimaiIzbor}>
        {SNIMKI.map((x) => (
          <button
            key={x.id}
            type="button"
            className={st.snimaiBtn}
            aria-pressed={izbrana === x.id}
            onClick={() => izberi(x.id)}
          >
            <Kartinka d={x} />
            <span>{x.etiket}</span>
          </button>
        ))}
      </div>
      {d ? (
        <div className={st.snimaiRezultat}>
          <Kartinka d={d} golyama />
          <div>
            <dl className={st.poleta}>
              {poleta.map(([k, v], i) => {
                const vidimo = gotova || ms >= i * T_POLE;
                return (
                  <div key={k} className={vidimo ? st.poleVidimo : st.poleSkrito}>
                    <dt>{k}</dt>
                    <dd>{vidimo ? v : "…"}</dd>
                  </div>
                );
              })}
            </dl>
            <p className={gotova ? st.snimaiGotovo : st.snimaiChete}>
              {gotova
                ? s.samSi
                  ? `Въведено ✓ в ${firma(d.firma).kratko}`
                  : `Готово за ${firma(d.firma).kratko}. Чака твоето ✓`
                : "Чета снимката…"}
            </p>
          </div>
        </div>
      ) : (
        <p className={st.malko}>На телефона е същото: снимаш и пращаш. AI си я взима оттам.</p>
      )}
    </div>
  );
}
