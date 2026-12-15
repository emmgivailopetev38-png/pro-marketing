/**
 * „До 7 опита“ (15.12.2026, Ивайло: „при Сезер за follow-up трябва да му излизат до 7 пъти
 * да им се звъни“). Чисти правила, без база и без "server-only" — тестват се и ги ползва картата.
 *
 * Броячът: обажданията на екипа (активност `call` с metadata.team) от последния НОВ ПОВОД
 * насам. Нов повод = човекът сам е направил нещо (нова заявка/форма, записване за уебинар,
 * отговор по имейл/Viber/WhatsApp) или картонът е даден наново на екипа (маркер
 * `team_assigned`: от Ивайло, отказана/пропусната среща, пак оставени данни, „↩ Върни“).
 * Ели (гласовият агент) и Ивайло не се броят.
 *
 * Стълбата за „Не вдигна“ (когато човекът не е избрал час): 2-ри опит след 3 ч (извън
 * 09:00–18:00 или в почивен ден → следващия работен ден 10:00), 3-ти на следващия работен
 * ден 10:00, 4-ти на следващия работен ден 15:00, 5-ти след 2 дни, 6-ти след 3 дни, 7-ми след
 * 5 дни (10:00; уикенд → понеделник).
 *
 * Изчерпване: 7-ият опит е „не вдигна“ → картата излиза от опашката с маркер `izcherpan`
 * („7 опита без отговор“). Етапът НЕ се пипа — не е отказ и не е „не е за нас“. Връща се
 * с „↩ Върни в опашката“ (нов маркер `team_assigned` с vrnat = true → броячът тръгва от 0).
 */
import { TZ, dayKey, ePraznik, nextWorkingDayAt } from "@/lib/contacts/followup";
import { daysLaterAt, isWeekend } from "./retry-rules";
import { isKonsultant } from "./types";

export const MAX_OPITI = 7;

/** Маркерът „7 опита без отговор“ — не е опит за контакт. */
export const IZCHERPAN_TYPE = "izcherpan";

/** Ескалацията към Ивайло чака, докато просрочването на насроченото е до толкова работни дни. */
export const STALBA_TOLERANS_RABOTNI_DNI = 2;

/** Действия на самия човек — нов повод, броячът тръгва от 0. */
export const SIGNAL_TYPES = [
  "meta_lead",
  "website_form",
  "uebinar_registration",
  "email_received",
  "viber_received",
  "whatsapp_received",
] as const;
const SIGNALS: ReadonlySet<string> = new Set(SIGNAL_TYPES);

export interface OpitRow {
  contact_id: string;
  activity_type: string;
  occurred_at: string;
  metadata: Record<string, unknown> | null;
}

export interface OpitInfo {
  /** обажданията на екипа от последния нов повод */
  opit: number;
  /** кога е изчерпан; null = не е (или е върнат / звъняно е след това) */
  izcherpanAt: string | null;
}

/** Обаждане на човек от екипа (не напомняне за уебинара, не готово съобщение за среща). */
export function isTeamCall(r: Pick<OpitRow, "activity_type" | "metadata">): boolean {
  const m = r.metadata ?? {};
  return r.activity_type === "call" && m.team === true && m.napomnyane !== true && m.booking_msg !== true;
}

/** Нов повод: човекът сам е направил нещо или картонът е даден наново на екипа. */
export function isNovPovod(r: Pick<OpitRow, "activity_type" | "metadata">): boolean {
  if (SIGNALS.has(r.activity_type)) return true;
  // „sales“ = даден на продавач (owner_id) — не е маркер за опашката за звънене.
  return r.activity_type === "team_assigned" && r.metadata?.kind !== "sales";
}

/**
 * Редовете идват НИЗХОДЯЩО по време, смесени за много картони. Маркерът `izcherpan` важи,
 * докато след него няма ново обаждане на екипа или картонът не е даден наново на екипа.
 * Сигнал от човека само нулира брояча.
 */
export function opitiPoKontakt(rows: OpitRow[]): Map<string, OpitInfo> {
  const out = new Map<string, OpitInfo>();
  const stopped = new Set<string>();
  const touched = new Set<string>();
  const nulirano = new Set<string>();
  for (const r of rows) {
    const id = r.contact_id;
    if (stopped.has(id)) continue;
    const cur = out.get(id) ?? { opit: 0, izcherpanAt: null };
    out.set(id, cur);
    if (isNovPovod(r)) {
      // Даден наново на екипа: всичко по-старо (и маркерът „изчерпан“) вече не важи.
      if (r.activity_type === "team_assigned") {
        stopped.add(id);
        continue;
      }
      // Сигнал от човека (форма, отговор, уебинар): броячът тръгва от 0, но маркерът остава,
      // докато екипът не поеме картата. Иначе изчерпаният изчезва и от „Изчерпани“, и от
      // опашката, защото изчерпването е изчистило followup_status.
      nulirano.add(id);
      continue;
    }
    if (r.activity_type === IZCHERPAN_TYPE) {
      if (!touched.has(id) && !cur.izcherpanAt) cur.izcherpanAt = r.occurred_at;
      continue;
    }
    if (isTeamCall(r)) {
      if (!nulirano.has(id)) cur.opit += 1;
      touched.add(id);
    }
  }
  return out;
}

