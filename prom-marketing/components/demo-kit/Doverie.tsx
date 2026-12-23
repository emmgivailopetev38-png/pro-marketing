"use client";

import { useState } from "react";
import { useKit } from "./kontekst";
import t from "./tuhli.module.css";

/* Доверието в асистента: видимо предаване на човек и една грешка, която е хваната и научена. */

export function PredadenoNaChovek({ koi, zashto, kontekst, na }: { /** Кой е търсил. */ koi: string; zashto: string; /** Какво вече знае човекът, преди да вдигне. */ kontekst: string; /** На кого: „на теб“, „на офиса“. */ na: string }) {
  const { n } = useKit();
  const [poeto, setPoeto] = useState(false);
  return (
    <div className={`${t.predadeno} ${poeto ? t.predadenoOk : ""}`}>
      <p>
        <b>👤 Предадено {na}:</b> {koi}
      </p>
      <p>
        {zashto} {kontekst}
      </p>
      <button type="button" className={`${t.btn} ${poeto ? t.btnTih : t.btnVtori}`} aria-pressed={poeto} onClick={() => setPoeto((x) => !x)}>
        {poeto ? n.poeto : n.poemi}
      </button>
    </div>
  );
}

export function HvanataGreshka({ greshka, hvanata, otgovor, veche, priNauchi }: { /** Какво не разбра. */ greshka: string; /** Как беше хванато. */ hvanata: string; /** Какво му казва човекът. */ otgovor: string; /** Какво прави оттук нататък. */ veche: string; priNauchi?: () => void }) {
  const { n } = useKit();
  const [znae, setZnae] = useState(false);
  return (
    <div className={t.greshka}>
      <ol>
        <li>
          <b>Не разбра.</b> {greshka}
        </li>
        <li>
          <b>Хванато.</b> {hvanata}
        </li>
        {znae ? (
          <li className={t.znae}>
            <b>Вече знае ✓</b> {veche}
          </li>
        ) : null}
      </ol>
      {znae ? null : (
        <button
          type="button"
          className={`${t.btn} ${t.btnVtori}`}
          onClick={() => {
            setZnae(true);
            priNauchi?.();
          }}
        >
          {n.nauchi}: „{otgovor}“
        </button>
      )}
    </div>
  );
}
