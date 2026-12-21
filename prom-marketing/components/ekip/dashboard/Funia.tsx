import type { DashStapka } from "@/lib/team/dashboard-types";
import { EK_CARD } from "@/components/ekip/ui";
import { num, pct } from "./format";
import { SecHead, Tip } from "./Tip";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import { sl, type SpQ } from "./spisak-link";

/** „Фуния на периода“ — един цвят върху сива пътечка; ширината е спрямо първата стъпка. */
export function Funia({ funia, sq }: { funia: DashStapka[]; sq?: SpQ }) {
  const base = funia[0]?.value ?? 0;
  const summary = funia.map((s) => `${s.label} ${num(s.value)}`).join(", ");
  return (
    <section className={EK_CARD}>
      <SecHead title="Фуния на периода" sub="От набиранията до сделките — всяка стъпка спрямо първата." />
      {base === 0 && funia.every((s) => s.value === 0) ? (
        <p className="py-6 text-center text-sm text-[var(--color-text-secondary)]">Няма движение в този период.</p>
      ) : (
        <ol aria-label={`Фуния: ${summary}`} className="space-y-2.5">
          {funia.map((s, i) => {
            const w = base > 0 ? Math.min(100, (s.value / base) * 100) : 0;
            const tip = `${s.label}: ${num(s.value)}${s.otPredishnata !== null ? ` · ${pct(s.otPredishnata)} от горното` : ""}${i > 0 && base > 0 ? ` · ${pct(w)} от ${funia[0].label.toLowerCase()}` : ""}`;
            return (
              <li key={s.key} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 sm:grid-cols-[8rem_1fr_auto]">
                <span className="truncate text-[13px] text-[var(--color-text-secondary)]" title={s.label}>
                  {s.label}
                </span>
                <span tabIndex={0} role="img" aria-label={tip} title={tip} className="group relative block h-3 rounded-[4px] bg-[var(--tb-track)] outline-offset-2">
                  {s.value > 0 && <span aria-hidden className="block h-full rounded-[4px]" style={{ width: `max(2px, ${w}%)`, background: "var(--tb-s1)" }} />}
                  <Tip align={i === 0 ? "left" : "center"}>{tip}</Tip>
                </span>
                <span className="min-w-[4.5rem] text-right leading-tight">
                  <span className="block text-sm font-semibold tabular-nums text-[var(--color-text-primary)]">
                    <ChisloLink href={sl(sq, s.key)} title={s.label} hint={false}>
                      {num(s.value)}
                    </ChisloLink>
                  </span>
                  {s.otPredishnata !== null && <span className="block text-[11px] tabular-nums text-[var(--color-text-tertiary)]">{pct(s.otPredishnata)} от горното</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
