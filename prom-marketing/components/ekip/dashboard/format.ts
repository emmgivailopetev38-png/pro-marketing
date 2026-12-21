/** Дребните формати на „Табло“ — едно място, за да изглеждат числата навсякъде еднакво. */

const NF = new Intl.NumberFormat("bg-BG", { maximumFractionDigits: 0 });

/** Брой: „1 234“; null → „—“. */
export function num(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return NF.format(Math.round(n));
}

/** Процент 0–100: „38 %“; null → „—“. */
export function pct(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `${NF.format(Math.round(n))} %`;
}

/** Сума в евро: „1 800 €“; null → „—“. */
export function eur(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return `${n.toLocaleString("bg-BG", { maximumFractionDigits: 0 })} €`;
}

/** Със знак: „+12“, „−3“, „0“. */
export function signed(n: number): string {
  const r = Math.round(n);
  if (r > 0) return `+${NF.format(r)}`;
  if (r < 0) return `−${NF.format(Math.abs(r))}`;
  return "0";
}

/** a ÷ b в проценти (0–100) или null, ако b е 0. */
export function share(a: number, b: number): number | null {
  return b > 0 ? (a / b) * 100 : null;
}

/** Час по София: „14:05“. */
export function chasSofia(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

/** Цветът на лентата Show-up: зелено от 60 % нагоре, жълто 40–59 %, червено под 40 %. */
export function showupBoya(v: number): string {
  return v >= 60 ? "var(--tb-good)" : v >= 40 ? "var(--tb-warn)" : "var(--tb-crit)";
}

/** Адресът на таблото със същия период и групиране, само с друг човек (null = целият екип). */
export function ktoHref(basePath: string, params: { p?: string; ot?: string; do?: string; gr?: string }, kto: string | null): string {
  return dashHref(basePath, { p: params.p, ot: params.ot, do: params.do, gr: params.gr, kto });
}

/** Адрес към таблото с дадените параметри (празните се пропускат). */
export function dashHref(basePath: string, q: Record<string, string | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}

/** Общите класове за таблиците — еднакви навсякъде. */
export const TB = {
  wrap: "overflow-x-auto",
  table: "w-full border-collapse text-sm",
  th: "whitespace-nowrap px-2.5 py-2 text-right text-xs font-medium text-[var(--color-text-secondary)]",
  thFirst: "sticky left-0 z-[1] whitespace-nowrap bg-[var(--tb-gap)] px-2.5 py-2 text-left text-xs font-medium text-[var(--color-text-secondary)]",
  td: "whitespace-nowrap px-2.5 py-2 text-right tabular-nums",
  tdFirst: "sticky left-0 z-[1] whitespace-nowrap bg-[var(--tb-gap)] px-2.5 py-2 text-left",
} as const;
