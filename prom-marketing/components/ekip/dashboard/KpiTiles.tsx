import Link from "next/link";
import { CalendarPlus, Handshake, Minus, PhoneCall, PhoneIncoming, TrendingDown, TrendingUp, UserCheck, Users, type LucideIcon } from "lucide-react";
import type { DashDenRed, DashKpi } from "@/lib/team/dashboard-types";
import { EK_CARD } from "@/components/ekip/ui";
import { num, pct } from "./format";
import { Sparkline } from "./Sparkline";
import type { SpisakMetrika } from "@/lib/team/spisak-metriki";
import { sl, type SpQ } from "./spisak-link";

const ICON: Record<DashKpi["key"], LucideIcon> = {
  liidove: Users,
  nabirania: PhoneCall,
  vdignali: PhoneIncoming,
  zapisani: CalendarPlus,
  showup: UserCheck,
  sdelki: Handshake,
};

/**
 * Всяка плочка води към „Откъде идва числото“ (15.12.2026) — точно редовете зад нея,
 * със същия период и човек. Процентите показват двете групи (числител и знаменател).
 */
const METRIKA: Record<DashKpi["key"], SpisakMetrika> = {
  liidove: "liidove",
  nabirania: "nabirania",
  vdignali: "vdignali",
  zapisani: "zapisani",
  showup: "showup",
  sdelki: "sdelki",
};

/** Серията за мини-тенденцията — от редовете „По дни“ (най-новият ден идва пръв → обръщаме). */
function seriya(key: DashKpi["key"], dni: DashDenRed[]): (number | null)[] {
  const r = [...dni].reverse();
  switch (key) {
    case "liidove":
      return r.map((d) => d.liidove);
    case "nabirania":
      return r.map((d) => d.nabirania);
    case "vdignali":
      return r.map((d) => (d.nabirania > 0 ? (100 * d.vdignali) / d.nabirania : null));
    case "zapisani":
      return r.map((d) => d.zapisani);
    case "showup":
      return r.map((d) => {
        const n = d.provedeni + d.neDoshli;
        return n > 0 ? (100 * d.provedeni) / n : null;
      });
    case "sdelki":
      return r.map((d) => d.sdelki);
  }
}

function Delta({ k }: { k: DashKpi }) {
  if (k.delta === null) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--color-text-tertiary)]">
        <Minus aria-hidden className="size-3.5 shrink-0" />
        <span>няма с какво да се сравни</span>
      </p>
    );
  }
  const r = Math.round(k.delta);
  if (r === 0) {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--color-text-secondary)]">
        <Minus aria-hidden className="size-3.5 shrink-0 text-[var(--tb-neutral)]" />
        <span>без промяна</span>
      </p>
    );
  }
  const up = r > 0;
  const good = up === k.nagoreEDobre;
  const Icon = up ? TrendingUp : TrendingDown;
  const ink = good ? "var(--tb-good-ink)" : "var(--tb-crit-ink)";
  const unit = k.vid === "procent" ? " п.п." : " %";
  return (
    <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--color-text-secondary)]">
      <Icon aria-hidden className="size-4 shrink-0" style={{ color: ink }} />
      <span className="min-w-0">
        <span className="font-semibold tabular-nums" style={{ color: ink }}>
          {up ? "+" : "−"}
          {Math.abs(r)}
          {unit}
        </span>{" "}
        спрямо преди
        <span className="sr-only">{good ? " (по-добре)" : " (по-зле)"}</span>
      </span>
    </p>
  );
}

/** Шестте числа в горния ред. С `dni` всяка плочка носи и мини-тенденция през периода. */
export function KpiTiles({ kpi, dni, sq }: { kpi: DashKpi[]; dni?: DashDenRed[]; sq?: SpQ }) {
  return (
    <section aria-label="Главните числа" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpi.map((k) => {
        const Icon = ICON[k.key] ?? Users;
        const value = k.vid === "procent" ? pct(k.value) : num(k.value);
        const predi = k.vid === "procent" ? pct(k.predi) : num(k.predi);
        const href = sl(sq, METRIKA[k.key]);
        const link = href ? { href, title: "Виж кои са — редовете зад числото" } : null;
        const inner = (
          <>
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-normal leading-5 text-[var(--color-text-secondary)]">{k.label}</p>
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--color-accent-cyan)]/10 text-[var(--color-accent-cyan)]">
                <Icon className="size-4" />
              </span>
            </div>
            <p className="mt-1 text-[28px] font-semibold leading-tight tabular-nums text-[var(--color-text-primary)] decoration-[var(--color-accent-cyan)] underline-offset-4 group-hover:underline sm:text-[30px]">{value}</p>
            <Delta k={k} />
            {k.poyasnenie && <p className="mt-0.5 text-xs leading-4 text-[var(--color-text-tertiary)]">{k.poyasnenie}</p>}
            {link && <p className="mt-1 hidden text-[11px] text-[var(--color-accent-cyan)] group-hover:block">→ виж кои са</p>}
            {dni && (
              <div className="mt-2">
                <Sparkline points={seriya(k.key, dni)} />
              </div>
            )}
          </>
        );
        const title = `${k.label}: ${value} · преди: ${predi}`;
        return link ? (
          <Link key={k.key} href={link.href} aria-label={`${k.label} — ${link.title.toLowerCase()}`} className="group block min-w-0 rounded-2xl focus-visible:outline-none">
            <article className={`${EK_CARD} h-full transition group-hover:ring-1 group-hover:ring-[var(--color-accent-cyan)]/50 group-focus-visible:ring-2 group-focus-visible:ring-[var(--color-accent-cyan)]`} title={`${title} · ${link.title.toLowerCase()}`}>
              {inner}
            </article>
          </Link>
        ) : (
          <article key={k.key} aria-label={k.label} className={`${EK_CARD} min-w-0`} title={title}>
            {inner}
          </article>
        );
      })}
    </section>
  );
}
