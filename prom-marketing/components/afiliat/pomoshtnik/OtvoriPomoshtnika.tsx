"use client";

import { otvoriPomoshtnika } from "./sabitie";

/** Малък ред на страницата, който отваря помощника направо на тема. */
export function OtvoriPomoshtnika({ kam, children }: { kam?: string; children: React.ReactNode }) {
  return (
    <button type="button" className="pmh-otvori" onClick={() => otvoriPomoshtnika({ kam })}>
      <span aria-hidden>💬 </span>
      {children}
    </button>
  );
}
