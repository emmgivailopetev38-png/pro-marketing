import { bezAvtomatiki } from "./afiliat";

/**
 * 16.12.2026 (оперативка): лийдовете, които във формата са отбелязали, че търсят
 * само безплатни неща, НЕ се звънят за продажба. Сезер им звъни и губи време
 * (мислят, че е обява за работа, нямат компютър). За 14 дни 24 от 37 лийда.
 *
 * Отговорът е в `meta_leads.field_data`: въпросът `investicia` („Как ще започнеш,
 * ако програмата е за теб?“) с опция `bezplatno`. По-общо: всеки отговор
 * `bezplatno` (в старата „Пари с AI“ е и на въпроса `cel` — „само безплатни материали“).
 */
export const BEZPLATNO_OTGOVOR = "bezplatno";

type FieldRow = { name?: unknown; values?: unknown };

/** true, ако човекът е отговорил във формата, че търси само безплатно. */
export function tarsiBezplatno(fieldData: unknown): boolean {
  if (!Array.isArray(fieldData)) return false;
  return fieldData.some((f: FieldRow) => {
    if (!f || typeof f !== "object" || !Array.isArray(f.values)) return false;
    return f.values.some((v) => typeof v === "string" && v.trim().toLowerCase() === BEZPLATNO_OTGOVOR);
  });
}

/** Етапите, в които човекът е още „нов/звънян“ — по-напред (среща, оферта, клиент) не се крие. */
const RANNI_ETAPI: ReadonlySet<string> = new Set(["lead", "contacted"]);

export interface BezplatnoKontekst {
  /** отговорът от формата е „само безплатно“ */
  bezplatno: boolean;
  stage: string | null | undefined;
  source: string | null | undefined;
  /** има записана или проведена среща */
  imaSreshta?: boolean;
  /** Ивайло или мениджърът изрично го е дал на човек от екипа */
  dadenRachno?: boolean;
}

/**
 * Да не се звъни ли за продажба на този човек? Изключенията (тогава се звъни):
 * вече има среща, етапът е след contacted, вписан на ръка от екипа или от афилиейт, или Ивайло/
 * мениджърът изрично го е дал на някого.
 */
export function neSeZvaniZaProdazhba(k: BezplatnoKontekst): boolean {
  if (!k.bezplatno) return false;
  if (bezAvtomatiki(k.source)) return false;
  if (k.stage && !RANNI_ETAPI.has(k.stage)) return false;
  if (k.imaSreshta) return false;
  if (k.dadenRachno) return false;
  return true;
}

/**
 * Кои картони търсят безплатно — по НАЙ-НОВАТА им Meta заявка (оставил ли е после
 * друга с „веднага“, вече не е „безплатно“). `zayavki` = активностите meta_lead на
 * картоните (contact_id, meta_lead_id, occurred_at); `sourceRef` = contacts.source_ref
 * за картоните без такава активност; `bezplatniLiidove` = meta_lead_id с отговор „безплатно“.
 */
export function kontaktiTarsyashtiBezplatno(
  zayavki: Array<{ contact_id: string; meta_lead_id: string | null; occurred_at: string }>,
  sourceRef: Map<string, string | null>,
  bezplatniLiidove: ReadonlySet<string>
): Set<string> {
  const nai = new Map<string, { ref: string; at: string }>();
  for (const z of zayavki) {
    if (!z.meta_lead_id) continue;
    const cur = nai.get(z.contact_id);
    if (!cur || z.occurred_at > cur.at) nai.set(z.contact_id, { ref: z.meta_lead_id, at: z.occurred_at });
  }
  const out = new Set<string>();
  for (const [id, z] of nai) if (bezplatniLiidove.has(z.ref)) out.add(id);
  for (const [id, ref] of sourceRef) if (!nai.has(id) && ref && bezplatniLiidove.has(ref)) out.add(id);
  return out;
}

/**
 * Дели един списък за звънене: `zvanene` остават в опашката, `bezplatno` излизат
 * от нея (показват се отделно, само за преглед). Редът се пази.
 */
export function razdeliZaZvanene<T extends { id: string; stage?: string | null; source?: string | null }>(
  rows: T[],
  bezplatniIds: ReadonlySet<string>,
  info: (c: T) => { imaSreshta?: boolean; dadenRachno?: boolean } = () => ({})
): { zvanene: T[]; bezplatno: T[] } {
  const zvanene: T[] = [];
  const bezplatno: T[] = [];
  for (const c of rows) {
    const skrii = neSeZvaniZaProdazhba({ bezplatno: bezplatniIds.has(c.id), stage: c.stage, source: c.source, ...info(c) });
    (skrii ? bezplatno : zvanene).push(c);
  }
  return { zvanene, bezplatno };
}

export const BEZPLATNO_ETIKET = "🆓 Търси безплатно";
export const BEZPLATNO_SEKCIA = "🆓 Търсят безплатно · не се звънят";
