"use client";

import { useEffect, useState } from "react";
import st from "./fitnes.module.css";
import { DEN, lenta, otchet, type Chasove, type Koi, type Napomnyane, type Pravila, type Sastoyanie } from "./danni";

const evro = (n: number) => `${n} €`;

/* Вечерният отчет като съобщение на телефона на собственика. */
export function OtchetChat({ s, pishe }: { s: Sastoyanie; pishe?: boolean }) {
  const o = otchet(s);
  const [gotov, setGotov] = useState(!pishe);
  useEffect(() => {
    if (!pishe) return;
    const t = window.setTimeout(() => setGotov(true), 900);
    return () => window.clearTimeout(t);
  }, [pishe]);

  if (!gotov)
    return (
      <div className={st.chat}>
        <p className={st.pishe}>Твоят фитнес пише…</p>
      </div>
    );
  return (
    <div className={st.chat} aria-live="polite">
      <div className={st.balon}>
        <b>Твоят фитнес · {DEN}</b>
        <span>🚪 Влезли днес: {o.vlezli}</span>
        <span>
          💳 Платили днес: {o.platili} · {evro(o.suma)} <span className={st.primerno}>примерно</span>
        </span>
        {o.samiPoPreporaka > 0 && <span>🤝 Пуснати сами по препоръка: {o.samiPoPreporaka}</span>}
        <span>✋ Отказани молби: {o.otkazani}</span>
        {o.izvanChasa > 0 && <span>🌙 Опит извън часовете: {o.izvanChasa}</span>}
      </div>
      <div className={st.balon}>
        <b>⏳ Изтичат до {s.pravila.napomnyane} дни</b>
        {o.izticat.map((c) => (
          <span key={c.ime}>
            {c.ime} · до {c.do}
          </span>
        ))}
        <small>На всеки от тях вече отиде линк за подновяване.</small>
      </div>
      <p className={st.gotovo}>Готово за деня ✓</p>
    </div>
  );
}

/* Лентата „Какво стана днес“, от същия масив. */
export function Lenta({ s }: { s: Sastoyanie }) {
  const l = lenta(s);
  return (
    <div className={st.lenta}>
      <b className={st.lentaZ}>Какво стана днес</b>
      <ol>
        {l.map((r) => (
          <li key={`${r.v}-${r.tekst}`} data-vid={r.vid}>
            <time>{r.v}</time>
            <span>{r.tekst}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

type Izbor<T> = { v: T; ime: string; pod: string };

const KOI: Izbor<Koi>[] = [
  { v: "odobrenie", ime: "Само с моето „Одобри“", pod: "Всеки нов чака теб." },
  { v: "preporaka", ime: "Сам, ако го препоръча член", pod: "Другите пак чакат теб." },
];
const CHASOVE: Izbor<Chasove>[] = [
  { v: "06-23", ime: "06:00 до 23:00", pod: "Извън часовете вратата не пуска." },
  { v: "24", ime: "Денонощно", pod: "Пуска по всяко време." },
];
const NAPOMNYANE: Izbor<Napomnyane>[] = [
  { v: 3, ime: "3 дни преди края", pod: "" },
  { v: 7, ime: "7 дни преди края", pod: "" },
];

function Grupa<T extends string | number>({
  zaglavie,
  izbori,
  tekushto,
  smeni,
}: {
  zaglavie: string;
  izbori: Izbor<T>[];
  tekushto: T;
  smeni: (v: T) => void;
}) {
  return (
    <fieldset className={st.grupa}>
      <legend>{zaglavie}</legend>
      <div className={st.izbori}>
        {izbori.map((i) => (
          <button
            key={String(i.v)}
            type="button"
            className={st.izbor}
            aria-pressed={i.v === tekushto}
            onClick={() => smeni(i.v)}
          >
            <b>{i.ime}</b>
            {i.pod && <small>{i.pod}</small>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/* Правилата „кого пускам“: сменят се с едно натискане и отчетът се сменя веднага. */
export function PravilaPanel({ p, smeni }: { p: Pravila; smeni: (p: Pravila) => void }) {
  return (
    <div className={st.pravila}>
      <Grupa zaglavie="Кого пускам" izbori={KOI} tekushto={p.koi} smeni={(koi) => smeni({ ...p, koi })} />
      <Grupa
        zaglavie="Кога пуска вратата"
        izbori={CHASOVE}
        tekushto={p.chasove}
        smeni={(chasove) => smeni({ ...p, chasove })}
      />
      <Grupa
        zaglavie="Напомняне за подновяване"
        izbori={NAPOMNYANE}
        tekushto={p.napomnyane}
        smeni={(napomnyane) => smeni({ ...p, napomnyane })}
      />
    </div>
  );
}
