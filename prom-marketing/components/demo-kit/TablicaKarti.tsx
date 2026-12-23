"use client";

import type { ReactNode } from "react";
import t from "./tuhli.module.css";

/* Таблица на компютър, карти на телефон: един и същ HTML, без хоризонтален скрол. */

export type Kolona<R> = {
  id: string;
  ime: string;
  kletka: (r: R) => ReactNode;
  /** Първият ред на картата на телефона, без етикет. */
  glavna?: boolean;
  dyasno?: boolean;
};

export function TablicaKarti<R>({ ime, koloni, redove, kljuch, svetna, prazno }: { ime: string; koloni: Kolona<R>[]; redove: readonly R[]; kljuch: (r: R) => string; /** Кой ред е нов и свети. */ svetna?: (r: R) => boolean; prazno: string }) {
  if (!redove.length) return <p className={t.prazno}>{prazno}</p>;
  return (
    <table className={t.tablica} role="table" aria-label={ime}>
      <thead role="rowgroup">
        <tr role="row">
          {koloni.map((k) => (
            <th key={k.id} role="columnheader" scope="col" className={k.dyasno ? t.dyasno : undefined}>
              {k.ime}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {redove.map((r) => (
          <tr key={kljuch(r)} role="row" className={svetna?.(r) ? t.svetva : undefined}>
            {koloni.map((k) => (
              <td key={k.id} role="cell" data-ime={k.glavna ? undefined : k.ime} className={`${k.glavna ? t.glavna : ""} ${k.dyasno ? t.dyasno : ""}`}>
                {k.kletka(r)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
