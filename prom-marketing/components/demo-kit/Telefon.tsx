"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { inicialiti } from "./drebni";
import t from "./tuhli.module.css";

/* Телефонът и разговорът в него. Новото съобщение се превърта вътре в телефона, страницата не мърда. */

export type Balon = {
  id?: string;
  /** Кой говори: системата (вляво) или човекът (вдясно). */
  ot: "ai" | "chovek";
  tekst: ReactNode;
  /** Името над балончето, когато говорят повече хора. */
  ime?: string;
  /** Цветна черта: предадено на човек или хваната грешка. */
  vid?: "ok" | "chovek" | "greshka";
  /** Идва след толкова ms: първо въпросът, после отговорът. */
  sled?: number;
};

export function Telefon({ ime, pod, chas, children, id }: { ime: string; /** „AI асистент · отговаря“ */ pod?: string; chas?: string; children: ReactNode; id?: string }) {
  return (
    <div className={t.telefon} id={id}>
      <div className={t.telLenta}>
        <span className={t.telAvatar} aria-hidden="true">
          {inicialiti(ime)}
        </span>
        <span className={t.telIme}>
          <b>{ime}</b>
          {pod ? <small>{pod}</small> : null}
        </span>
        {chas ? <span className={t.telChas}>{chas}</span> : null}
      </div>
      {children}
    </div>
  );
}

export function Baloni({ baloni, pishe, prazno, visoko }: { baloni: Balon[]; /** „Пише…“ след последното */ pishe?: boolean; /** Какво пише, докато е празно. */ prazno?: ReactNode; visoko?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const broi = baloni.length;
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [broi, pishe]);
  return (
    <div ref={ref} className={`${t.chat} ${visoko ? t.chatVisok : ""}`} tabIndex={0} role="group" aria-label="Разговорът">
      {!broi && !pishe && prazno ? <p className={t.prazno}>{prazno}</p> : null}
      {baloni.map((b, i) => (
        <p key={b.id ?? i} className={`${t.balon} ${b.ot === "ai" ? t.balonAi : t.balonChovek} ${b.vid === "chovek" ? t.balonPredaden : b.vid === "greshka" ? t.balonGreshka : ""}`} style={b.sled ? { animationDelay: `${b.sled}ms` } : undefined}>
          {b.ime ? <b className={t.balonIme}>{b.ime}</b> : null}
          {b.tekst}
        </p>
      ))}
      {pishe ? <Pishe /> : null}
    </div>
  );
}

export function Pishe() {
  return (
    <p className={`${t.balon} ${t.balonAi} ${t.pishe}`}>
      Пише<i>.</i>
      <i>.</i>
      <i>.</i>
    </p>
  );
}
