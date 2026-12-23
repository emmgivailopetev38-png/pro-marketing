"use client";

import { useKit } from "./kontekst";
import { useRedPoRed } from "./kuki";
import { Broyach, Pechat, Znachka } from "./drebni";
import { Baloni, Telefon } from "./Telefon";
import t from "./tuhli.module.css";

/* Сутрешният отчет: в чата ред по ред, и малката му картинка за Началото и за Края. */

export type RedOtchet = { ikona: string; tekst: string };

export function OtchetChat({ ime, pod, pozdrav, redove, gotovo = "Готово за деня ✓", id }: { ime: string; pod: string; pozdrav: string; redove: RedOtchet[]; gotovo?: string; id?: string }) {
  const { n } = useKit();
  const { pokazani, vsichko, pokazhi } = useRedPoRed(redove.length + 1);
  const baloni = [{ id: "pozdrav", ot: "ai" as const, tekst: pozdrav }, ...redove.map((r) => ({ id: r.ikona + r.tekst.slice(0, 12), ot: "ai" as const, tekst: `${r.ikona} ${r.tekst}` }))];
  return (
    <div className={t.otchet} id={id}>
      <Telefon ime={ime} pod={pod}>
        <Baloni baloni={baloni.slice(0, pokazani)} pishe={!vsichko} visoko />
      </Telefon>
      <div className={t.otchetKrai} aria-live="polite">
        {vsichko ? (
          <Pechat>{gotovo}</Pechat>
        ) : (
          <button type="button" className={`${t.btn} ${t.btnTih}`} onClick={pokazhi}>
            {n.pokazhiVsichko}
          </button>
        )}
      </div>
    </div>
  );
}

export function OtchetMini({ ime, chas, chisla, red, gotovo = "Готово за деня ✓" }: { ime: string; chas: string; /** 2–4 числа, същите като в отчета. */ chisla: { n: number; t: string; sled?: string }[]; red?: string; gotovo?: string }) {
  return (
    <figure className={t.mini}>
      <figcaption className={t.miniGlava}>
        <b>{ime}</b>
        <span>{chas}</span>
      </figcaption>
      <dl className={t.miniChisla}>
        {chisla.map((c) => (
          <div key={c.t}>
            <dt>{c.t}</dt>
            <dd>
              <Broyach n={c.n} sled={c.sled} />
            </dd>
          </div>
        ))}
      </dl>
      {red ? <p className={t.miniRed}>{red}</p> : null}
      <p className={t.miniKrai}>
        <Pechat>{gotovo}</Pechat>
        <Znachka vid="primerno" />
      </p>
    </figure>
  );
}
