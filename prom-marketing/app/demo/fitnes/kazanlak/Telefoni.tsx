"use client";

import type { ReactNode } from "react";
import st from "./fitnes.module.css";
import { KARTA_DO, KARTA_EVRO, NOV, STEFAN, type Sastoyanie } from "./danni";

/* Рамката на телефон: лента с час и заглавие, после съдържанието. */
export function Telefon({ zaKogo, chas, children, akt }: { zaKogo: string; chas: string; children: ReactNode; akt?: boolean }) {
  return (
    <figure className={st.tel} data-akt={akt ? "" : undefined}>
      <figcaption className={st.telZa}>{zaKogo}</figcaption>
      <div className={st.telEkran}>
        <div className={st.telLenta} aria-hidden>
          <span>{chas}</span>
          <span>▮▮▮ 4G</span>
        </div>
        {children}
      </div>
    </figure>
  );
}

/* Снимката в молбата: илюстрация с инициали, без лице. */
export function Avatar({ inic, golyam }: { inic: string; golyam?: boolean }) {
  return (
    <span className={golyam ? st.avatarGolyam : st.avatar} aria-hidden>
      <svg viewBox="0 0 64 64" width="100%" height="100%">
        <rect width="64" height="64" rx="14" fill="#cfd8de" />
        <circle cx="32" cy="25" r="11" fill="#9fb0bb" />
        <path d="M12 60c2-13 10-19 20-19s18 6 20 19" fill="#9fb0bb" />
      </svg>
      <b>{inic}</b>
    </span>
  );
}

/* QR кодът: рисуван от инициалите, само за картинка. */
export function Qr({ ot }: { ot: string }) {
  const kl: { x: number; y: number }[] = [];
  let seed = [...ot].reduce((a, c) => a + c.charCodeAt(0), 7);
  for (let y = 0; y < 17; y++)
    for (let x = 0; x < 17; x++) {
      seed = (seed * 9301 + 49297) % 233280;
      const ugal = (x < 5 && y < 5) || (x > 11 && y < 5) || (x < 5 && y > 11);
      if (!ugal && seed / 233280 > 0.52) kl.push({ x, y });
    }
  const oko = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="5" height="5" fill="none" stroke="#15202b" strokeWidth="1" transform="translate(.5 .5) scale(.8)" />
      <rect x={x + 1.5} y={y + 1.5} width="2" height="2" fill="#15202b" />
    </g>
  );
  return (
    <svg className={st.qr} viewBox="-1 -1 19 19" role="img" aria-label="QR код на членската карта (примерен)">
      <rect x="-1" y="-1" width="19" height="19" fill="#fff" />
      {kl.map((k) => (
        <rect key={`${k.x}-${k.y}`} x={k.x} y={k.y} width="1" height="1" fill="#15202b" />
      ))}
      {oko(0, 0)}
      {oko(12, 0)}
      {oko(0, 12)}
    </svg>
  );
}

/* Членската карта в телефона на клиента. */
export function ChlenskaKarta({ ime, inic, do: valid }: { ime: string; inic: string; do: string }) {
  return (
    <div className={st.karta}>
      <div className={st.kartaGore}>
        <span>Твоят фитнес · Казанлък</span>
        <span className={st.kartaAkt}>активна</span>
      </div>
      <div className={st.kartaIme}>
        <Avatar inic={inic} />
        <div>
          <b>{ime}</b>
          <small>месечна карта · до {valid}</small>
        </div>
      </div>
      <Qr ot={ime} />
      <p className={st.kartaPod}>Покажи кода на четеца на вратата. Сменя се сам (примерно на 30 секунди).</p>
    </div>
  );
}

