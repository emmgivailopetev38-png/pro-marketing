import type { LeadTouch } from "./liidove-rules";

/** Един ред от историята, готов за екрана: датата вече е форматирана на сървъра. */
export interface IstoriaRed {
  koga: string;
  by: string | null;
  title: string;
  story: string | null;
}

/** LeadTouch → редове за екрана (датата по софийско време, разказът или null). */
export function istoriaZaEkrana(h: readonly LeadTouch[], fmt: (iso: string) => string): IstoriaRed[] {
  return h.map((t) => ({ koga: fmt(t.at), by: t.by ?? null, title: t.title, story: t.story?.trim() ? t.story : null }));
}

/** Надписът на свитата история: „история · 5 · 📝 2 с разказ“. */
export function istoriaNadpis(broi: number, sRazkaz: number): string {
  return `история · ${broi}${sRazkaz > 0 ? ` · 📝 ${sRazkaz} с разказ` : ""}`;
}
