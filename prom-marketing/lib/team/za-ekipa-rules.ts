/**
 * Чии са лийдовете — чисти правила, без база (17.12.2026).
 *
 * Ивайло: „каквото вкарвам аз — само при мен“; при Sales екипа на Рей — „само тези от сайта,
 * които се букват, и от Meta рекламите“ + „които те си добавят“. Източниците — в karton-rules.ts.
 *
 * Картон с друг източник е на екипа само ако:
 *  - има Meta заявка: за личните на Ивайло (hermes/manual) — само ако картонът е роден от нея
 *    (35-те, внесени от Хермес на 11.09.2026); личен, попълнил формата после, остава личен.
 *    За всички други (стар картон от сайта, Ели…) — всяка Meta заявка; или
 *  - последната следа „чий е“ (team_assigned без cancelled/noshow/relead — те не сменят чий е
 *    човекът) е „даден на екипа“ или към клоузър (записал се от сайта); или
 *  - води го човек от екипа (owner_id) — започнатите сделки не изчезват.
 */
import { IZTOCHNICI_ZA_EKIPA, iztochnikZaEkipa } from "./karton-rules";
import { isManualGive } from "./ivailo-rules";

export { iztochnikZaEkipa };

/** Същото като филтър към contacts: `.or(orZaEkipa(izklyucheniya))`. */
export function orZaEkipa(izklyucheniya: ReadonlySet<string>): string {
  const osnova = `source.in.(${IZTOCHNICI_ZA_EKIPA.join(",")}),source.like.uebinar*`;
  return izklyucheniya.size > 0 ? `${osnova},id.in.(${[...izklyucheniya].join(",")})` : osnova;
}

/** Роден от тази заявка: заявката е в рамките на денонощие от създаването на картона. */
export function rodenOtZayavka(createdAt: string, zayavkaAt: string): boolean {
  const a = new Date(createdAt).getTime();
  const b = new Date(zayavkaAt).getTime();
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 86_400_000;
}

export interface IzvanKontakt {
  id: string;
  source: string | null;
  created_at: string;
  owner_id: string | null;
}

/** Личните на Ивайло — Meta заявка по-късно не ги дава на екипа. */
const LICHNI: ReadonlySet<string> = new Set(["hermes", "manual"]);
/** Следи, които не сменят чий е човекът: отказа/не дойде на среща, пак остави данни. */
const NE_SMENYAT: ReadonlySet<unknown> = new Set(["cancelled", "noshow", "relead"]);
export interface IzvanAkt {
  contact_id: string;
  activity_type: string;
  occurred_at: string;
  metadata: Record<string, unknown> | null;
}

/**
 * Картоните с „чужд“ източник, които все пак са на екипа (виж горе).
 * `aktivnosti` = meta_lead и team_assigned на тези картони; `ekip` = id-тата на хората от екипа (без Ивайло).
 */
export function izklyucheniyaZaEkipa(kontakti: IzvanKontakt[], aktivnosti: IzvanAkt[], ekip: ReadonlySet<string>): Set<string> {
  const byId = new Map(kontakti.map((c) => [c.id, c]));
  const out = new Set<string>();
  const posledenMarker = new Map<string, IzvanAkt>();
  for (const a of aktivnosti) {
    const c = byId.get(a.contact_id);
    if (!c) continue;
    if (a.activity_type === "meta_lead" && (!LICHNI.has((c.source ?? "").trim()) || rodenOtZayavka(c.created_at, a.occurred_at))) {
      out.add(c.id);
    }
    if (a.activity_type === "team_assigned" && !NE_SMENYAT.has(a.metadata?.kind)) {
      const prev = posledenMarker.get(c.id);
      if (!prev || a.occurred_at > prev.occurred_at) posledenMarker.set(c.id, a);
    }
  }
  for (const [id, m] of posledenMarker) {
    const md = m.metadata ?? {};
    const kamKlouzar = md.kind === "sales" && md.taken !== true && typeof md.to_member_id === "string" && ekip.has(md.to_member_id);
    if (isManualGive(m) || kamKlouzar) out.add(id);
  }
  for (const c of kontakti) if (c.owner_id && ekip.has(c.owner_id)) out.add(c.id);
  return out;
}

/** За екипа ли е картонът. */
export function eZaEkipa(c: { id: string; source: string | null | undefined }, izklyucheniya: ReadonlySet<string>): boolean {
  return iztochnikZaEkipa(c.source) || izklyucheniya.has(c.id);
}
