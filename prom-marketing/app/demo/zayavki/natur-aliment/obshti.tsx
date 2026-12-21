"use client";

import { useSyncExternalStore } from "react";
import type { FirmaN, Koi, Vid } from "./danni";
import st from "./zayavki.module.css";

// U+FE0E: ▶ да остане знак, а не емоджи (iPhone го рисува като синьо квадратче).
export const PLAY = "▶︎";

const MQ = "(prefers-reduced-motion: reduce)";

export function useNamalenoDvizhenie(): boolean {
  return useSyncExternalStore(
    (izvestie) => {
      const m = window.matchMedia(MQ);
      m.addEventListener("change", izvestie);
      return () => m.removeEventListener("change", izvestie);
    },
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}

export function skroliDo(
  id: string,
  plavno: boolean,
  block: ScrollLogicalPosition = "start",
) {
  window.requestAnimationFrame(() => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: plavno ? "smooth" : "auto", block });
  });
}

export function Otmetka({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="20"
      height="20"
      aria-hidden="true"
    >
      <path
        d="M4.5 10.5l3.5 3.5 7.5-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Slushalka({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        d="M6.6 3.8l2.6-.6 1.6 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.6-.6 2.6a2 2 0 0 1-2 1.6A15.6 15.6 0 0 1 5 5.8a2 2 0 0 1 1.6-2z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ZelenaTochka({
  pulsira = true,
  className,
}: {
  pulsira?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`${st.zelenaTochka} ${className ?? ""}`}
      data-pulsira={pulsira ? "1" : undefined}
      aria-hidden="true"
    />
  );
}

/** Малка звукова вълна до етикета на репликата, която звучи в момента. */
export function Valna({
  className,
  broi = 4,
}: {
  className?: string;
  broi?: number;
}) {
  return (
    <span className={`${st.valna} ${className ?? ""}`} aria-hidden="true">
      {Array.from({ length: broi }, (_, i) => (
        <span key={i} />
      ))}
    </span>
  );
}

export function VidChip({ v }: { v: Vid }) {
  return (
    <span className={st.vid} data-v={v}>
      {v === "zamr" ? "❄ замразено" : "охладено"}
    </span>
  );
}

export function FirmaChip({ f }: { f: FirmaN }) {
  return (
    <span className={st.firma} data-f={f}>
      Фирма {f}
    </span>
  );
}

export function Balon({
  koi,
  tekst,
  aktivna,
  priglusheno,
}: {
  koi: Koi;
  tekst: string;
  aktivna?: boolean;
  priglusheno?: boolean;
}) {
  return (
    <div
      className={st.balon}
      data-koi={koi}
      data-aktivna={aktivna ? "1" : undefined}
      data-priglusheno={priglusheno ? "1" : undefined}
    >
      <span className={st.balonKoi}>
        {koi === "agent" ? "Ели · AI агент" : "Клиентът"}
        {aktivna ? <Valna /> : null}
      </span>
      <p>{tekst}</p>
    </div>
  );
}
