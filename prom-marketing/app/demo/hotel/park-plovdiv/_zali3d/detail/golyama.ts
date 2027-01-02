/* Голямата зала по снимките: ламперия с ребра, стъклена стена с матово фолио и коридор зад нея,
   шиферна облицовка отзад вляво, окачен таван с LED линии, решетки на климатика. */

import type { oborudvane } from "../podredbi";
import { kasa, kontakt, korniz, lamperia, pervaz, reshetka, shifer, VIS } from "./chasti";
import { cil, kut, mesti, ravnina, skos, strug, traba } from "./forma";
import { GREDA, LED } from "./golyamaMerki";
import type { Kup } from "./kup";
import { datchik, ledLiniya, lunichka } from "./svetlinni";

type Ob = ReturnType<typeof oborudvane>;

const STAKLO_H = 2.62;

export function golyama(k: Kup, tav: Kup, o: Ob) {
  const { sh, d, cx } = o;
  const vp = o.vrata;

  // ── подът: кафяви плочки, рамка от светли (както на снимките) ──
  const R = 1.2;
  const pod = (mat: "pod" | "podKrem", x0: number, x1: number, z0: number, z1: number) => k.bez(mat, ravnina(x1 - x0, z1 - z0, [(x0 + x1) / 2, 0, (z0 + z1) / 2], "y+"));
  pod("pod", 0, sh, 0, R);
  pod("pod", 0, sh, d - R, d);
  pod("pod", 0, R, R, d - R);
  pod("pod", sh - R, sh, R, d - R);
  pod("podKrem", R, sh - R, R, 2 * R);
  pod("podKrem", R, sh - R, d - 2 * R, d - R);
  pod("podKrem", R, 2 * R, 2 * R, d - 2 * R);
  pod("podKrem", sh - 2 * R, sh - R, 2 * R, d - 2 * R);
  pod("pod", 2 * R, sh - 2 * R, 2 * R, d - 2 * R);

  // ── челната стена ──
  k.stena("chelo", sh, d, () => {
    const a = cx - 1.95;
    const b = cx + 1.95;
    lamperia(k, 0, a, 0, VIS, 3);
    lamperia(k, a, b, 0, VIS, 1, false);
    lamperia(k, b, sh, 0, VIS, 8);
    pervaz(k, 0, sh);
    // часовник и ключове вдясно от екрана
    const c = cil(0.15, 0.03, 0, 0, 0, 40);
    c.rotateX(Math.PI / 2);
    k.d("byalo", mesti(c, b + 0.35, 2.35, 0.035));
    k.d("cherno", kut(0.006, 0.09, 0.003, b + 0.35, 2.39, 0.052), kut(0.06, 0.007, 0.003, b + 0.375, 2.35, 0.052));
    for (let i = 0; i < 3; i++) kontakt(k, b + 0.26 + i * 0.086, 1.15, true, 0.017);
    kontakt(k, a - 0.25, 0.32, false, 0.017);
    kontakt(k, b + 0.3, 0.32, false, 0.017);
    // светлината на луничките по стената
    for (let x = 0.7; x < sh; x += 1.43) k.bez("konus", ravnina(1.5, 2.5, [x, VIS - 1.27, 0.019], "z+", false));
  });

  // ── лявата стена: ламперия, отзад шиферна облицовка с корниз ──
  k.stena("lyavo", sh, d, () => {
    const s1 = 5.2; // от задната стена напред (x е обърнат: 0 = при вратата)
    lamperia(k, 0, s1, 1.38, VIS, 11);
    lamperia(k, s1, d, 0, VIS, 12);
    shifer(k, 0, s1, 1.38, 4, 7, 1.05);
    pervaz(k, s1, d);
    k.d("shifer", skos(0.34, 2.55, 0.14, s1 + 0.17, 1.275, 0.07, 0.006), skos(0.4, 0.09, 0.18, s1 + 0.17, 0.045, 0.09, 0.005));
    korniz(k, s1 - 0.05, s1 + 0.39, 2.7, 0.9);
    for (const x of [s1 + 1.6, s1 + 4.7, d - 1.2]) kontakt(k, x, 0.32, false, 0.004);
    k.bez("ivica", ravnina(d, 0.75, [d / 2, GREDA.y - 0.375, 0.019], "z+", false));
  });

  // ── стъклената стена ──
  k.stena("dyasno", sh, d, () => {
    const n = Math.round(d / 1.25);
    const st = d / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * st;
      const f = ravnina(st - 0.006, STAKLO_H, [x, STAKLO_H / 2, 0], "z+", false);
      const uv = f.attributes.uv;
      // гледано отвътре фолиото се чете отляво надясно
      for (let j = 0; j < uv.count; j++) uv.setX(j, ((i % 4) + uv.getX(j)) / 4);
      k.bez("folio", f);
      k.bez("stakloStena", ravnina(st - 0.006, STAKLO_H, [x, STAKLO_H / 2, -0.006], "z+"));
    }
    for (let i = 0; i <= n; i++) {
      const x = i * st;
      k.d("stomana", skos(0.16, 0.05, 0.034, Math.min(d - 0.08, Math.max(0.08, x)), STAKLO_H - 0.035, 0, 0.004));
      k.d("stomana", skos(0.12, 0.045, 0.034, Math.min(d - 0.06, Math.max(0.06, x)), 0.045, 0, 0.004));
      // полираният ръб на две съседни стъкла
      k.bez("rabStaklo", kut(0.0055, STAKLO_H - 0.03, 0.0105, x, STAKLO_H / 2, 0));
    }
    // алуминиевите профили: горе и на пода
    k.d("alum", skos(d, 0.036, 0.042, d / 2, STAKLO_H - 0.002, 0, 0.003), skos(d, 0.022, 0.036, d / 2, 0.011, 0, 0.003));
    // двойната стъклена врата: дървени дръжки със стоманени краища
    const vx = st * (Math.round(d / 2 / st / 4) * 4 + 2);
    for (const s of [-1, 1])
      for (const z of [-1, 1]) {
        const x = vx + s * 0.085;
        k.d("vrata", cil(0.017, 0.72, x, 1.12, z * 0.075, 14));
        k.d("stomana", cil(0.0175, 0.05, x, 0.735, z * 0.075, 14), cil(0.0175, 0.05, x, 1.505, z * 0.075, 14));
        for (const y of [0.78, 1.46]) k.d("stomana", kut(0.012, 0.012, 0.07, x, y, z * 0.037));
      }
    // щурцът над стъклото с решетките и малките колонки
    const y = (STAKLO_H + VIS) / 2;
    k.d("byalaBoya", skos(d, VIS - STAKLO_H, 0.16, d / 2, y, -0.02, 0.004));
    k.na(0, 0, 0.061, 0, () => {
      for (let x = 1.3; x < d - 0.5; x += 2.35) {
        reshetka(k, x, y + 0.02, 1.25, 0.27);
        if (x + 1.6 < d) k.d("cherno", skos(0.1, 0.17, 0.09, x + 1.17, y + 0.05, 0.075, 0.012, 0.25), kut(0.02, 0.02, 0.05, x + 1.17, y + 0.05, 0.02));
      }
    });
    // коридорът отвъд
    const K = 2.3;
    k.bez("koridorPod", ravnina(d, K, [d / 2, 0.001, -K / 2 - 0.02], "y+"));
    k.bez("koridor", ravnina(d, 3, [d / 2, 1.5, -K], "z+"));
    // двата му края
    k.bez("koridor", ravnina(K, 3, [0.02, 1.5, -K / 2], "x+"), ravnina(K, 3, [d - 0.02, 1.5, -K / 2], "x-"));
    k.bez("ivica", ravnina(d, 1.1, [d / 2, 2.45, -K + 0.01], "z+", false));
    tav.stena("dyasno", sh, d, () => tav.bez("tavan", ravnina(d, K, [d / 2, 3, -K / 2 - 0.1], "y-")));
    for (let x = 1.9; x < d; x += 3.4) {
      k.na(0, 0, -K, 0, () => {
        k.bez("korpusPrav", ravnina(0.92, 2.12, [x, 1.06, 0.02], "z+"));
        kasa(k, x - 0.46, x + 0.46, 2.12, "vrata", 0.09);
      });
    }
  });

  // ── задната стена: шиферен портал около вратата, ламперия, закачалка ──
  k.stena("gryb", sh, d, () => {
    lamperia(k, 0, sh - vp.x1, 0, VIS, 21);
    lamperia(k, sh - vp.x0, sh, 0, VIS, 24);
    lamperia(k, sh - vp.x1, sh - vp.x0, vp.h, VIS, 2, false);
    pervaz(k, 0, sh - vp.x1 - 0.3);
    pervaz(k, sh - vp.x0 + 0.3, sh);
    for (const x of [sh - vp.x1 - 0.17, sh - vp.x0 + 0.17]) {
      k.d("shifer", skos(0.3, vp.h + 0.12, 0.1, x, (vp.h + 0.12) / 2, 0.05, 0.005), skos(0.36, 0.11, 0.13, x, 0.055, 0.065, 0.005));
      for (let i = 0; i < 4; i++) k.d("shifer", skos(0.2, 0.44, 0.014, x, 0.42 + i * 0.53, 0.104, 0.005));
    }
    k.d("shifer", skos(vp.x1 - vp.x0 + 0.68, 0.2, 0.1, cx, vp.h + 0.12, 0.05, 0.005));
    korniz(k, sh - vp.x1 - 0.36, sh - vp.x0 + 0.36, vp.h + 0.34, 0.85);
    kontakt(k, sh - vp.x0 + 0.5, 1.15, true, 0.017);
    kontakt(k, 1.0, 0.32, false, 0.017);
    // закачалка-дърво в ъгъла
    k.na(sh - 0.55, 0, 0.5, 0, () => {
      k.d("cherno", strug([[0, 0], [0.16, 0], [0.16, 0.02], [0.022, 0.05], [0.018, 1.78], [0.03, 1.8], [0, 1.83]], 0, 0, 0, 18));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283;
        const c = Math.cos(a);
        const s = Math.sin(a);
        k.d("cherno", traba([[c * 0.015, 1.6, s * 0.015], [c * 0.13, 1.62, s * 0.13], [c * 0.17, 1.76, s * 0.17]], 0.009, 7, 0.05));
      }
    });
  });

  // ── таванът ──
  tav.bez("tavan", ravnina(sh - GREDA.sh, d, [(sh + GREDA.sh) / 2, VIS, d / 2], "y-"));
  tav.bez("tavan", ravnina(GREDA.sh, d, [GREDA.sh / 2, GREDA.y, d / 2], "y-"));
  tav.bez("tavan", ravnina(d, VIS - GREDA.y, [GREDA.sh, (VIS + GREDA.y) / 2, d / 2], "x+"));
  // скритият LED в ръба: светлината тръгва от борда и гасне по тавана
  tav.bez("byalaBoya", skos(0.09, 0.05, d, GREDA.sh + 0.045, GREDA.y + 0.03, d / 2, 0.006));
  const iv = ravnina(d, 1.5, [0, 0, 0], "z+", false);
  iv.rotateX(Math.PI / 2);
  iv.rotateY(-Math.PI / 2);
  tav.bez("ivica", mesti(iv, GREDA.sh + 0.75, VIS - 0.004, d / 2));
  for (let { z0: z } = LED; z < LED.z1; z += LED.st) for (const x of LED.x) ledLiniya(tav, x, z, LED.pol * 2, VIS);
  for (let z = 1.1; z < d; z += 2) lunichka(tav, GREDA.sh / 2, z, GREDA.y);
  for (let x = GREDA.sh + 0.42; x < sh; x += 1.43) lunichka(tav, x, 0.32, VIS);
  datchik(tav, cx + 0.8, 4.9, VIS);
  datchik(tav, cx + 0.8, d - 3.1, VIS);
}
