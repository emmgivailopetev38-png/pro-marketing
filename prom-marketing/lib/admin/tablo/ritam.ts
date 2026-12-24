import { chasSofia, denNomer } from "@/lib/viz/format";
import type { AktivnostRed } from "./tipove";

export const DNI = ["пон", "вто", "сря", "чет", "пет", "съб", "нед"];
export const DNI_PALNI = ["понеделник", "вторник", "сряда", "четвъртък", "петък", "събота", "неделя"];
const V_DEN = ["в понеделник", "във вторник", "в сряда", "в четвъртък", "в петък", "в събота", "в неделя"];
export const OT_CHAS = 8;
export const DO_CHAS = 20;
/** Работата с хора; бележките, пренасочванията и другите служебни записи не са ритъм. */
const VIDOVE = new Set(["call", "voice_call", "meeting", "email_sent", "viber_sent"]);

/** 0 = понеделник … 6 = неделя за поредния номер на деня (1970-01-01 е четвъртък). */
const denOtSedmicata = (n: number) => (((n + 3) % 7) + 7) % 7;

/** Кога се работи: ден × час в София, последните 60 дни (колкото носи заявката). */
export function smetniRitam(aktivnosti: AktivnostRed[], sega: Date) {
  const broi = DNI.map(() => new Array<number>(DO_CHAS - OT_CHAS + 1).fill(0));
  let obshto = 0, izvan = 0;
  for (const a of aktivnosti) {
    if (!VIDOVE.has(a.activity_type)) continue;
    const den = denNomer(a.occurred_at);
    if (den === null) continue;
    const chas = Number(chasSofia(a.occurred_at).slice(0, 2));
    obshto++;
    if (chas < OT_CHAS || chas > DO_CHAS) izvan++;
    else broi[denOtSedmicata(den)][chas - OT_CHAS]++;
  }
  let vrah = { red: 0, kolona: 0, broi: 0 };
  broi.forEach((r, red) => r.forEach((n, kolona) => { if (n > vrah.broi) vrah = { red, kolona, broi: n }; }));
  const chas = Number(chasSofia(sega).slice(0, 2));
  return {
    broi, obshto, izvan,
    vrah: vrah.broi > 0 ? { ...vrah, tekst: `${V_DEN[vrah.red]} около ${vrah.kolona + OT_CHAS} часа` } : null,
    sega: chas >= OT_CHAS && chas <= DO_CHAS ? { red: denOtSedmicata(denNomer(sega)!), kolona: chas - OT_CHAS } : null,
  };
}
export type Ritam = ReturnType<typeof smetniRitam>;
