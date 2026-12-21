"use client";

import { useState } from "react";
import { DNI, KLIENTI } from "./danni";
import { Ai, Glava, Primerno } from "./obshto";
import { chasTekst, klyuch, majstorPo, salonNaMajstor } from "./sastoyanie";
import type { Grit } from "./useGrit";
import st from "./ekrani.module.css";

/* Картонът на клиента: история, бележки на майстора, продукт, преди и след
   (примерни силуети, без снимки) и следващият час от графика. */

const BELEZHKI = ["Фейд по-къс", "Без машинка на врата", "Препоръчай матираща паста"];

function Siluet({ sled }: { sled?: boolean }) {
  return (
    <svg viewBox="0 0 100 120" className={st.siluet} role="img" aria-label={sled ? "Силует след подстригването" : "Силует преди подстригването"}>
      <path d="M12 120 C14 92 30 84 50 84 C70 84 86 92 88 120 Z" className={st.siluetTyalo} />
      <rect x="42" y="68" width="16" height="20" rx="5" className={st.siluetTyalo} />
      <ellipse cx="50" cy="48" rx="21" ry="25" className={st.siluetTyalo} />
      {sled ? (
        <path d="M30 40 C32 22 68 22 70 40 C64 34 36 34 30 40 Z" className={st.siluetKosa} />
      ) : (
        <path d="M26 44 C22 14 78 12 74 44 C70 30 54 22 50 22 C46 22 30 30 26 44 Z" className={st.siluetKosa} />
      )}
    </svg>
  );
}

export function EkranKarton({ g }: { g: Grit }) {
  const [id, setId] = useState(KLIENTI[0].id);
  const [dobaveni, setDobaveni] = useState<Record<string, string[]>>({});
  const k = KLIENTI.find((x) => x.id === id) ?? KLIENTI[0];
  const sl = k.sledvasht;
  const slZaet = sl ? g.grafik[klyuch(sl.den, sl.majstor, sl.chas)] : undefined;
  const nov = dobaveni[k.id] ?? [];

  return (
    <div>
      <Glava ikona="💈" ime="Картонът на клиента" zaKogo="майсторът, преди клиентът да седне на стола" />
      <div className={st.tabove} role="group" aria-label="Клиент">
        {KLIENTI.map((x) => (
          <button key={x.id} type="button" className={`${st.tab} ${x.id === id ? st.tabAktiven : ""}`} aria-pressed={x.id === id} onClick={() => setId(x.id)}>
            {x.ime}
          </button>
        ))}
      </div>
      <article className={st.kartonKarta}>
        <div className={st.kartonSiluet}>
          <figure>
            <Siluet />
            <figcaption>Преди</figcaption>
          </figure>
          <figure>
            <Siluet sled />
            <figcaption>След</figcaption>
          </figure>
        </div>
        <div>
          <p className={st.kartonIme}>
            {k.ime} <Primerno />
          </p>
          <p className={st.ekranTekst}>
            Цикъл: на {k.cikalSedm} седмици. Продукт, който ползва: {k.produkt}.
          </p>
          <p className={st.ekranTekst}>
            Следващ час:{" "}
            {sl && slZaet?.klient === k.ime
              ? `${DNI.find((d) => d.id === sl.den)?.ime} ${chasTekst(sl.chas)}, ${majstorPo(sl.majstor).kratko}, ${salonNaMajstor(sl.majstor).ime}`
              : "още няма"}
            .
          </p>
          <h4 className={st.kutiaZ}>Бележки на майстора</h4>
          <ul className={st.spisakProst}>
            <li>{k.belezhka}</li>
            {nov.map((b) => (
              <li key={b} className={st.novaBelezhka}>
                {b} <em className={`${st.znak} ${st.znakOk}`}>записано ✓</em>
              </li>
            ))}
          </ul>
          <div className={st.chipoveMalki} role="group" aria-label="Добави бележка">
            {BELEZHKI.filter((b) => !nov.includes(b)).map((b) => (
              <button key={b} type="button" className={st.chipMalyk} onClick={() => setDobaveni((o) => ({ ...o, [k.id]: [...(o[k.id] ?? []), b] }))}>
                + {b}
              </button>
            ))}
          </div>
          <h4 className={st.kutiaZ}>История</h4>
          <ul className={st.spisakProst}>
            {k.istoria.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
          <p className={st.belezhka}>
            <Ai /> подсказка: прочети бележката преди първото движение на машинката. Силуетите са примерни, без чужди снимки.
          </p>
        </div>
      </article>
    </div>
  );
}
