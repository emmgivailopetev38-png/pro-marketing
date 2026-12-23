"use client";

import type { ReactNode, Ref } from "react";
import { usePoyava } from "./kuki";
import type { DemoDanni } from "./tipove";
import o from "./osnova.module.css";

/* Разделите под демото. Всеки взима само своите данни и може да се ползва и сам. */

export function Sekcia({ id, zaglavie, ton, children, ref }: { id: string; zaglavie: string; /** Втори фон, за ритъм. */ ton?: boolean; children: ReactNode; ref?: Ref<HTMLElement> }) {
  return (
    <section ref={ref} className={`${o.sekcia} ${ton ? o.ton : ""}`} aria-labelledby={`${id}-z`}>
      <div className={o.obvivka}>
        <h2 id={`${id}-z`} className={o.h2}>
          {zaglavie}
        </h2>
        {children}
      </div>
    </section>
  );
}

export function Chuhme({ redove }: { redove: DemoDanni["chuhme"] }) {
  const ref = usePoyava<HTMLUListElement>();
  return (
    <ul ref={ref} className={`${o.chuhme} ${o.poyava}`}>
      {redove.map((c) => (
        <li key={c.glavno}>
          <b>{c.glavno}</b> {c.oshte}
        </li>
      ))}
    </ul>
  );
}

export function Nakratko({ redove }: { redove: DemoDanni["nakratko"] }) {
  const ref = usePoyava<HTMLDListElement>();
  return (
    <dl ref={ref} className={`${o.nakratko} ${o.poyava}`}>
      {redove.map((x) => (
        <div key={x.koi}>
          <dt>{x.koi}</dt>
          <dd>{x.kakvo}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DnesS({ danni }: { danni: DemoDanni["dnesS"] }) {
  const ref = usePoyava<HTMLTableElement>();
  const sas = danni.sasIme ?? "Със системата";
  return (
    <table ref={ref} role="table" className={`${o.dnesS} ${o.poyava}`}>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">
            Днес
          </th>
          <th role="columnheader" scope="col">
            {sas}
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {danni.redove.map((x) => (
          <tr key={x.dnes} role="row">
            <td role="cell" data-ime="Днес">
              {x.dnes}
            </td>
            <td role="cell" data-ime={sas}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 10.5 8.3 15 16 5.5" pathLength="1" />
              </svg>
              {x.sas}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function KakSeUchi({ redove }: { redove: DemoDanni["kakSeUchi"] }) {
  return (
    <dl className={o.uchi}>
      {redove.map((u) => (
        <div key={u.z}>
          <dt>{u.z}</dt>
          <dd>{u.t}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Dokazatelstva({ redove }: { redove: NonNullable<DemoDanni["dokazatelstva"]> }) {
  return (
    <ul className={o.dokaz}>
      {redove.map((d) => (
        <li key={d.koi}>
          <b>{d.rezultat}</b>
          <span>{d.koi}</span>
          <small>{d.izvor}</small>
        </li>
      ))}
    </ul>
  );
}

export function Posle({ redove }: { redove: string[] }) {
  return (
    <ul className={o.posle}>
      {redove.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
}

export function Vaprosi({ redove }: { redove: DemoDanni["vaprosi"] }) {
  return (
    <div className={o.vaprosi}>
      {redove.map((q) => (
        <details key={q.v}>
          <summary>{q.v}</summary>
          <p>{q.o}</p>
        </details>
      ))}
    </div>
  );
}
