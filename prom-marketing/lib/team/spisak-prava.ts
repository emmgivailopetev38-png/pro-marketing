/**
 * Кой какво отваря в „Откъде идва числото“ (/ekip/spisak) — чисто правило, без база.
 *
 * Списъкът показва имената зад числото, затова не може да дава повече от таблата, от които се идва:
 *  · собственикът и всеки с „Табло“ или „Отчет EOD“ → „пълен“: както „Табло“ (то не ограничава
 *    член до своите числа; личните срещи на Ивайло и чуждите пари се крият при четенето);
 *  · само „Напредък“ → „свои“: единствено обажданията, и то САМО собствените (kto = своя slug,
 *    каквото и да пише в адреса); метрики със срещи, лийдове, сделки или оферти → отказ;
 *  · само „Маркетинг“ или нищо от горните → „няма“ (в „Маркетинг“ числата не са линкове).
 * Непознат или неразрешен параметър → собственото или отказ, никога „всички“.
 */
import { iztochnikZaEkipa } from "./karton-rules";
import { canSee } from "./roles";
import type { SpisakFiltri, SpisakMetrika } from "./spisak-metriki";
import type { TeamMember } from "./types";

export type SpisakDostap = { vid: "pulen" } | { vid: "svoi"; slug: string } | { vid: "nyama" };

type Actor = { kind: "owner" } | { kind: "member"; slug: string; member: Pick<TeamMember, "role" | "permissions" | "org"> };

/** Метриките за собствените обаждания (както ги води „Напредък“). */
export const SVOI_METRIKI: ReadonlySet<SpisakMetrika> = new Set<SpisakMetrika>(["nabirania", "vdignali", "razgovori", "followup", "dqobazhdane", "uebinar"]);

export function spisakDostap(actor: Actor): SpisakDostap {
  if (actor.kind === "owner") return { vid: "pulen" };
  if (canSee(actor.member, "dashboard") || canSee(actor.member, "otchet")) return { vid: "pulen" };
  if (canSee(actor.member, "napredak") && actor.slug) return { vid: "svoi", slug: actor.slug };
  return { vid: "nyama" };
}

/**
 * Филтрите, които този зрител реално получава; null = отказ.
 * `poznati` — ключовете на хората от таблото: непознат ?kto= не става „всички“.
 */
export function spisakFiltriZa(d: SpisakDostap, f: SpisakFiltri, poznati: ReadonlySet<string>): SpisakFiltri | null {
  if (d.vid === "nyama") return null;
  if (d.vid === "svoi") {
    if (!SVOI_METRIKI.has(f.m) || !poznati.has(d.slug)) return null;
    return { m: f.m, kto: d.slug, zapisal: null, vodi: null, proizhod: null, produkt: null };
  }
  if (f.kto && !poznati.has(f.kto)) return null;
  return f;
}

/** Метриките без срещи: лийдовете, обажданията, сделките и офертите. */
const BEZ_SRESHTI: ReadonlySet<SpisakMetrika> = new Set<SpisakMetrika>(["liidove", ...SVOI_METRIKI, "sdelki", "oferti"]);

/** Изгледът на члена крие личните срещи на Ивайло (както „Табло“) — казва се под числото само тогава. */
export function bezLichniSreshti(actorKind: "owner" | "member", m: SpisakMetrika): boolean {
  return actorKind === "member" && !BEZ_SRESHTI.has(m);
}

/** Така излиза редът на личен контакт на Ивайло пред член на екипа: брои се, но без име и без линк. */
export const LICHEN_KONTAKT = "Личен контакт на Ивайло";

/**
 * Личните контакти на Ивайло (източник извън тези на екипа, karton-rules.ts) са скрити в „Лийдове“ и в картона.
 * В списъка зад числото редът им остава (бройката = плочката), но членът не вижда кой е.
 */
export function skritZaChlen(actorKind: "owner" | "member", source: string | null | undefined): boolean {
  return actorKind !== "owner" && !iztochnikZaEkipa(source);
}