/** Изчерпва ли се картонът с този опит: седмият (или по-нататъшен) и пак „не вдигна“. */
export function izcherpvaSe(napravenOpit: number, noAnswer: boolean): boolean {
  return noAnswer && napravenOpit >= MAX_OPITI;
}

function sofiaMinutes(at: Date, tz: string = TZ): number {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(at)
    .reduce<Record<string, string>>((acc, x) => ((acc[x.type] = x.value), acc), {});
  return Number(p.hour) * 60 + Number(p.minute);
}

/**
 * Кога е следващият опит по стълбата след опит № `napraven` (1…6). null = седмият е
 * направен, няма следващ. 0 или по-малко се смята за първи.
 */
export function stalbaSled(napraven: number, now: Date = new Date(), tz: string = TZ): Date | null {
  const n = Math.max(1, Math.floor(napraven));
  if (n >= MAX_OPITI) return null;
  switch (n) {
    case 1: {
      const c = new Date(now.getTime() + 3 * 3_600_000);
      const min = sofiaMinutes(c, tz);
      if (!isWeekend(c, tz) && !ePraznik(dayKey(c, tz)) && min >= 9 * 60 && min <= 18 * 60) return c;
      return nextWorkingDayAt(now, 10, tz);
    }
    case 2:
      return nextWorkingDayAt(now, 10, tz);
    case 3:
      return nextWorkingDayAt(now, 15, tz);
    case 4:
      return daysLaterAt(now, 2, 10, tz);
    case 5:
      return daysLaterAt(now, 3, 10, tz);
    default:
      return daysLaterAt(now, 5, 10, tz);
  }
}

/** Делник ли е денят „YYYY-MM-DD“. */
function eDelnik(key: string): boolean {
  const d = new Date(`${key}T12:00:00Z`).getUTCDay();
  return d !== 0 && d !== 6 && !ePraznik(key);
}

/**
 * С колко работни дни е просрочено насроченото обаждане: делниците СЛЕД деня му до днес
 * включително (по София). Насроченото за днес или по-нататък → 0.
 */
export function rabotniDniProsrocheno(nextIso: string, now: Date = new Date(), tz: string = TZ): number {
  const from = dayKey(nextIso, tz);
  const to = dayKey(now, tz);
  if (to <= from) return 0;
  let n = 0;
  let t = new Date(`${from}T12:00:00Z`).getTime() + 86_400_000;
  const end = new Date(`${to}T12:00:00Z`).getTime();
  for (; t <= end; t += 86_400_000) {
    if (eDelnik(new Date(t).toISOString().slice(0, 10))) n += 1;
  }
  return n;
}

/**
 * Екипът работи по стълбата: има започнати опити, още не са 7 и следващият е насрочен,
 * без да е просрочен с повече от 2 работни дни. Тогава 7-дневното връщане към Ивайло чака.
 */
export function naStalbata(opit: number, nextFollowupAt: string | null | undefined, now: Date = new Date()): boolean {
  if (opit <= 0 || opit >= MAX_OPITI || !nextFollowupAt) return false;
  return rabotniDniProsrocheno(nextFollowupAt, now) <= STALBA_TOLERANS_RABOTNI_DNI;
}

/** „Опит 3 от 7“ — номерът на ПРЕДСТОЯЩОТО обаждане. */
export function opitEtiket(opit: number): string {
  const sledvasht = Math.max(0, opit) + 1;
  return sledvasht > MAX_OPITI ? `Над ${MAX_OPITI} опита` : `Опит ${sledvasht} от ${MAX_OPITI}`;
}

/** Връща в опашката: собственикът и мениджърът (шефовете). Сетърът и консултантът само гледат. */
export function mozheDaVrashta(kto: { kind: "owner" } | { kind: "member"; member: { role: string; org?: string | null } }): boolean {
  if (kto.kind === "owner") return true;
  return kto.member.role === "manager" && !isKonsultant(kto.member);
}

/** Заглавията на записите — едно място, за да се търсят и показват еднакво. */
export const IZCHERPAN_TITLE = `🪫 ${MAX_OPITI} опита без отговор · излиза от опашката`;
export const VRNAT_REASON = `↩ Върнат в опашката след ${MAX_OPITI} опита без отговор. Броячът тръгва отначало.`;
