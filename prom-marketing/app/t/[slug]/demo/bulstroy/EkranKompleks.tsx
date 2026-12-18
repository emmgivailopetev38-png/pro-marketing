"use client";

import { useState } from "react";
import { APARTAMENTI, FIRMA, cenaAp, evro } from "./danni";
import { Sgrada } from "./obshti";
import type { Bs } from "./useBulstroy";
import e from "./ekrani.module.css";

/* Силната страница на новата сграда: купувачът вижда кое е свободно, избира апартамент и записва оглед сам. */

const CHASOVE = ["Сб 10:00", "Сб 11:30", "Пн 17:30"];
const STATUS_IME = { svoboden: "свободен", rezerviran: "резервиран", prodaden: "продаден" } as const;

export function EkranKompleks({ d }: { d: Bs }) {
  const [chas, setChas] = useState(CHASOVE[0]);
  const a = d.izbran ? APARTAMENTI.find((x) => x.id === d.izbran) ?? null : null;
  const zapisan = a ? d.ogledi.find((o) => o.ap === a.id) : undefined;
  const svobodni = APARTAMENTI.filter((x) => x.status === "svoboden" && (!d.stai || x.stai === d.stai)).length;

  return (
    <div className={e.brauzar}>
      <p className={e.brauzarAdres}>🔒 сайтът на {FIRMA.ime} · Новата сграда</p>
      <div className={e.kompGlava}>
        <Sgrada />
        <div className={e.kompTekst}>
          <b>Новата жилищна сграда в {FIRMA.grad}</b>
          <span>5 етажа · 20 апартамента · строи {FIRMA.ime}</span>
          <span className={e.dreben}>Името, мястото и плановете са примерни.</span>
        </div>
      </div>

      <div className={e.izberi}>
        <span>Стаи:</span>
        <div className={e.chipove}>
          {([0, 1, 2, 3] as const).map((s) => (
            <button key={s} type="button" className={`${e.chipBtn} ${d.stai === s ? e.chipAkt : ""}`} aria-pressed={d.stai === s} onClick={() => d.setStai(s)}>
              {s === 0 ? "Всички" : `${s}-стаен`}
            </button>
          ))}
        </div>
        <span className={e.nameren}>
          Свободни: <b>{svobodni}</b>
        </span>
      </div>

      <div className={e.etazhi} role="grid" aria-label="Апартаментите по етажи">
        {[5, 4, 3, 2, 1].map((et) => (
          <div key={et} className={e.etazh} role="row">
            <span className={e.etazhIme} role="rowheader">
              ет. {et}
            </span>
            {APARTAMENTI.filter((x) => x.etaj === et).map((x) => {
              const skrit = d.stai !== 0 && x.stai !== d.stai;
              return (
                <button
                  key={x.id}
                  type="button"
                  role="gridcell"
                  className={`${e.ap} ${e[`ap_${x.status}`]} ${skrit ? e.apSkrit : ""} ${d.izbran === x.id ? e.apAkt : ""}`}
                  onClick={() => d.setIzbran(x.id)}
                  aria-label={`Апартамент ${x.nomer}, ${x.stai}-стаен, ${x.kvm} кв.м, ${STATUS_IME[x.status]}`}
                >
                  <b>{x.nomer}</b>
                  <small>{x.stai}-ст.</small>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className={e.legenda}>
        <span className={e.lSvoboden}>свободен</span> <span className={e.lRezerviran}>резервиран</span> <span className={e.lProdaden}>продаден</span>
      </p>

      {a ? (
        <div className={`${e.detail} ${e.svetne}`} key={a.id}>
          <b>
            Апартамент {a.nomer} · {a.stai}-стаен
          </b>
          <span>
            {a.kvm} кв.м · етаж {a.etaj} · изложение {a.izlozhenie}
          </span>
          <span className={e.kartaCena}>
            {evro(cenaAp(a))} <small>примерно</small>
          </span>
          {a.status !== "svoboden" ? (
            <span className={e.dreben}>Този е {STATUS_IME[a.status]}. Изберете зелен апартамент.</span>
          ) : zapisan ? (
            <div className={e.gotovoBlok}>
              <b>Огледът е записан ✓</b>
              <span>{zapisan.chas}. Вие получавате известие с името и телефона на купувача.</span>
            </div>
          ) : (
            <>
              <span className={e.malZ}>Запишете оглед</span>
              <div className={e.chipove}>
                {CHASOVE.map((c) => (
                  <button key={c} type="button" className={`${e.chipBtn} ${chas === c ? e.chipAkt : ""}`} aria-pressed={chas === c} onClick={() => setChas(c)}>
                    {c}
                  </button>
                ))}
              </div>
              <button type="button" className={e.btnGlavenMal} onClick={() => d.zapishiOgled(a.id, chas)}>
                Запишете оглед · {chas}
              </button>
            </>
          )}
        </div>
      ) : (
        <p className={e.prazno}>Натиснете зелен апартамент. Купувачът вижда площта, етажа и цената и записва оглед сам.</p>
      )}
    </div>
  );
}
