import { komisiona } from "@/lib/site/targovci";
import type { Komisiona } from "./rules";

/* „Моят екип“ (30.12.2026): кой под кого може да е и колко носи екипът. Чисти функции, без база;
   тестовете са в ekip-rules.test.ts. */

/** Линкът за покана: ред в afiliat_linkove. Не е в CELI, защото води партньор, а не клиент. */
export const CEL_POKANA = "/afiliat/registracia";
export const ETIKET_POKANA = "Покана за екипа ми";
export const ePokana = (cel: string | null | undefined): boolean => cel === CEL_POKANA;

export const MAX_POKANI_NA_DEN = 20;
export const MAX_POKANI = 200;
export const MAX_PROCENT_EKIP = 0.5;

export type PokanaSastoyanie = "chaka" | "v_ekipa" | "ima_profil" | "otkazana";

/** По id: кой е над него (null = никой). */
export type Vrazki = ReadonlyMap<string, string | null>;

/** Стига ли се нагоре от `ot` до `tarsen`. Спира и ако в базата вече има затворен кръг. */
export function eNagore(ot: string, tarsen: string, vrazki: Vrazki): boolean {
  const minati = new Set<string>();
  for (let x: string | null = ot; x && !minati.has(x); x = vrazki.get(x) ?? null) {
    if (x === tarsen) return true;
    minati.add(x);
  }
  return false;
}

/** Може ли `chovek` да мине под `nadreden`; null = може, иначе защо не. */
export function greshkaNadreden(chovek: string, nadreden: { id: string; enabled: boolean; test: boolean }, vrazki: Vrazki): string | null {
  if (chovek === nadreden.id) return "Никой не може да е под себе си.";
  if (!nadreden.enabled) return "Този профил е спрян и не може да има екип.";
  if (nadreden.test) return "Това е пробен профил и не може да има екип.";
  if (eNagore(nadreden.id, chovek, vrazki)) return "Става затворен кръг: избраният вече е в екипа под този човек.";
  return null;
}

export type ReshenieChovek = "sam" | "v_ekipa" | "drug_ekip" | "nad_men" | "ima_profil" | "chaka";

/** Какво става, когато партньор добави човек по телефон. Зает човек мести само Ивайло от админа. */
export function reshiChovek(v: {
  az: { id: string; phoneKey: string };
  phoneKey: string;
  /** профилът с този телефон, ако има */
  profil: { id: string; nadreden_id: string | null } | null;
  vrazki: Vrazki;
}): ReshenieChovek {
  if (v.phoneKey === v.az.phoneKey || v.profil?.id === v.az.id) return "sam";
  if (!v.profil) return "chaka";
  if (v.profil.nadreden_id === v.az.id) return "v_ekipa";
  if (v.profil.nadreden_id) return "drug_ekip";
  return eNagore(v.az.id, v.profil.id, v.vrazki) ? "nad_men" : "ima_profil";
}

/** Кой взима новия профил: каненият с линк, иначе най-старата чакаща покана за телефона му. */
export function izberiNadreden<T extends { id: string; phone_key: string; enabled: boolean; test: boolean }>(noviyPhoneKey: string, otLink: T | null, otPokani: readonly T[]): T | null {
  const mozhe = (a: T | null): a is T => !!a && a.enabled && !a.test && a.phone_key !== noviyPhoneKey;
  return [otLink, ...otPokani].find(mozhe) ?? null;
}

export interface SdelkaNaEkipa {
  created_at: string;
  komisiona: Pick<Komisiona, "baza" | "suma"> | null;
}

/** Парите на надредения от сделките на ЕДИН директно подчинен. Без зададен процент: 0. */
export function otChovek(procentEkip: number | null, nadredenOt: string | null, sdelki: readonly SdelkaNaEkipa[]): number {
  const ot = Date.parse(nadredenOt ?? "");
  if (!procentEkip || !(procentEkip > 0) || !Number.isFinite(ot)) return 0;
  let sbor = 0;
  for (const s of sdelki) {
    // komisiona съществува само за приета и спечелена сделка; без сума още се уточнява.
    if (s.komisiona?.suma == null || s.komisiona.baza == null) continue;
    if (Date.parse(s.created_at) <= ot) continue;
    sbor += komisiona(s.komisiona.baza, procentEkip);
  }
  return Math.round(sbor * 100) / 100;
}

export interface Podchinen {
  id: string;
  nadreden_id: string | null;
  nadreden_ot: string | null;
  /** клиентите на пробен профил не са истински и не носят пари */
  test: boolean;
}

/** Парите на `id` от целия му екип: само директно подчинените, само едно ниво. */
export function otEkipa(id: string, procentEkip: number | null, profili: readonly Podchinen[], sdelki: ReadonlyMap<string, readonly SdelkaNaEkipa[]>): number {
  const sbor = profili.filter((p) => p.nadreden_id === id && !p.test).reduce((s, p) => s + otChovek(procentEkip, p.nadreden_ot, sdelki.get(p.id) ?? []), 0);
  return Math.round(sbor * 100) / 100;
}

/** Само бройки: имената и телефоните на клиентите остават при този, който ги е довел. */
export interface BroikiChovek {
  id: string;
  klienti: number;
  sreshti: number;
  sdelki: number;
}

export function broikiNa(id: string, klienti: readonly { sastoyanie: string; status: string; imaSreshta: boolean }[]): BroikiChovek {
  const negovi = klienti.filter((k) => k.sastoyanie === "priet");
  return { id, klienti: negovi.length, sreshti: negovi.filter((k) => k.imaSreshta).length, sdelki: negovi.filter((k) => k.status === "zatvoren").length };
}

/** 0.05 → „5“, 0.075 → „7,5“ */
export const procentTekst = (p: number): string => String(Math.round(p * 10000) / 100).replace(".", ",");
