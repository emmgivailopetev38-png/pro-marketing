"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Втората графика на страницата: на телефон е свита до извода си, за да се стигне бързо до списъка.
 * `vinagi` я свива и на широк екран; `vatre` е за части вътре в панел.
 */
export function Sgavaemo({ nadpis, vinagi, vatre, className = "", children }: { nadpis: string; vinagi?: boolean; vatre?: boolean; className?: string; children: ReactNode }) {
  const [otvoreno, setOtvoreno] = useState(false);
  const id = useId();
  return (
    <div className={`grid min-w-0 gap-3 ${className}`}>
      <button
        type="button"
        aria-expanded={otvoreno}
        aria-controls={id}
        onClick={() => setOtvoreno((o) => !o)}
        aria-label={otvoreno ? `Скрий: ${nadpis}` : undefined}
        className={`flex min-h-11 w-full items-center gap-4 text-left text-[15px] font-semibold ${vatre ? "rounded-xl px-4" : "px-5"} ${otvoreno ? "justify-end" : `justify-between ${vatre ? "border border-[var(--color-border-default)] py-2.5" : "cc-panel py-3.5"}`} ${vinagi ? "" : "md:hidden"}`}
      >
        {otvoreno ? null : <span className="min-w-0">{nadpis}</span>}
        <span className="shrink-0 text-sm text-[var(--adm-akcent)]">{otvoreno ? "Скрий" : "Покажи"}</span>
      </button>
      <div id={id} className={`min-w-0 ${otvoreno ? "grid" : vinagi ? "hidden" : "grid max-md:hidden"}`}>
        {children}
      </div>
    </div>
  );
}
