import { addDays } from "./otchet-rules";
import { SHEET_DNI, SHEET_START } from "./otchet-sheet-rules";

/**
 * „Влезе ли отчетът в таблицата на Рей?“ — чисти правила (16.12.2026).
 * ekip_eod.sheet_synced_at е „кога отчетът за последно е съгласуван с таблицата“: в двете посоки
 * (таблица → CRM при внасяне, CRM → таблица, когато следващото четене покаже, че няма какво да се
 * пише). Синхронът върви на всеки 5 минути.
 */
export const SINHRON_MINUTI = 5;
export const ZAPISANO_ZA_TABLICATA = `✅ Записано. В таблицата на Рей влиза до ${SINHRON_MINUTI} мин.`;

export type TablicaStatus = { vid: "vlezlo"; chas: string } | { vid: "chaka" };

/** „ЧЧ:ММ“ по София. */
export function chasSofia(iso: string): string {
  return new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}

/**
 * Статусът на реда: пренесено след последната промяна → „вътре в ЧЧ:ММ“, иначе чака.
 * null = няма какво да се показва (няма отчет, или денят е извън прозореца на синхрона).
 */
export function statusNaTablicata(a: { den: string; dnes: string; updatedAt: string | null; syncedAt: string | null; imaZapis: boolean }): TablicaStatus | null {
  if (!a.imaZapis) return null;
  const ot = addDays(a.dnes, -SHEET_DNI);
  if (a.den < SHEET_START || a.den < ot) return null;
  if (a.syncedAt) {
    const s = Date.parse(a.syncedAt);
    const u = a.updatedAt ? Date.parse(a.updatedAt) : NaN;
    if (Number.isFinite(s) && (!Number.isFinite(u) || s >= u)) return { vid: "vlezlo", chas: chasSofia(a.syncedAt) };
  }
  return { vid: "chaka" };
}

export function tekstNaStatusa(s: TablicaStatus): string {
  return s.vid === "vlezlo" ? `📄 В таблицата ✓ ${s.chas}` : `⏳ Влиза в таблицата до ${SINHRON_MINUTI} мин`;
}

/**
 * Кои отчети да се отбележат като пренесени след това пускане на синхрона: има отчет в CRM-а,
 * редът му вече е в таблицата (прочетен сега), планът няма да пише нищо в него и не е вече
 * отбелязан след последната промяна. Без право за писане от Рей не се отбелязва нищо.
 */
export function zaOtbelyazvane(a: {
  mozhePishe: boolean;
  zapisi: ReadonlyArray<{ k: string; updatedAt: string | null; syncedAt: string | null }>;
  vTablicata: ReadonlySet<string>;
  sPlanZaPisane: ReadonlySet<string>;
  provaleni: ReadonlySet<string>;
}): string[] {
  if (!a.mozhePishe) return [];
  const out: string[] = [];
  for (const z of a.zapisi) {
    if (!a.vTablicata.has(z.k) || a.sPlanZaPisane.has(z.k) || a.provaleni.has(z.k)) continue;
    const s = z.syncedAt ? Date.parse(z.syncedAt) : NaN;
    const u = z.updatedAt ? Date.parse(z.updatedAt) : NaN;
    if (Number.isFinite(s) && (!Number.isFinite(u) || s >= u)) continue;
    out.push(z.k);
  }
  return out;
}
