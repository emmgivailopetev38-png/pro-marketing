/* Работното време. Часовете са от футъра („пон-пет от 9:00 до 19:00“).
   // източник: components/landing/v2/futar-nadpisi.ts:32 */

import type { Sega } from "./tipove";

export const RABOTNO = { dni: [1, 2, 3, 4, 5], ot: 9 * 60, do: 19 * 60 } as const;

const DNI = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Sofia",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function segaVSofia(d: Date): Sega {
  const chasti = Object.fromEntries(FORMAT.formatToParts(d).map((p) => [p.type, p.value]));
  return {
    den: (DNI.indexOf(chasti.weekday) + 1) as Sega["den"],
    minuti: Number(chasti.hour) * 60 + Number(chasti.minute),
  };
}

export function vRabotnoVreme(s: Sega): boolean {
  return (RABOTNO.dni as readonly number[]).includes(s.den) && s.minuti >= RABOTNO.ot && s.minuti < RABOTNO.do;
}
