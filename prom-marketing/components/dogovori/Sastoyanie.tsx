"use client";
import { useEffect, useRef } from "react";

const TON = {
  zeleno: "border-[#027a48] bg-[#ecfdf3]",
  sivo: "border-[#94a3b8] bg-[#ffffff]",
  zhalto: "border-[#b45309] bg-[#fffbeb]",
} as const;

/**
 * Лентата със състоянието най-горе. Смени ли се статусът, докато страницата е отворена (току-що
 * подписан, отказан), фокусът отива тук: формата отдолу е изчезнала, а човекът трябва да разбере какво стана.
 */
export function Sastoyanie({ status, ton, zaglavie, children }: { status: string; ton: keyof typeof TON; zaglavie: string; children?: React.ReactNode }) {
  const kutia = useRef<HTMLDivElement>(null);
  const predishen = useRef(status);
  useEffect(() => {
    if (predishen.current === status) return;
    predishen.current = status;
    kutia.current?.focus();
    kutia.current?.scrollIntoView?.({ block: "start" });
  }, [status]);
  return (
    <div ref={kutia} tabIndex={-1} className={`scroll-mt-4 rounded-2xl border-2 p-5 ${TON[ton]}`}>
      <h2 className="text-xl font-bold leading-snug">{zaglavie}</h2>
      <div className="mt-1.5 space-y-2 leading-7 empty:hidden">{children}</div>
    </div>
  );
}
