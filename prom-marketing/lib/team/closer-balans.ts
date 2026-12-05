/**
 * Кой клоузър води срещата, записана сама от сайта (/booking, /razgovor, /programa).
 *
 * 05.12.2026, Ивайло: „50 на 50 ли ги разпределя — Жорката остава с малко срещи
 * през седмицата“. До тук браузърът хвърляше монета между свободните в този час.
 * Тео има по-широк график (10–19 срещу 12–18 на Георги), а часовете, в които е
 * свободен само той, винаги отиваха при него — за 03–05.12 станаха 7:3 за Тео.
 *
 * Сега решава сървърът, по три правила:
 *   1. Човекът вече е при клоузър, който е свободен в този час → пак при него
 *      (не го прехвърляме на друг след първия разговор).
 *   2. Иначе — при свободния с по-малко срещи в същата седмица (пон–нед),
 *      така хората от часовете само на Тео се компенсират в общите часове → 50/50.
 *   3. Равни → след обяд (от 12:00) първо Жорката (05.12.2026, Ивайло: „след обяд
 *      да му ги дава първо на него и системата да е 50 на 50“); иначе този,
 *      когото браузърът е избрал наслуки.
 *
 * Чисти правила — без база, тестват се.
 */

/** Отменените и отказаните не са натоварване. Преместената среща е `cancelled`. */
const NOT_COUNTED = new Set(["cancelled", "rejected", "declined"]);

export interface BalansMeeting {
  closerId: string | null;
  /** местно време в София, „2026-12-07T13:00“ */
  local: string;
  status: string;
}

/** Понеделникът на седмицата на един местен час („2026-12-07T13:00“ → „2026-12-07“). */
export function weekOf(local: string): string {
  const d = new Date(`${local.slice(0, 10)}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // пон = 0
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

/** Колко срещи има всеки клоузър в седмицата на дадения час. */
export function weekLoad(meetings: BalansMeeting[], slot: string): Map<string, number> {
  const week = weekOf(slot);
  const m = new Map<string, number>();
  for (const x of meetings) {
    if (!x.closerId || NOT_COUNTED.has(x.status)) continue;
    if (weekOf(x.local) !== week) continue;
    m.set(x.closerId, (m.get(x.closerId) ?? 0) + 1);
  }
  return m;
}

export function chooseCloser(args: {
  /** клоузърите, свободни точно в този час */
  freeIds: string[];
  slot: string;
  meetings: BalansMeeting[];
  /** собственикът на картона, ако човекът вече е при някого */
  ownerId?: string | null;
  /** изборът на браузъра (наслуки) — решава при равенство */
  requestedId?: string | null;
  /** кой е пръв при равенство след обяд (Жорката) */
  afternoonFirstId?: string | null;
}): string | null {
  const { freeIds, slot, meetings, ownerId, requestedId, afternoonFirstId } = args;
  if (!freeIds.length) return null;
  if (ownerId && freeIds.includes(ownerId)) return ownerId;
  const load = weekLoad(meetings, slot);
  const min = Math.min(...freeIds.map((id) => load.get(id) ?? 0));
  const tied = freeIds.filter((id) => (load.get(id) ?? 0) === min);
  if (afternoonFirstId && isAfternoon(slot) && tied.includes(afternoonFirstId)) return afternoonFirstId;
  if (requestedId && tied.includes(requestedId)) return requestedId;
  return tied[0];
}

/** „След обяд“ = часът е от 12:00 нататък (местно време в София). */
export function isAfternoon(slot: string): boolean {
  return Number(slot.slice(11, 13)) >= AFTERNOON_FROM;
}

export const AFTERNOON_FROM = 12;
