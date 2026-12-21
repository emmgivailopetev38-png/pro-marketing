/**
 * „Екипът · продажби“ на /admin — таблицата „по човек“ (20.12.2026, Ивайло: „Виждам ли на
 * моето табло резултата на всички работници?“).
 *
 * Нищо не се смята наново: редовете се сглобяват от EOD отчета, който loadDashboard вече
 * връща за /ekip/dashboard (setteri = кой звъни и записва, closeri = кой води срещите).
 * Затова числата са същите като на таблото на екипа. Без пари и комисионни.
 */
import type { Dashboard } from "./dashboard-types";

export interface TabloChovekRed {
  key: string;
  ime: string;
  nabirania: number;
  vdignali: number;
  razgovori: number;
  zapisani: number;
  /** проведените срещи, които той е водил (дошли) */
  doshli: number;
  sdelki: number;
}

/** Хората с работа в периода (поне едно ненулево число), най-активните отгоре. */
export function tabloPoChovek(d: Pick<Dashboard, "setteri" | "closeri">): TabloChovekRed[] {
  const map = new Map<string, TabloChovekRed>();
  const red = (key: string, ime: string) => {
    let r = map.get(key);
    if (!r) {
      r = { key, ime, nabirania: 0, vdignali: 0, razgovori: 0, zapisani: 0, doshli: 0, sdelki: 0 };
      map.set(key, r);
    }
    return r;
  };
  for (const s of d.setteri) {
    const r = red(s.chovek.key, s.chovek.name);
    r.nabirania = s.nabirania;
    r.vdignali = s.vdignali;
    r.razgovori = s.razgovori;
    r.zapisani = s.zapisani;
  }
  for (const c of d.closeri) {
    const r = red(c.chovek.key, c.chovek.name);
    r.doshli = c.provedeni;
    r.sdelki = c.sdelki;
  }
  return [...map.values()]
    .filter((r) => r.nabirania + r.vdignali + r.razgovori + r.zapisani + r.doshli + r.sdelki > 0)
    .sort((a, b) => b.zapisani - a.zapisani || b.nabirania - a.nabirania || b.doshli - a.doshli || a.ime.localeCompare(b.ime, "bg"));
}
