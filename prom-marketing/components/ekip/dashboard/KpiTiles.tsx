import { CalendarPlus, Handshake, Minus, PhoneCall, PhoneIncoming, TrendingDown, TrendingUp, UserCheck, Users, type LucideIcon } from "lucide-react";
import type { DashKpi } from "@/lib/team/dashboard-types";
import { EK_CARD } from "@/components/ekip/ui";
import { num, pct } from "./format";

const ICON: Record<DashKpi["key"], LucideIcon> = {
  liidove: Users,
  nabirania: PhoneCall,
  vdignali: PhoneIncoming,
  zapisani: CalendarPlus,
  showup: UserCheck,
  sdelki: Handshake,
};

function Delta({ k }: { k: DashKpi }) {
  if (k.delta === null) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--color-text-tertiary)]">
        <Minus aria-hidden className="size-3.5 shrink-0" />
        <span className="truncate">няма с какво да се сравни</span>
      </p>
    );
  }
  const r = Math.round(k.delta);
  if (r === 0) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--color-text-secondary)]">
        <Minus aria-hidden className="size-3.5 shrink-0 text-[var(--tb-neutral)]" />
        <span className="truncate">без промяна</span>
      </p>
    );
  }
  const up = r > 0;
  const good = up === k.nagoreEDobre;
  const Icon = up ? TrendingUp : TrendingDown;
  const unit = k.vid === "procent" ? " п.п." : " %";
  const txt = `${up ? "+" : "−"}${Math.abs(r)}${unit} спрямо преди`;
  return (
    <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--color-text-secondary)]">
      <Icon aria-hidden className="size-4 shrink-0" style={{ color: good ? "var(--tb-good)" : "var(--tb-crit)" }} />
      <span className="truncate">
        {txt}
        <span className="sr-only">{good ? " (по-добре)" : " (по-зле)"}</span>
      </span>
    </p>
  );
}

/** Шестте числа в горния ред. */
export function KpiTiles({ kpi }: { kpi: DashKpi[] }) {
  return (
    <section aria-label="Главните числа" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpi.map((k) => {
        const Icon = ICON[k.key] ?? Users;
        const value = k.vid === "procent" ? pct(k.value) : num(k.value);
        const predi = k.vid === "procent" ? pct(k.predi) : num(k.predi);
        return (
          <article key={k.key} aria-label={k.label} className={`${EK_CARD} min-w-0`} title={`${k.label}: ${value} · преди: ${predi}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-normal leading-5 text-[var(--color-text-secondary)]">{k.label}</p>
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--color-accent-cyan)]/10 text-[var(--color-accent-cyan)]">
                <Icon className="size-4" />
              </span>
            </div>
            <p className="mt-1 text-[28px] font-semibold leading-tight tabular-nums text-[var(--color-text-primary)] sm:text-[30px]">{value}</p>
            <Delta k={k} />
            {k.poyasnenie && <p className="mt-0.5 truncate text-xs text-[var(--color-text-tertiary)]">{k.poyasnenie}</p>}
          </article>
        );
      })}
    </section>
  );
}
