import { sofiaLocalToIso } from "./time";

/**
 * Чистите правила на консултацията от томболата (без сървър — тестват се отделно).
 *
 * 06.12.2026: прозорецът пон 07.12 – ср 09.12, 13:00–17:30 предлагаше и часове,
 * в които Ивайло вече има срещи (адвокатите в пон 15:00, обажданията, Веселин във вт 16:00).
 * Сега тези часове не се показват, срещата е при Ивайло (не при клоузър),
 * а човекът получава линка за Meet още в поканата.
 */

/** Стаята в Google Meet за консултациите (събитие в календара на Ивайло, пон–ср 13:00–18:00). */
export const TOMBOLA_MEET = "https://meet.google.com/gnh-cxxq-mjp";

/** Заетото време на Ивайло в прозореца, [начало, край) по София — от календара му на 06.12.2026 вечерта. */
export const ZAETO_IVAILO: ReadonlyArray<readonly [string, string]> = [
  ["2026-12-07T15:00", "2026-12-07T16:45"], // адвокатите (PPG) + блокът с обажданията
  ["2026-12-07T17:00", "2026-12-07T17:45"], // среща: Тихомир Титев (ТИСОФТ НЕТ), демото с протоколите
  ["2026-12-08T14:00", "2026-12-08T14:15"], // обаждане: Катя
  ["2026-12-08T16:00", "2026-12-08T17:00"], // среща: Веселин
];

/** Застъпва ли се часът (София, „2026-12-07T15:00“) с нещо в календара на Ивайло. */
export function zaetoZaIvailo(slotLocal: string, minutes: number): boolean {
  const iso = sofiaLocalToIso(slotLocal);
  if (!iso) return true;
  const s = new Date(iso).getTime();
  const e = s + minutes * 60_000;
  return ZAETO_IVAILO.some(([a, b]) => {
    const as = sofiaLocalToIso(a);
    const be = sofiaLocalToIso(b);
    if (!as || !be) return false;
    return s < new Date(be).getTime() && new Date(as).getTime() < e;
  });
}

/**
 * Ключът на записа в bookings. Отделен от общия „manual:<час>:<имейл>“: иначе печеливш,
 * който вече има среща в същия час от общия календар, презаписва нея (случаят със Слави, 06.12).
 */
export function tombolaKey(startIso: string, email: string): string {
  return `tombola:${new Date(startIso).toISOString().slice(0, 16)}:${email.trim().toLowerCase()}`;
}