/* Телефонът на новия човек, според стъпката. */
export function KlientEkran({ s, faza, izprati }: { s: Sastoyanie; faza: number; izprati: () => void }) {
  if (s.stapka === 0)
    return (
      <div className={st.forma}>
        <b className={st.formaZ}>Молба за членство</b>
        <label>
          Име
          <input readOnly value={NOV.ime.replace("К.", "Колев")} />
        </label>
        <label>
          Телефон
          <input readOnly value={NOV.tel} />
        </label>
        <div className={st.selfi}>
          <Avatar inic={NOV.inic} golyam />
          <span>Селфи ✓<small>само за входа</small></span>
        </div>
        <button type="button" className={`${st.btn} ${st.btnGlaven} ${st.puls}`} onClick={izprati}>
          Изпрати молбата
        </button>
      </div>
    );
  if (s.reshenie === "otkazan")
    return (
      <div className={st.saobshtenie}>
        <b>Твоят фитнес</b>
        <p>Здравей, Мартин. Благодарим за молбата. В момента не приемаме нови членове.</p>
        <small>Текста го пишеш ти, веднъж.</small>
      </div>
    );
  if (s.stapka === 1 && faza < 1)
    return (
      <div className={st.chaka}>
        <span className={st.tochki} aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <p>Молбата е изпратена. Чака одобрение.</p>
      </div>
    );
  if (s.stapka === 1 && faza < 3)
    return (
      <div className={st.plashtane}>
        <p className={st.odobrenTekst}>Одобрен ✓</p>
        <div className={st.plashtaneRed}>
          <span>Месечна карта</span>
          <b>
            {KARTA_EVRO} € <span className={st.primerno}>примерно</span>
          </b>
        </div>
        <div className={st.plashtaneBtn} data-natisnat={faza >= 2 ? "" : undefined}>
          {faza >= 2 ? "Платено ✓" : "Плати с карта"}
        </div>
      </div>
    );
  return <ChlenskaKarta ime={NOV.ime} inic={NOV.inic} do={KARTA_DO} />;
}

/* Телефонът на собственика: молбата и решението. */
export function SobstvenikEkran({ s, reshi }: { s: Sastoyanie; reshi: (r: "odobren" | "otkazan") => void }) {
  if (s.stapka === 0)
    return (
      <div className={st.prazno}>
        <p>Няма нови молби.</p>
        <small>Щом дойде нова, телефонът ти ще звънне.</small>
      </div>
    );
  return (
    <div className={st.molba} aria-live="polite">
      <div className={st.izvestie}>
        <span aria-hidden>🔔</span> Нова молба · {NOV.molbaV}
      </div>
      <div className={st.molbaKarta}>
        <Avatar inic={NOV.inic} golyam />
        <div>
          <b>{NOV.ime}</b>
          <small>иска месечна карта</small>
          <small>препоръка: няма</small>
        </div>
      </div>
      {s.pravila.koi === "preporaka" && <p className={st.molbaBel}>Няма препоръка от член, затова чака теб.</p>}
      {s.reshenie === null ? (
        <div className={st.dvaBtn}>
          <button type="button" className={`${st.btn} ${st.btnDa} ${st.puls}`} onClick={() => reshi("odobren")}>
            ✅ Одобри
          </button>
          <button type="button" className={`${st.btn} ${st.btnNe}`} onClick={() => reshi("otkazan")}>
            ✋ Откажи
          </button>
        </div>
      ) : (
        <p className={s.reshenie === "odobren" ? st.reshenoDa : st.reshenoNe}>
          {s.reshenie === "odobren" ? "Одобри го в 18:33 ✓" : "Отказа в 18:33"}
        </p>
      )}
    </div>
  );
}

export type VrataSv = "chaka" | "zeleno" | "cherveno";

/* Вратата и турникетът: светлинната лента е знакът на цялата страница. */
export function Vrata({ sv, nadpis, pod, akt }: { sv: VrataSv; nadpis: string; pod: string; akt?: boolean }) {
  return (
    <figure className={st.vrata} data-sv={sv} data-akt={akt ? "" : undefined}>
      <figcaption className={st.telZa}>вратата и турникетът</figcaption>
      <div className={st.vrataTyalo}>
        <div className={st.svetlina} aria-hidden />
        <div className={st.chetec} aria-hidden>
          <span />
        </div>
        <div aria-live="polite">
          <b className={st.vrataNadpis}>{nadpis}</b>
          <p className={st.vrataPod}>{pod}</p>
        </div>
      </div>
    </figure>
  );
}

/* Съобщението до Стефан, когато картата му е изтекла. */
export function StefanSaobshtenie() {
  return (
    <div className={st.saobshtenie}>
      <b>Твоят фитнес · 19:05</b>
      <p>
        Здравей, {STEFAN.ime}. Картата ти изтече на {STEFAN.iztekla}. Поднови я от линка и вратата ще те пусне веднага.
      </p>
      <span className={st.linkFals}>🔗 подновяване на картата</span>
    </div>
  );
}
