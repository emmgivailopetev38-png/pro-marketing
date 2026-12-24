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

/**
 * Новият изглед на собственика („Реката“, 24.12.2026) помни избора си отделно: по старата
 * бисквитка продължава гледащият „Демо“, а собственикът може да има в нея стар светъл избор
 * и да не види новото. Без избор е тъмен.
 */
export const ADMIN_TEMA3_COOKIE = "admin_tema3";
export const ADMIN_TEMA3_PO_PODRAZBIRANE: Tema = "tamna";

/** Бисквитката на собственика → изгледът; непознатото пада на тъмния. */
export function adminTema3Ot(stoinost: string | null | undefined): Tema {
  return temaOt(stoinost, ADMIN_TEMA3_PO_PODRAZBIRANE);
}
