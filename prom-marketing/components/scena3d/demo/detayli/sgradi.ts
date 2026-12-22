/* Сгради отвън: блок с тераси, хотел, къща. Лицето гледа към +z, дъното е в z = 0. */
import type { Stroitel } from "../osnova/stroitel";
import { BYALO } from "./arhitektura";

export type Apart = { et: number; kol: number; cv: string };

/** Жилищен блок: етажи с френски прозорци и остъклени тераси; светещите апартаменти се подават. */
export function blok(s: Stroitel, o: { kol?: number; et?: number; d?: number; cv?: string; acent?: string; stapka?: number; svetlo?: Apart[]; terasi?: (e: number, k: number) => boolean }) {
  const kol = o.kol ?? 3, et = o.et ?? 5, d = o.d ?? 4, st = o.stapka ?? 2.6, H = 2.8, W = kol * st, cv = o.cv ?? BYALO, ac = o.acent ?? "#a9765a";
  s.kutiya("beton", "#c9c5bc", W + 0.24, 0.3, d + 0.24, 0, 0, -d / 2);
  for (let e = 0; e < et; e++) {
    const y = 0.3 + e * H;
    s.kutiya("gips", e === 0 ? ac : cv, W, H, d, 0, y, -d / 2, { b: 0.01 });
    s.kutiya("beton", "#dcd8cf", W + 0.08, 0.12, d + 0.08, 0, y + H - 0.06, -d / 2, { b: 0.006 });
    for (let k = 0; k < kol; k++) {
      const x = -W / 2 + st * (k + 0.5), sv = o.svetlo?.find((q) => q.et === e && q.kol === k);
      if (e === 0 && k === Math.floor(kol / 2)) { vhod(s, x, y); continue; }
      const vis = 2.05, w = 1.5;
      s.kutiya("boya", "#2b3035", w + 0.12, vis + 0.12, 0.08, x, y + 0.2, 0.0, { b: 0.008 });
      s.kutiya(sv ? "svetlo" : "lak", sv ? sv.cv : (e + k) % 3 ? "#3d4e59" : "#53646e", w, vis, 0.05, x, y + 0.26, 0.03, { b: 0.004 });
      s.kutiya("boya", "#2b3035", 0.06, vis, 0.07, x + 0.05, y + 0.26, 0.035, { b: 0.004 });
      if (e > 0 && (o.terasi ? o.terasi(e, k) : (e + k) % 2 === 0)) {
        s.kutiya("beton", "#dcd8cf", st - 0.35, 0.14, 1.05, x, y - 0.02, 0.52, { b: 0.01 });
        s.kutiya("staklo", "#a9cdd9", st - 0.4, 0.92, 0.025, x, y + 0.16, 1.02); for (const q of [-1, 1]) s.kutiya("staklo", "#a9cdd9", 0.025, 0.92, 0.95, x + q * (st / 2 - 0.2), y + 0.16, 0.55);
        s.kutiya("metal", "#50575c", st - 0.36, 0.045, 0.05, x, y + 1.07, 1.02);
        if ((e + k) % 3 === 0) { s.kutiya("boya", ac, 0.55, 0.3, 0.24, x - 0.6, y + 0.12, 0.8); for (let i = 0; i < 4; i++) s.sfera("mat", ["#6d935c", "#7fa56a"][i % 2], 0.13, x - 0.8 + i * 0.13, y + 0.5, 0.8, 0.9, 10); }
      } else { s.kutiya("beton", "#e6e2d9", w + 0.24, 0.06, 0.16, x, y + 0.14, 0.06); }
    }
    for (const q of [0.3, 0.68]) s.kutiya("lak", "#46565f", 0.04, 1.35, 0.85, W / 2 + 0.005, y + 0.85, -d * q, { b: 0.004 });
  }
  const g = 0.3 + et * H;
  s.kutiya("gips", cv, W, 0.5, 0.16, 0, g, -0.08); s.kutiya("gips", cv, W, 0.5, 0.16, 0, g, -d + 0.08); for (const q of [-1, 1]) s.kutiya("gips", cv, 0.16, 0.5, d, q * (W / 2 - 0.08), g, -d / 2);
  s.kutiya("mat", "#777d80", W - 0.3, 0.05, d - 0.3, 0, g, -d / 2);
  for (const x of [-W / 4, W / 4]) { s.kutiya("metal", "#b7bcbf", 0.85, 0.62, 0.7, x, g + 0.05, -d / 2); s.cil("mat", "#30363a", 0.27, 0.27, 0.03, x, g + 0.67, -d / 2); }
  return { W, H: g + 0.5, H1: H };
}

function vhod(s: Stroitel, x: number, y: number) {
  s.kutiya("lak", "#32434d", 1.6, 2.2, 0.06, x, y, 0.02); for (const q of [-0.8, 0, 0.8]) s.kutiya("boya", "#20262a", 0.07, 2.25, 0.09, x + q, y, 0.03);
  s.kutiya("boya", "#2b3035", 2.1, 0.12, 1.1, x, y + 2.3, 0.5); s.kutiya("svetlo", "#ffe8bd", 1.5, 0.02, 0.5, x, y + 2.285, 0.5);
  s.kutiya("beton", "#d2cec5", 2.2, 0.15, 1.0, x, y - 0.3, 0.6); s.kutiya("beton", "#d2cec5", 2.2, 0.3, 0.62, x, y - 0.3, 0.32);
}

