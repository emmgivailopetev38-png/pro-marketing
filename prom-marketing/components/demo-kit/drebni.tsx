"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useMalkoDvizhenie } from "./kuki";
import t from "./tuhli.module.css";

/* Дребните тухли: бутон, панел, две колони, значка, печат, числото, което се качва, и часовникът на деня. */

const ZNACHKI = {
  simulacia: "▶ Симулация",
  primerno: "примерно",
  "ai-glas": "🤖 AI глас",
  "ai-izobrazhenie": "🤖 AI изображение",
  "ai-tekst": "🤖 AI текст",
  ai: "🤖 AI",
} as const;

export function Znachka({ vid, children }: { vid: keyof typeof ZNACHKI; children?: ReactNode }) {
  return (
    <span className={`${t.znachka} ${vid.startsWith("ai") ? t.znachkaAi : ""}`}>
      {ZNACHKI[vid]}
      {children ? <> {children}</> : null}
    </span>
  );
}

const BUTONI = { glaven: t.btnGlaven, vtori: t.btnVtori, tih: t.btnTih } as const;

export function Buton({ vid = "glaven", puls, className = "", ...p }: { vid?: keyof typeof BUTONI; /** Леко светене, докато бутонът чака. */ puls?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`${t.btn} ${BUTONI[vid]} ${puls ? t.puls : ""} ${className}`} {...p} />;
}

export function Panel({ zaglavie, desno, children, id }: { zaglavie?: string; desno?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className={t.panel} id={id} aria-label={zaglavie}>
      {zaglavie || desno ? (
        <header className={t.panelGlava}>
          {zaglavie ? <h4>{zaglavie}</h4> : null}
          {desno}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/** На телефон едно под друго, на компютър две колони (първата е важната). */
export function DveKoloni({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <div className={t.dve} id={id}>
      {children}
    </div>
  );
}

/** Печатът „Готово ✓“: пада веднъж, леко накриво. */
export function Pechat({ children }: { children: ReactNode }) {
  return <strong className={t.pechat}>{children}</strong>;
}

/** Числото се качва до новата стойност за 800 ms и светва, щом се смени. */
export function Broyach({ n, sled = "", znatsi = 0 }: { n: number; sled?: string; znatsi?: number }) {
  const malko = useMalkoDvizhenie();
  const [pokaz, setPokaz] = useState(n);
  const ot = useRef(0);
  useEffect(() => {
    const nachalo = ot.current;
    if (malko || nachalo === n) return;
    let id = 0;
    let t0 = 0;
    const kadar = (ms: number) => {
      t0 ||= ms;
      const k = Math.min(1, (ms - t0) / 800);
      const x = nachalo + (n - nachalo) * (1 - (1 - k) ** 3);
      ot.current = k < 1 ? x : n;
      setPokaz(ot.current);
      if (k < 1) id = requestAnimationFrame(kadar);
    };
    id = requestAnimationFrame(kadar);
    return () => cancelAnimationFrame(id);
  }, [n, malko]);
  const x = malko ? n : pokaz;
  return (
    <span key={n} className={t.broyach}>
      {x.toLocaleString("bg-BG", { minimumFractionDigits: znatsi, maximumFractionDigits: znatsi })}
      {sled}
    </span>
  );
}

/** 2–4 числа в един ред над екрана: живеят с деня и се виждат на телефона заедно с разговора. */
export function Broiki({ chisla, id }: { chisla: { n: number; t: string; sled?: string }[]; id?: string }) {
  return (
    <dl className={t.broiki} id={id}>
      {chisla.map((c) => (
        <div key={c.t}>
          <dt>{c.t}</dt>
          <dd>
            <Broyach n={c.n} sled={c.sled} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Часовникът на деня: цифрите се превъртат като на механично табло. */
export function Chasovnik({ chas, den }: { chas: string; den?: string }) {
  return (
    <span className={t.chasovnik} role="img" aria-label={`Часът в симулацията: ${den ? `${den}, ` : ""}${chas}`}>
      {den ? <span className={t.chasDen} data-den>{den}</span> : null}
      <span className={t.chasTsifri} aria-hidden="true">
        {[...chas].map((z, i) =>
          /\d/.test(z) ? (
            <span key={i} className={t.tsifra}>
              <span className={t.kolona} style={{ transform: `translateY(-${Number(z) * 10}%)` }}>
                {[..."0123456789"].map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={i}>{z}</span>
          ),
        )}
      </span>
    </span>
  );
}

/** Два букви от името, за кръгчето в чата. */
export const inicialiti = (ime: string) =>
  ime
    .replace(/[„“"]/g, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((d) => d[0]?.toUpperCase() ?? "")
    .join("");
