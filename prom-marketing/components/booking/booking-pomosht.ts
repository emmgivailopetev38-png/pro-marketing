import { DEMO_BRANSHOVE, type DemoBransh } from "@/lib/site/priziv";

/* Чистите сметки на новия календар на /booking (24.12.2026): без React, за да се тестват.
   Слотът навсякъде е „2026-12-29T10:00“, българско време (lib/team/grafik-rules.ts). */

/** „вторник, 29 декември“ */
export const dalagDen = (den: string) =>
  new Date(`${den.slice(0, 10)}T12:00:00Z`).toLocaleDateString("bg-BG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

/** „вторник, 29 декември, 10:00“ */
export const denIChas = (slot: string) => `${dalagDen(slot)}, ${slot.slice(11, 16)}`;

/** Най-ранният час, който още не е зает. */
export function naiBlizakChas(slotove: Iterable<string>, zaeti: ReadonlySet<string>): string | null {
  let nai: string | null = null;
  for (const s of slotove) if (!zaeti.has(s) && (nai === null || s < nai)) nai = s;
  return nai;
}

/** Връзка „Добави в Google Календар“: 60 минути, без лични данни в адреса. */
export function googleKalendar(slot: string): string {
  // Местният час се пази като UTC само за сметката; часовата зона пътува в ctz.
  const kray = new Date(new Date(`${slot}:00Z`).getTime() + 60 * 60_000).toISOString();
  const chist = (s: string) => `${s.slice(0, 16).replace(/[-:]/g, "")}00`;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: "Консултация с екипа на Ивайло Петев",
    dates: `${chist(slot)}/${chist(kray)}`,
    ctz: "Europe/Sofia",
    details: "Линкът за срещата е в поканата на имейла ти. promarketing.pw",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** Бележката към записа, когато човекът идва от живото демо на началната. */
export const belezhkaZa = (za: DemoBransh) => `Демо от началната: ${DEMO_BRANSHOVE[za]}`;
