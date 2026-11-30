/**
 * Общият вид на /ekip (30.11.2026): едно заглавие на страница, еднакви
 * заглавия на секции, еднакви карти и баджове. Само представяне — нищо тук
 * не носи логика, за да изглеждат всички екрани като една система.
 */

/** Заглавие на секция — един размер и отстояние навсякъде; цветът идва отвън. */
export const EK_H2 = "text-sm font-semibold uppercase tracking-[0.15em]";

/** Обикновена карта — същата рамка и фон на всеки екран. */
export const EK_CARD = "rounded-2xl border border-white/10 bg-white/[0.03] p-4";

/** „Няма нищо тук“ — празно състояние. */
export const EK_EMPTY = "rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-[var(--color-text-secondary)]";

export type EkTone = "amber" | "rose" | "violet" | "emerald" | "sky" | "cyan" | "neutral";

const TONE: Record<EkTone, string> = {
  amber: "border-amber-400/45 bg-amber-400/10 text-amber-200",
  rose: "border-rose-400/45 bg-rose-400/10 text-rose-200",
  violet: "border-violet-400/45 bg-violet-400/10 text-violet-200",
  emerald: "border-emerald-400/45 bg-emerald-400/10 text-emerald-200",
  sky: "border-sky-400/45 bg-sky-400/10 text-sky-200",
  cyan: "border-[var(--color-accent-cyan)]/45 bg-[var(--color-accent-cyan)]/10 text-[var(--color-accent-cyan)]",
  neutral: "border-white/15 bg-white/[0.04] text-[var(--color-text-secondary)]",
};

/** Бадж/статус: ⚠️ винаги amber, ❌/🙈 rose, ✅ emerald, 📵 neutral — един и същи вид. */
export function ekBadge(tone: EkTone): string {
  return `inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-5 ${TONE[tone]}`;
}

/** Заглавието на страницата: едро, с един ред „какво е това“ отдолу. */
export function EkPageHead({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
