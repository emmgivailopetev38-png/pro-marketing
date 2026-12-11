// Вариант „Неокласика“ в 3D: тънки бели рамки от лайсни по стените на дневната
// и спалнята и светеща LED лента под тавана по периметъра. Само кутии (без нови
// светлини): лентата е емисивен материал, затова не тежи на телефон.

import { TAVAN } from "./danni";
import { kutiyaS, type Sbori, type V3 } from "./geometria";
import type { Proekt, Stena, StenaOtvor } from "./tipove";

const STAI_S_LAJSNI = new Set(["dnevna", "spalnya"]);
const RAMKA_DOLU = 0.3;
const RAMKA_GORE = 2.3;
const DEBELINA = 0.028; // широчина на лайсната
const RELEF = 0.014; // колко стърчи от стената
const OTSTAP_OTVOR = 0.14; // от касите на вратите и прозорците
const OTSTAP_KRAISHTA = 0.16; // от ъглите
const PRAZNO = 0.1; // между две рамки
const LED_DOLU = TAVAN - 0.07;
const LED_GORE = TAVAN - 0.05;
const LED_DALBOCHINA = 0.04;

type Interval = [number, number];

function bezOtvori(a0: number, a1: number, otvori: Interval[]): Interval[] {
  let out: Interval[] = [[a0, a1]];
  for (const [d0, d1] of otvori) {
    const nov: Interval[] = [];
    for (const [a, b] of out) {
      if (d1 <= a || d0 >= b) nov.push([a, b]);
      else {
        if (d0 > a) nov.push([a, d0]);
        if (d1 < b) nov.push([d1, b]);
      }
    }
    out = nov;
  }
  return out;
}

export function lajsniNaStena(s: Sbori, w: Stena, p: Proekt, otv: StenaOtvor[]) {
  if (p.vhod.variant !== "C") return;
  const hor = w.os === "h";
  const a0 = hor ? w.r.x0 : w.r.y0;
  const a1 = hor ? w.r.x1 : w.r.y1;
  const c0 = hor ? w.r.y0 : w.r.x0;
  const c1 = hor ? w.r.y1 : w.r.x1;
  const P = (a: number, y: number, c: number): V3 => (hor ? [a, y, c] : [c, y, a]);
  const kutiya = (aa0: number, aa1: number, y0: number, y1: number, cc0: number, cc1: number, mat: "lajsna" | "led") => {
    const A = P(Math.min(aa0, aa1), y0, Math.min(cc0, cc1));
    const B = P(Math.max(aa0, aa1), y1, Math.max(cc0, cc1));
    kutiyaS(s, [Math.min(A[0], B[0]), y0, Math.min(A[2], B[2])], [Math.max(A[0], B[0]), y1, Math.max(A[2], B[2])], mat);
  };

  for (const strana of ["minus", "plus"] as const) {
    const staia = w.lice[strana];
    if (!staia || !STAI_S_LAJSNI.has(staia)) continue;
    const dalecha = strana === "minus" ? c0 : c1;
    const navan = strana === "minus" ? -1 : 1;
    const ot = (d: number): Interval => (navan < 0 ? [dalecha - d, dalecha] : [dalecha, dalecha + d]);

    // LED лентата: по цялата стена, точно под тавана
    const [l0, l1] = ot(LED_DALBOCHINA);
    kutiya(a0, a1, LED_DOLU, LED_GORE, l0, l1, "led");

    // рамките: между отворите
    const dupki = otv.map((o): Interval => [o.ot - OTSTAP_OTVOR, o.do + OTSTAP_OTVOR]);
    for (const [i0, i1] of bezOtvori(a0 + OTSTAP_KRAISHTA, a1 - OTSTAP_KRAISHTA, dupki)) {
      const dalzh = i1 - i0;
      if (dalzh < 0.55) continue;
      const n = Math.min(6, Math.max(1, Math.round(dalzh / 1.2)));
      const sh = (dalzh - PRAZNO * (n - 1)) / n;
      for (let k = 0; k < n; k++) {
        const p0 = i0 + k * (sh + PRAZNO);
        const p1 = p0 + sh;
        const [r0, r1] = ot(RELEF);
        kutiya(p0, p1, RAMKA_DOLU, RAMKA_DOLU + DEBELINA, r0, r1, "lajsna");
        kutiya(p0, p1, RAMKA_GORE - DEBELINA, RAMKA_GORE, r0, r1, "lajsna");
        kutiya(p0, p0 + DEBELINA, RAMKA_DOLU, RAMKA_GORE, r0, r1, "lajsna");
        kutiya(p1 - DEBELINA, p1, RAMKA_DOLU, RAMKA_GORE, r0, r1, "lajsna");
      }
    }
  }
}
