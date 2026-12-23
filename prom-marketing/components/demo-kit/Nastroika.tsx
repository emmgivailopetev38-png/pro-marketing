"use client";

import { useId, type ReactNode } from "react";
import t from "./tuhli.module.css";

/* Една настройка и ефектът ѝ на същото място: човекът сменя нещо и веднага вижда какво стана. */

type Obshto = {
  ime: string;
  opisanie?: string;
  /** Какво се смени: репликата, часът, кой го получава. Светва при всяка промяна. */
  efekt?: ReactNode;
  /** Ключ на ефекта, за да светне пак (по подразбиране стойността). */
  id?: string;
};

type Vid =
  | { vid: "prevklyuchvatel"; stoinost: boolean; smeni: (x: boolean) => void }
  | { vid: "izbor"; stoinost: string; smeni: (x: string) => void; izbori: { id: string; ime: string }[] }
  | { vid: "pole"; stoinost: string; smeni: (x: string) => void; primer?: string; maks?: number };

export function Nastroika(p: Obshto & Vid) {
  const id = useId();
  return (
    <div className={t.nastroika} id={p.id}>
      <div className={t.nastroikaRed}>
        <div>
          {p.vid === "pole" ? (
            <label htmlFor={id} className={t.nastroikaIme}>
              {p.ime}
            </label>
          ) : (
            <span id={id} className={t.nastroikaIme}>
              {p.ime}
            </span>
          )}
          {p.opisanie ? <p className={t.nastroikaOp}>{p.opisanie}</p> : null}
        </div>
        {p.vid === "prevklyuchvatel" ? (
          <button type="button" role="switch" aria-checked={p.stoinost} aria-labelledby={id} className={t.prevkl} onClick={() => p.smeni(!p.stoinost)}>
            <span aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {p.vid === "izbor" ? (
        <div className={t.izbori} role="group" aria-labelledby={id}>
          {p.izbori.map((x) => (
            <button key={x.id} type="button" className={t.izbor} aria-pressed={x.id === p.stoinost} onClick={() => p.smeni(x.id)}>
              {x.ime}
            </button>
          ))}
        </div>
      ) : null}
      {p.vid === "pole" ? <input id={id} className={t.pole} value={p.stoinost} placeholder={p.primer} maxLength={p.maks ?? 60} autoComplete="off" onChange={(e) => p.smeni(e.target.value)} /> : null}
      {p.efekt ? (
        <div className={t.efekt} aria-live="polite">
          <span key={String(p.stoinost)}>{p.efekt}</span>
        </div>
      ) : null}
    </div>
  );
}
