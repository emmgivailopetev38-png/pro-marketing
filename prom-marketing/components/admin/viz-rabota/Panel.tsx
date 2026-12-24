import type { ReactNode } from "react";

/** Два панела един до друг на широк екран, един под друг на тесен. `parvo` е делът на първия. */
export function DvaPanela({ children, parvo = "polovina" }: { children: ReactNode; parvo?: "polovina" | "golyam" }) {
  return (
    <div className={`grid items-stretch gap-5 ${parvo === "golyam" ? "xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : "xl:grid-cols-2"}`}>{children}</div>
  );
}

export function Panel({ children, etiket }: { children: ReactNode; etiket: string }) {
  return (
    <section className="cc-panel min-w-0 p-5" aria-label={etiket}>
      {children}
    </section>
  );
}
