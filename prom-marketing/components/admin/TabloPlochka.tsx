// Плочка за „Преглед“ (/admin) в езика на екипното „Табло“ (components/ekip/dashboard/KpiTiles.tsx):
// етикет + икона, едро число, цветна промяна спрямо преди, дребно пояснение и отдолу
// мини-тенденция (Sparkline) или лента с процент (светофар). Стои върху cc-kpi, за да
// следва и тъмната, и светлата тема. KpiCard остава непипнат — ползва се и другаде.
import Link from "next/link";
import type { CSSProperties } from "react";
import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { Sparkline } from "@/components/ekip/dashboard/Sparkline";

const DOBRE = "#35c08c";
const ZLE = "#e2574e";

export interface TabloPromyana {
  /** „+12 %“, „−3 п.п.“, „+4“ — вече форматирано */
  text: string;
  /** true → нагоре и добре (зелено), false → лошо (червено), null → без промяна */
  dobre: boolean | null;
  /** посоката на стрелката: 1 нагоре, −1 надолу, 0 без промяна */
  posoka: 1 | -1 | 0;
}

export interface TabloPlochkaProps {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  /** акцентът на плочката (лентата горе в cc-kpi, линията на тенденцията) */
  color?: string;
  promyana?: TabloPromyana | null;
  /** мини-тенденция през периода; дни без стойност се прескачат */
  trend?: (number | null)[];
  /** лента 0–100 под числото; цветът е светофар, ако не е подаден barColor */
  bar?: number | null;
  barColor?: string;
  href?: string;
  title?: string;
}

/** Светофарът на лентата: зелено от 60 %, жълто 40–59 %, червено под 40 % — същите прагове като show-up лентите в /ekip (ShowMeter), за да значат цветовете едно и също навсякъде. */
function svetofar(v: number): string {
  return v >= 60 ? DOBRE : v >= 40 ? "#e5c069" : ZLE;
}

function Promyana({ p }: { p: TabloPromyana | null | undefined }) {
  if (p === undefined) return null;
  if (p === null) {
    return (
      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--color-text-tertiary)]">
        <Minus aria-hidden className="size-3 shrink-0" />
        <span>няма с какво да се сравни</span>
      </p>
    );
  }
  if (p.posoka === 0) {
    return (
      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)]">
        <Minus aria-hidden className="size-3 shrink-0" />
        <span>без промяна</span>
      </p>
    );
  }
  const Icon = p.posoka > 0 ? TrendingUp : TrendingDown;
  const ink = p.dobre === null ? undefined : p.dobre ? DOBRE : ZLE;
  return (
    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)]">
      <Icon aria-hidden className="size-3.5 shrink-0" style={{ color: ink }} />
      <span>
        <b className="font-semibold tabular-nums" style={{ color: ink }}>
          {p.text}
        </b>{" "}
        спрямо преди
        {p.dobre !== null && <span className="sr-only">{p.dobre ? " (по-добре)" : " (по-зле)"}</span>}
      </span>
    </p>
  );
}

export function TabloPlochka({ label, value, hint, icon: Icon, color, promyana, trend, bar, barColor, href, title }: TabloPlochkaProps) {
  const akcent = color ?? "#d9a74a";
  const barV = bar === null || bar === undefined || !Number.isFinite(bar) ? null : Math.max(0, Math.min(100, bar));
  const body = (
    <div
      className="cc-kpi flex h-full flex-col p-4"
      style={{ "--kpi": akcent, "--tb-s1": akcent } as CSSProperties}
      title={title ?? `${label}: ${value}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] leading-4 text-[var(--color-text-secondary)]">{label}</p>
        {Icon && (
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-md" style={{ color: akcent, background: `${akcent}1a` }}>
            <Icon className="size-3.5" strokeWidth={1.9} />
          </span>
        )}
      </div>
      <p className="mt-1 font-mono text-[26px] font-bold leading-tight tabular-nums text-[var(--color-text-primary)]">{value}</p>
      <Promyana p={promyana} />
      {hint && <p className="mt-0.5 text-[11px] leading-tight text-[var(--color-text-tertiary)]">{hint}</p>}
      <div className="mt-auto">
        {barV !== null && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border-default)]" role="presentation">
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, barV)}%`, background: barColor ?? svetofar(barV) }} />
          </div>
        )}
        {trend && trend.length > 1 && (
          <div className="mt-2">
            <Sparkline points={trend} />
          </div>
        )}
      </div>
    </div>
  );
  if (!href) return body;
  return (
    <Link href={href} className="block h-full rounded-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-cyan)]/60">
      {body}
    </Link>
  );
}

/** Промяна в % за брой (null, ако преди е 0) — като DashKpi.delta на екипното табло. */
export function promyanaOtDelta(delta: number | null, vid: "broi" | "procent", nagoreEDobre = true): TabloPromyana | null {
  if (delta === null || !Number.isFinite(delta)) return null;
  const r = Math.round(delta);
  if (r === 0) return { text: "0", dobre: null, posoka: 0 };
  const up = r > 0;
  return {
    text: `${up ? "+" : "−"}${Math.abs(r)}${vid === "procent" ? " п.п." : " %"}`,
    dobre: up === nagoreEDobre,
    posoka: up ? 1 : -1,
  };
}

/** Промяна в бройки („+4“ / „−2“) — за числата, които досега идваха като delta в KpiCard. */
export function promyanaBroi(delta: number, nagoreEDobre = true): TabloPromyana {
  if (delta === 0) return { text: "0", dobre: null, posoka: 0 };
  const up = delta > 0;
  return { text: `${up ? "+" : "−"}${Math.abs(delta)}`, dobre: up === nagoreEDobre, posoka: up ? 1 : -1 };
}
