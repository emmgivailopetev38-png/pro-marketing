"use client";

import { useState } from "react";
import {
  KATEGORII,
  MARKI,
  PRODUKTI,
  variant as nameriVariant,
  type Kategoria,
  type MarkaId,
  type Variant,
} from "./danni";
import { broiDuma, type Demo } from "./obshti";
import type { Vhod } from "./tipove";
import st from "./interior.module.css";

/* „Марки“: каталогът с отметки. Махнатата марка влиза във vhod.bezMarki и
   агентът сменя продуктите ѝ с друга разрешена марка. Марка, без която
   вариантът остава без продукт, не може да се махне: казваме защо. */

function slotove(v: Variant, kuche: Vhod["kuche"]) {
  return [
    { ime: "пода", ids: [kuche === "da" ? v.podVinil : v.podDarvo] },
    { ime: "боята на стените", ids: [v.boyaStena] },
    { ime: "стената зад леглото", ids: [v.akcent] },
    { ime: "долните фронтове", ids: [v.frontDolen] },
    { ime: "горните фронтове", ids: [v.frontGoren] },
    { ime: "корпусите", ids: v.korpus },
    { ime: "мебелите", ids: v.dekorMebeli },
    { ime: "плота", ids: [v.plot] },
    { ime: "плочките по стените", ids: v.plochkiStena },
    { ime: "плочките на пода", ids: v.plochkiPod },
    { ime: "смесителя на мивката", ids: [v.smesitelMivka] },
    { ime: "душа", ids: [v.smesitelDush] },
    { ime: "смесителя в кухнята", ids: [v.smesitelKuhnya] },
    { ime: "тоалетната", ids: [v.ramkaWc] },
    { ime: "вратите", ids: [v.vrata] },
  ];
}

function imeKategoria(k: Kategoria): string {
  return (KATEGORII as Partial<Record<string, string>>)[k] ?? k;
}

function zashtoOstava(m: MarkaId, vhod: Vhod): string | null {
  const bez = new Set<MarkaId>([...vhod.bezMarki, m]);
  const v = nameriVariant(vhod.variant);
  for (const s of slotove(v, vhod.kuche)) {
    const ima = s.ids.some((id) => {
      const p = PRODUKTI.find((x) => x.id === id);
      return p ? !bez.has(p.marka) : false;
    });
    if (!ima) {
      return `Тази марка трябва за ${s.ime} във вариант „${v.ime}“. Друга марка за това няма в списъка.`;
    }
  }
  const kat = MARKI.find((x) => x.id === m)?.kategoria;
  if (kat && !MARKI.some((x) => x.kategoria === kat && !bez.has(x.id))) {
    return `Това е последната марка за „${imeKategoria(kat).toLocaleLowerCase("bg")}“ в списъка.`;
  }
  return null;
}

export function EkranMarki({ d }: { d: Demo }) {
  const [prichina, setPrichina] = useState<{ m: MarkaId; tekst: string } | null>(null);
  const kategorii = [...new Set(MARKI.map((m) => m.kategoria))];

  const smeni = (m: MarkaId, vkluchena: boolean) => {
    if (!vkluchena) {
      const tekst = zashtoOstava(m, d.vhod);
      if (tekst) {
        setPrichina({ m, tekst });
        return;
      }
    }
    setPrichina(null);
    d.smeniMarka(m, vkluchena);
  };

  return (
    <div className={st.marki}>
      <p className={st.markiGlaven}>Агентът ползва само продуктите от този списък.</p>

      <div className={st.agentKutia} aria-live="polite">
        {d.proekt.belezhki.marki.length > 0 ? (
          d.proekt.belezhki.marki.map((t) => (
            <p key={t} className={st.agentRed}>
              <span>Агентът смени:</span> {t}
            </p>
          ))
        ) : (
          <p className={st.dreben}>
            Махни отметката на една марка плочки и виж с какво я сменя агентът.
          </p>
        )}
      </div>

      <div className={st.markiGrupi}>
        {kategorii.map((k) => (
          <fieldset key={k} className={st.markaGrupa}>
            <legend>{imeKategoria(k)}</legend>
            {MARKI.filter((m) => m.kategoria === k).map((m) => {
              const vkl = !d.vhod.bezMarki.includes(m.id);
              const produkti = PRODUKTI.filter((p) => p.marka === m.id);
              return (
                <div key={m.id} className={st.marka}>
                  <label>
                    <input
                      type="checkbox"
                      checked={vkl}
                      onChange={(e) => smeni(m.id, e.target.checked)}
                    />
                    <b>{m.ime}</b>
                    <span>{broiDuma(produkti.length, "продукт", "продукта")}</span>
                  </label>
                  {produkti.length > 0 ? (
                    <details>
                      <summary>Виж продуктите</summary>
                      <ul>
                        {produkti.map((p) => (
                          <li key={p.id}>
                            {p.ime} <span>· {p.kod}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                  {prichina?.m === m.id ? (
                    <p className={st.prichina} role="status">
                      {prichina.tekst}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </fieldset>
        ))}
      </div>

      <div className={st.novaKolekcia}>
        <p>
          <b>Нова колекция, още не е на сайта</b>
        </p>
        {d.katalog ? (
          <p className={st.novRed}>
            📄 Нова колекция · добавена от теб{" "}
            <span className={st.primerno}>пример</span>
          </p>
        ) : null}
        <button
          type="button"
          className={`${st.btn} ${st.btnVtori} ${st.btnMalak}`}
          onClick={() => d.setKatalog(true)}
          disabled={d.katalog}
        >
          {d.katalog ? "Добавено ✓" : "+ Добави каталог (PDF)"}
        </button>
        {d.katalog ? (
          <p className={st.dreben}>
            В демото редът е пример. В системата качваш PDF-а и агентът чете
            продуктите от него.
          </p>
        ) : null}
      </div>

      <p className={st.dreben}>
        Марките, продуктите и цените са примерни. В системата влизат твоите
        марки и твоите цени.
      </p>
    </div>
  );
}
