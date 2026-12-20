"use client";

import { useMemo, useState } from "react";
import {
  KATEGORII,
  MARKI,
  PRODUKTI,
  klasNaMarka,
  variant as nameriVariant,
  type MarkaId,
} from "./danni";
import { KlasIzbor } from "./KlasIzbor";
import { broiDuma, type Demo } from "./obshti";
import { IMENA_SLOT, izberi, kandidati, slotove } from "./proekt-materiali";
import type { Vhod } from "./tipove";
import st from "./interior.module.css";
import tb from "./tablo.module.css";

/* „Марки“: марките в системата по категории, с отметки. Класът (Essential / Premium)
   избира коя марка влиза, когато в категорията са две. Махнатата марка влиза
   във vhod.bezMarki и агентът взима другата. Марка, без която вариантът остава
   без артикул, не може да се махне: казваме защо. */

const KLAS_TEKST = { essential: "Essential", premium: "Premium", dvata: "Essential и Premium" } as const;

function zashtoOstava(m: MarkaId, vhod: Vhod): string | null {
  const bez = new Set<MarkaId>([...vhod.bezMarki, m]);
  const v = nameriVariant(vhod.variant);
  for (const [k, id] of slotove(vhod)) {
    const ima = kandidati(id, vhod.klas).some((p) => !p.marka || !bez.has(p.marka));
    if (!ima) {
      return `${IMENA_SLOT[k]} във вариант „${v.ime}“ е само от тази марка. Друга марка за това няма в списъка.`;
    }
  }
  return null;
}

// Един артикул веднъж, дори да е в два варианта.
function produktiNa(m: MarkaId) {
  const vidyani = new Set<string>();
  return PRODUKTI.filter((p) => {
    const k = `${p.ime}|${p.kod ?? ""}`;
    if (p.marka !== m || vidyani.has(k)) return false;
    vidyani.add(k);
    return true;
  });
}

export function EkranMarki({ d }: { d: Demo }) {
  const [prichina, setPrichina] = useState<{ m: MarkaId; tekst: string } | null>(null);
  const vSmetkata = MARKI.filter((m) => m.vSmetkata);
  const kategorii = [...new Set(vSmetkata.map((m) => m.kategoria))];
  const sega = useMemo(() => {
    const { izbor } = izberi(d.vhod);
    return new Set(Object.values(izbor).map((p) => p.marka).filter(Boolean));
  }, [d.vhod]);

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
      <p className={st.markiGlaven}>
        Това са марките в системата (примерни). Агентът ползва само тях.
      </p>
      <KlasIzbor d={d} />

      <div className={st.agentKutia} aria-live="polite">
        {d.proekt.belezhki.marki.length > 0 ? (
          d.proekt.belezhki.marki.map((t) => (
            <p key={t} className={st.agentRed}>
              <span>Агентът смени:</span> {t}
            </p>
          ))
        ) : (
          <p className={st.dreben}>
            Махни отметката на Kronospan или Egger и виж с какво я сменя агентът.
          </p>
        )}
      </div>

      <div className={st.markiGrupi}>
        {kategorii.map((k) => (
          <fieldset key={k} className={st.markaGrupa}>
            <legend>{KATEGORII[k]}</legend>
            {vSmetkata
              .filter((m) => m.kategoria === k)
              .map((m) => {
                const vkl = !d.vhod.bezMarki.includes(m.id);
                const produkti = produktiNa(m.id);
                const vProekta = sega.has(m.id);
                return (
                  <div key={m.id} className={st.marka} data-sega={vProekta ? "1" : undefined}>
                    <label>
                      <input
                        type="checkbox"
                        checked={vkl}
                        onChange={(e) => smeni(m.id, e.target.checked)}
                      />
                      <b>{m.ime}</b>
                      <span>{broiDuma(produkti.length, "артикул", "артикула")}</span>
                    </label>
                    <p className={tb.markaKlas}>
                      <span className={tb.klasZnak}>{KLAS_TEKST[klasNaMarka(m.id)]}</span>
                      {vProekta ? <span className={tb.segaZnak}>✓ в проекта сега</span> : null}
                    </p>
                    {produkti.length > 0 ? (
                      <details>
                        <summary>Виж артикулите</summary>
                        <ul>
                          {produkti.map((p) => (
                            <li key={p.id}>
                              {p.ime}
                              {p.kod ? <span> · {p.kod}</span> : null}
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

      <div className={tb.oshteMarki}>
        <p>
          <b>Марки, които още не са в сметката</b>
        </p>
        <ul>
          {MARKI.filter((m) => !m.vSmetkata).map((m) => (
            <li key={m.id}>
              <b>{m.ime}</b> · {KATEGORII[m.kategoria].toLocaleLowerCase("bg")}
            </li>
          ))}
        </ul>
        <p className={st.dreben}>
          Количествата им още не се смятат в това демо. На таблото на варианта
          ги виждаш с марката.
        </p>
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
            артикулите от него.
          </p>
        ) : null}
      </div>

      <p className={st.dreben}>
        Марките са примерни. Артикулите и цените в демото са примерни, кодове има
        само където са сигурни. Лепилата, подложката, первазът и кухненската
        мивка са без марка: марката я добавяш ти.
      </p>
    </div>
  );
}
