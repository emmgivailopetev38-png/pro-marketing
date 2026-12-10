/**
 * Изгледът на /admin (10.12.2026) — същото правило като в /ekip (lib/team/tema.ts),
 * само с отделна бисквитка, за да може собственикът да има един изглед тук и друг в
 * екипната зона. „svetla“ = светлото платно по модела на GoHighLevel
 * (app/admin/(protected)/admin-ghl.css), „tamna“ = тъмният команден център.
 */
import { temaOt, type Tema } from "@/lib/team/tema";

export { drugataTema, type Tema } from "@/lib/team/tema";

export const ADMIN_TEMA_COOKIE = "admin_tema";

/** Какво вижда собственикът, ако още не е избирал. */
export const ADMIN_TEMA_PO_PODRAZBIRANE: Tema = "svetla";

/** Стойността на бисквитката (или data-tema) → изгледът; непознатото пада на светлия. */
export function adminTemaOt(stoinost: string | null | undefined): Tema {
  return temaOt(stoinost, ADMIN_TEMA_PO_PODRAZBIRANE);
}
