"use client";

import { FIRMA, OBYAVI, TIP_IME, cenaTekst, chislo, type Sdelka, type Tip } from "./danni";
import { ObyavaKarta } from "./obshti";
import type { Im } from "./useImoti";
import e from "./ekrani.module.css";

/* Сайтът на агенцията, както го вижда купувачът: всички обяви, подредени.
   Филтрите сменят списъка веднага. Новите обяви влизат тук, след като ги одобрите в стъпка 2. */

const SDELKI: { id: Sdelka | "vsichki"; ime: string }[] = [
  { id: "vsichki", ime: "Всички" },
  { id: "prodazhba", ime: "Продажба" },
  { id: "naem", ime: "Наем" },
];

export function EkranSait({ d }: { d: Im }) {
  const vSaita = OBYAVI.filter((o) => !o.nova || d.odobreni.includes(o.id));
  const tipove = Array.from(new Set(vSaita.map((o) => o.tip)));
  const kvartali = Array.from(new Set(vSaita.map((o) => o.kvartal)));
  const f = d.filtar;
  const spisak = vSaita.filter(
    (o) => (f.sdelka === "vsichki" || o.sdelka === f.sdelka) && (f.tip === "vsichki" || o.tip === f.tip) && (f.kvartal === "vsichki" || o.kvartal === f.kvartal),
  );
  const otv = d.otvorena ? OBYAVI.find((o) => o.id === d.otvorena) : null;

  return (
    <div className={e.sait}>
      <div className={e.brauzar}>
        <p className={e.brauzarAdres}>🔒 {FIRMA.sait}</p>
        <div className={e.saitGlava}>
          <b>{FIRMA.ime}</b>
          <span>Имоти в {FIRMA.grad} · продажба и наем</span>
        </div>

        <div className={e.filtri} role="group" aria-label="Филтри">
          <div className={e.chipove}>
            {SDELKI.map((s) => (
              <button key={s.id} type="button" className={`${e.chipBtn} ${f.sdelka === s.id ? e.chipAkt : ""}`} aria-pressed={f.sdelka === s.id} onClick={() => d.setFiltar({ ...f, sdelka: s.id })}>
                {s.ime}
              </button>
            ))}
          </div>
          <div className={e.chipove}>
            <button type="button" className={`${e.chipBtn} ${f.tip === "vsichki" ? e.chipAkt : ""}`} aria-pressed={f.tip === "vsichki"} onClick={() => d.setFiltar({ ...f, tip: "vsichki" })}>
              Всеки тип
            </button>
            {tipove.map((t: Tip) => (
              <button key={t} type="button" className={`${e.chipBtn} ${f.tip === t ? e.chipAkt : ""}`} aria-pressed={f.tip === t} onClick={() => d.setFiltar({ ...f, tip: t })}>
                {TIP_IME[t]}
              </button>
            ))}
          </div>
          <label className={e.izberi}>
            Квартал
            <select value={f.kvartal} onChange={(ev) => d.setFiltar({ ...f, kvartal: ev.target.value })}>
              <option value="vsichki">Всички квартали</option>
              {kvartali.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className={e.nameren} aria-live="polite">
          Намерени: <b>{spisak.length}</b> от {vSaita.length} обяви
          {!d.odobreni.length ? <span className={e.dreben}> · Пуснете новите обяви в стъпка 2 и ще ги видите тук</span> : null}
        </p>

        {spisak.length ? (
          <ul className={e.kartiMrezha}>
            {spisak.map((o) => (
              <li key={o.id}>
                <button type="button" className={`${e.kartaBtn} ${d.otvorena === o.id ? e.kartaAkt : ""}`} aria-expanded={d.otvorena === o.id} onClick={() => d.setOtvorena(d.otvorena === o.id ? null : o.id)}>
                  <ObyavaKarta o={o} nova={o.nova} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={e.prazno}>Няма обява с тези филтри. Сменете квартала или типа.</p>
        )}

        {otv ? (
          <div className={`${e.detail} ${e.svetne}`}>
            <b>
              {otv.zaglavie} · {otv.kvartal}
            </b>
            <p>
              {chislo(otv.kvm)} кв.м{otv.etaj ? `, етаж ${otv.etaj}` : ""}, {cenaTekst(otv)} (примерно).
            </p>
            <ul className={e.plyusove}>
              {otv.plyusove.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <button type="button" className={e.btnGlavenMal} onClick={() => d.otvoriEkran("kupuvachi")}>
              💬 Питайте за оглед
            </button>
            <small className={e.dreben}>Бутонът отваря чата с AI асистента. Вижте какво става в „Купувачите“.</small>
          </div>
        ) : null}
      </div>
    </div>
  );
}
