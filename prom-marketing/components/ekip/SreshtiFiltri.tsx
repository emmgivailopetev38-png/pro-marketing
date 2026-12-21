import Link from "next/link";
import type { Chip, ChipTon } from "@/lib/team/sreshti-filtar-rules";

/**
 * Филтрите в „💜 Срещите“ (09.12.2026, Сезер): три реда чипове — кой е букнал, за
 * какво е, как е минала. Всеки чип е линк (работи и без JavaScript, адресът се
 * споделя), с броя си според другите два реда. На телефон редът се плъзга настрани.
 */

const ON: Record<ChipTon, string> = {
  cyan: "border-[var(--color-accent-cyan)] bg-[var(--color-accent-cyan)]/20 text-[var(--color-accent-cyan)]",
  sky: "border-sky-400/70 bg-sky-400/20 text-sky-100",
  violet: "border-violet-400/70 bg-violet-400/20 text-violet-100",
  emerald: "border-emerald-400/70 bg-emerald-400/20 text-emerald-100",
  amber: "border-amber-400/70 bg-amber-400/20 text-amber-100",
  rose: "border-rose-400/70 bg-rose-400/20 text-rose-100",
  neutral: "border-white/40 bg-white/10 text-[var(--color-text-primary)]",
};

const OFF = "border-white/10 bg-white/[0.02] text-[var(--color-text-secondary)] hover:border-white/25";

function Red({ ime, chips }: { ime: string; chips: Chip[] }) {
  return (
    <div role="group" aria-label={ime}>
      <p className="mb-1 text-[11px] text-[var(--color-text-tertiary)]">{ime}</p>
      <div className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map((c) => (
          <Link
            key={c.param ?? "vsichki"}
            href={c.href}
            scroll={false}
            aria-current={c.on ? "true" : undefined}
            data-chip={c.param ?? "vsichki"}
            className={`inline-flex min-h-11 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold ${c.on ? ON[c.ton] : OFF}`}
          >
            {c.label}
            <span className={`tabular-nums ${c.on ? "" : c.count === 0 ? "text-[var(--color-text-tertiary)] opacity-60" : "text-[var(--color-text-tertiary)]"}`}>{c.count}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function SreshtiFiltri({
  chips,
  pokazani,
  izchisti,
}: {
  chips: { bk: Chip[]; pr: Chip[]; st: Chip[] };
  /** колко срещи излизат с тези филтри */
  pokazani: number;
  /** линкът без филтри; null = филтрите вече са по подразбиране */
  izchisti: string | null;
}) {
  return (
    <section className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.02] p-3" aria-label="Филтри на срещите">
      <Red ime="Кой я букна" chips={chips.bk} />
      <Red ime="За какво е" chips={chips.pr} />
      <Red ime="Как е минала" chips={chips.st} />
      <p className="flex flex-wrap items-baseline justify-between gap-2 text-[11px] text-[var(--color-text-tertiary)]">
        <span>
          {pokazani} {pokazani === 1 ? "среща" : "срещи"} с тези филтри · последните 30 дни и предстоящите
        </span>
        {izchisti && (
          <Link href={izchisti} scroll={false} className="underline">
            ✕ изчисти филтрите
          </Link>
        )}
      </p>
    </section>
  );
}
