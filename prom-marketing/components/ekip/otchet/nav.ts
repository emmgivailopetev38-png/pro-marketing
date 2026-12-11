/** Адресите в „Отчет EOD“ — същата страница с други параметри (изгледът, седмицата, човекът). */
export interface OtchetNav {
  /** „/ekip/otchet“ (или страницата за преглед) */
  basePath: string;
  /** параметрите, които остават при всеки линк (в прегледа: ?rolya=&tema=) */
  keep?: Record<string, string>;
}

export function lnk(nav: OtchetNav, q: Record<string, string | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...(nav.keep ?? {}), ...q })) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `${nav.basePath}?${s}` : nav.basePath;
}

/** Общите бутони и полета — един вид навсякъде, поне 44 px за палеца. */
export const BTN = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold leading-tight transition-colors";
export const BTN_GLAVEN = `${BTN} border-[var(--color-accent-cyan)] bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)] hover:opacity-90 disabled:opacity-50`;
export const BTN_VTOR = `${BTN} border-white/15 text-[var(--color-text-secondary)] hover:border-[var(--color-accent-cyan)]/60 hover:text-[var(--color-accent-cyan)]`;
export const POLE =
  "w-full min-h-11 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-base text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent-cyan)]/60 sm:text-sm";

export function chip(on: boolean): string {
  return `inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap lg:min-h-9 ${
    on ? "border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]" : "border-white/10 text-[var(--color-text-secondary)] hover:bg-white/[0.04]"
  }`;
}