/** Плувен басейн с борд, стълбичка и вода. */
export function baseyn(s: Stroitel, w: number, d: number) {
  s.kutiya("plochki", "#ece6d8", w + 0.7, 0.1, d + 0.7); s.kutiya("beton", "#f7f4ec", w + 0.24, 0.13, d + 0.24); s.kutiya("voda", "#4fb4c6", w, 0.02, d, 0, 0.12, 0);
  for (const q of [-0.18, 0.18]) s.traba("hrom", "#dfe3e5", [[w / 2 + 0.22, 0.12, q], [w / 2 + 0.2, 0.62, q], [w / 2 - 0.02, 0.62, q], [w / 2 - 0.08, 0.13, q]], 0.018);
}

export function shezlong(s: Stroitel, cv = "#f3efe6") {
  for (const x of [-0.27, 0.27]) for (const z of [-0.6, 0.5]) s.kutiya("darvo", "#b98d5c", 0.04, 0.26, 0.04, x, 0, z);
  s.kutiya("plat", cv, 0.58, 0.07, 1.15, 0, 0.26, 0.2); s.v(0, 0.28, -0.36, { rx: 0.75 }, () => s.kutiya("plat", cv, 0.58, 0.72, 0.07, 0, 0, 0));
}

export function chadar(s: Stroitel, cv = "#e9dfcb", r = 1.1) {
  s.cil("beton", "#cfcac0", 0.24, 0.26, 0.09); s.cil("darvo", "#a77c4e", 0.026, 0.026, 2.3);
  s.strug("plat", cv, [[r, 1.92], [r * 0.55, 2.16], [0.001, 2.36]], 0, 0, 0, { seg: 8 }); s.strug("plat", cv, [[r * 0.98, 1.8], [r, 1.92]], 0, 0, 0, { seg: 8 });
}

/** Малка къща с двускатен покрив; лицето гледа към +z. */
export function kashta(s: Stroitel, o: { W?: number; D?: number; cv?: string; pokriv?: string; H?: number } = {}) {
  const W = o.W ?? 5, D = o.D ?? 4.2, H = o.H ?? 2.7, cv = o.cv ?? "#f2e6d0", pk = o.pokriv ?? "#9c4b36", r = D * 0.34;
  s.kutiya("beton", "#b9b3a8", W + 0.2, 0.25, D + 0.2, 0, 0, -D / 2);
  s.kutiya("gips", cv, W, H, D, 0, 0.25, -D / 2);
  const pr = (x: number, y: number, w: number, h: number) => { s.kutiya("boya", "#fbfaf6", w + 0.16, h + 0.16, 0.06, x, y - 0.08, 0.01); s.kutiya("lak", "#435560", w, h, 0.05, x, y, 0.025); s.kutiya("boya", "#fbfaf6", 0.05, h, 0.06, x, y, 0.035); s.kutiya("boya", "#fbfaf6", w, 0.045, 0.06, x, y + h * 0.62, 0.035); s.kutiya("beton", "#e4dfd4", w + 0.3, 0.06, 0.16, x, y - 0.13, 0.07); };
  pr(-W * 0.29, 1.15, 1.15, 1.3); pr(W * 0.3, 1.15, 1.15, 1.3);
  s.kutiya("darvo", "#6f4a32", 1.0, 2.1, 0.07, 0, 0.25, 0.02); for (const y of [0.45, 1.35]) s.kutiya("darvo", "#7d5539", 0.7, 0.75, 0.03, 0, y, 0.06, { b: 0.01 }); s.kutiya("metal", "#c9a253", 0.03, 0.15, 0.03, 0.38, 1.15, 0.08);
  s.kutiya("beton", "#d6d1c6", 1.6, 0.24, 0.8, 0, 0, 0.45);
  s.v(0, 0.25 + H, -D / 2, { ry: Math.PI / 2 }, () => s.profil("gips", cv, [[-D / 2, 0], [D / 2, 0], [0, r]], W - 0.1, 0, 0, 0, { b: 0 }));
  const l = Math.hypot(D / 2 + 0.4, r * (1 + 0.8 / D)), a = Math.atan2(r, D / 2);
  for (const q of [1, -1]) s.v(0, 0.25 + H + r + 0.02, -D / 2, { ry: q > 0 ? 0 : Math.PI }, () => s.v(0, 0, 0, { rx: a }, () => { s.kutiya("boya", pk, W + 0.6, 0.09, l, 0, 0, l / 2); for (let i = 0; i < Math.round(W / 0.3); i++) s.cil("boya", pk, 0.06, 0.06, l, -W / 2 - 0.2 + i * 0.32, 0.09 - l / 2, l / 2, { rx: Math.PI / 2, seg: 8 }); }));
  s.kutiya("tukla", "#b0664c", 0.5, 1.2, 0.5, W * 0.27, H + 0.7, -D * 0.68); s.kutiya("beton", "#d6d1c6", 0.62, 0.08, 0.62, W * 0.27, H + 1.9, -D * 0.68);
}

