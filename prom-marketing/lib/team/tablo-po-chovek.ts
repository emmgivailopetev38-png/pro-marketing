/**
 * „Екипът · продажби“ на /admin — таблицата „по човек“ (20.12.2026, Ивайло: „Виждам ли на
 * моето табло резултата на всички работници?“).
 *
 * Нищо не се смята наново: редовете се сглобяват от EOD отчета, който loadDashboard вече
 * връща за /ekip/dashboard (setteri = кой звъни и записва, closeri = кой води срещите).
 * Затова числата са същите като на таблото на екипа. Без пари и комисионни.
 */
import type { DashChovek, Dashboard } from "./dashboard-types";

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
  /** активен, но без никаква работа в периода: и извън колоните (срещи по график, предстоящи, оферти, DQ…) */
  bezRabota: boolean;
}

/** Активен сетър или продавач стои в таблицата и с нули: собственикът трябва да види, че не работи. */
const ostavaSNuli = (c: DashChovek) => c.active && (c.role === "setter" || c.role === "sales");

/** Хората с работа в периода, най-активните отгоре, после активните търговци без работа по име. */
export function tabloPoChovek(d: Pick<Dashboard, "setteri" | "closeri">): TabloChovekRed[] {
  const map = new Map<string, TabloChovekRed>();
  const sNuli = new Set<string>();
  /** хората с работа, която няма своя колона тук; отменените срещи не са работа */
  const drugaRabota = new Set<string>();
  const red = (c: DashChovek) => {
    if (ostavaSNuli(c)) sNuli.add(c.key);
    let r = map.get(c.key);
    if (!r) {
      r = { key: c.key, ime: c.name, nabirania: 0, vdignali: 0, razgovori: 0, zapisani: 0, doshli: 0, sdelki: 0, bezRabota: true };
      map.set(c.key, r);
    }
    return r;
  };
  for (const s of d.setteri) {
    const r = red(s.chovek);
    r.nabirania = s.nabirania;
    r.vdignali = s.vdignali;
    r.razgovori = s.razgovori;
    r.zapisani = s.zapisani;
    if (s.followUp + s.dq + s.naUebinar > 0) drugaRabota.add(r.key);
  }
  for (const c of d.closeri) {
    const r = red(c.chovek);
    r.doshli = c.provedeni;
    r.sdelki = c.sdelki;
    if (c.poGrafik + c.predstoyat + c.oferti > 0) drugaRabota.add(r.key);
  }
  const samoNuli = (r: TabloChovekRed) => r.nabirania + r.vdignali + r.razgovori + r.zapisani + r.doshli + r.sdelki === 0;
  return [...map.values()]
    .filter((r) => !samoNuli(r) || sNuli.has(r.key))
    .map((r) => ({ ...r, bezRabota: samoNuli(r) && !drugaRabota.has(r.key) }))
    .sort((a, b) => Number(a.bezRabota) - Number(b.bezRabota) || b.zapisani - a.zapisani || b.nabirania - a.nabirania || b.doshli - a.doshli || a.ime.localeCompare(b.ime, "bg"));
}
