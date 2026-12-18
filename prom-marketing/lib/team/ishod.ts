/**
 * Изходът на минала среща в календарите (18.12.2026, Ивайло: „да мога да връщаме календарите
 * и назад и да виждам назад какво се е случило“). Отделно от kalendar-rules.ts (там е
 * node:crypto), за да го ползват и клиентските компоненти.
 */

/** дошъл · не дошъл · отменена · без отбелязан изход */
export type Ishod = "doshal" | "nedoshal" | "otmenena" | "bez";

export function ishodNa(status: string): Ishod {
  if (status === "completed") return "doshal";
  if (status === "no_show") return "nedoshal";
  if (status === "cancelled" || status === "rejected") return "otmenena";
  return "bez";
}

export const ISHOD_ZNAK: Record<Ishod, string> = { doshal: "✅", nedoshal: "🙈", otmenena: "❌", bez: "⚠️" };
export const ISHOD_DUMA: Record<Ishod, string> = { doshal: "дойде", nedoshal: "не дойде", otmenena: "отменена", bez: "без отбелязан изход" };

/** Цветът на минала среща в клетка (същите класове в светлия GHL изглед са пренасочени). */
export const ISHOD_CLS: Record<Ishod, string> = {
  doshal: "border border-sky-400/50 bg-sky-500/15 font-semibold text-sky-100",
  nedoshal: "border border-rose-400/50 bg-rose-500/15 font-semibold text-rose-100",
  otmenena: "border border-orange-400/30 bg-orange-500/[0.07] text-orange-200 line-through decoration-orange-300/60",
  bez: "border border-amber-400/50 bg-amber-400/15 font-semibold text-amber-100",
};
