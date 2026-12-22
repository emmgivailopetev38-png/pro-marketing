/* Строителните части: постамент, стени в разрез, врати, прозорци, завеси.
   Стената върви по +x от 0 до L; вътрешното ѝ лице е към +z. */
import * as THREE from "three";
import { gledka } from "../osnova/ekrani";
import type { Mat } from "../osnova/materiali";
import type { Stroitel } from "../osnova/stroitel";

export const BYALO = "#f3f0e9", POSHE = "#2a2d31", DAB = "#cfa878", GRAFIT = "#2f3439";

/** Плочата на макета: заоблена, бяла, с дебелина, фаска и тънка мрежа по полето; подът е отгоре (y = 0).
    Същата плоча носят и макетите в components/scena3d/maket. */
export function postament(s: Stroitel, w: number, d: number, pod: Mat | null, cvyat = "#fff") {
  const k = Math.max(w, d) / 6, pole = 0.3 * k, W = w + pole * 2, D = d + pole * 2, R = 0.34 * k;
  const krug = (a: number, b: number, q: number) => [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].flatMap(([sx, sy, g]) => Array.from({ length: 9 }, (_, i) => {
    const u = ((g + (i * 90) / 8) * Math.PI) / 180;
    return [sx * (a / 2 - q) + Math.cos(u) * q, sy * (b / 2 - q) + Math.sin(u) * q] as [number, number];
  }));
  s.profil("gips", "#f7f6f2", krug(W, D, R), 0.24 * k, 0, -0.02 - 0.12 * k, 0, { rx: -Math.PI / 2, b: 0.026 * k });
  // мрежата: само по видимото поле, на половин модул
  const m = 0.25 * k, cv = "#b4bab4", t = 0.013 * k, y = -0.0195, x1 = W / 2 - 0.06 * k, z1 = D / 2 - 0.06 * k;
  for (let x = m / 2; x < W / 2 - R; x += m) for (const q of [-x, x]) for (const z of [-1, 1]) s.kutiya("mat", cv, t, 0.002, pole - 0.06 * k, q, y, z * (d / 2 + (pole - 0.06 * k) / 2), { b: 0 });
  for (let z = m / 2; z < D / 2 - R; z += m) for (const q of [-z, z]) for (const x of [-1, 1]) s.kutiya("mat", cv, pole - 0.06 * k, 0.002, t, x * (w / 2 + (pole - 0.06 * k) / 2), y, q, { b: 0 });
  for (const q of [-1, 1]) { s.kutiya("mat", cv, 2 * (x1 - R), 0.002, t, 0, y, q * z1, { b: 0 }); s.kutiya("mat", cv, t, 0.002, 2 * (z1 - R), q * x1, y, 0, { b: 0 }); }
  if (pod) s.kutiya(pod, cvyat, w + 0.03, 0.022, d + 0.03, 0, -0.022, 0, { b: 0.002 });
}

export type Otvor = { x: number; w: number; y?: number; h: number; vid?: "prozorec" | "vrata" | "otvor"; cv?: string; ram?: string; otvorena?: number };

export function stena(s: Stroitel, L: number, H: number, o: { t?: number; cv?: string; mat?: Mat; otvori?: Otvor[]; perv?: string | false; poshe?: string } = {}) {
  const t = o.t ?? 0.16, cv = o.cv ?? BYALO, mat = o.mat ?? "gips";
  const parche = (x0: number, x1: number, y0: number, y1: number) => {
    if (x1 - x0 > 0.001 && y1 - y0 > 0.001) s.kutiya(mat, cv, x1 - x0, y1 - y0, t, (x0 + x1) / 2, y0, -t / 2, { b: 0.002 });
  };
  const perv = (x0: number, x1: number) => {
    if (o.perv !== false && x1 - x0 > 0.02) s.kutiya("boya", o.perv ?? "#fbfaf7", x1 - x0, 0.085, 0.016, (x0 + x1) / 2, 0, 0.008, { b: 0.004 });
  };
  let x = 0;
  for (const q of [...(o.otvori ?? [])].sort((a, b) => a.x - b.x)) {
    const y = q.y ?? 0;
    parche(x, q.x, 0, H);
    parche(q.x, q.x + q.w, 0, y);
    parche(q.x, q.x + q.w, y + q.h, H);
    perv(x, q.x);
    if (y > 0.1) perv(q.x, q.x + q.w);
    s.v(q.x + q.w / 2, y, 0, 0, () => {
      if ((q.vid ?? "prozorec") === "prozorec") prozorec(s, q.w, q.h, t, q.ram);
      else if (q.vid === "vrata") vrata(s, q.w, q.h, t, q.cv, q.otvorena);
    });
    x = q.x + q.w;
  }
  parche(x, L, 0, H);
  perv(x, L);
  // тъмната шапка на разреза
  s.kutiya("mat", o.poshe ?? POSHE, L, 0.022, t + 0.004, L / 2, H, -t / 2, { b: 0.002 });
}

export function prozorec(s: Stroitel, w: number, h: number, t: number, ram = "#fdfdfb") {
  const r = 0.055, z = -t * 0.55;
  s.kutiya("boya", ram, w, r, 0.07, 0, 0, z);
  s.kutiya("boya", ram, w, r, 0.07, 0, h - r, z);
  const n = w > 1.9 ? 3 : w > 1.05 ? 2 : 1;
  for (let i = 0; i <= n; i++) {
    const kr = i === 0 || i === n;
    s.kutiya("boya", ram, kr ? r : r * 1.5, h - 2 * r, 0.07, -w / 2 + (i === 0 ? r / 2 : i === n ? w - r / 2 : (w * i) / n), r, z);
  }
  s.risunka(gledka(), w - 2 * r, h - 2 * r, 0, h / 2, z);
  s.kutiya("lak", "#c9dbe0", w - 2 * r, h - 2 * r, 0.012, 0, r, z - 0.008, { b: 0.001 });
  if (n > 1) s.kutiya("hrom", "#d5d8da", 0.018, 0.12, 0.03, -w / 2 + w / n + 0.045, h * 0.45, z + 0.05);
  s.kutiya("boya", "#fbfaf7", w + 0.12, 0.03, t * 0.45 + 0.12, 0, -0.03, 0.03);
}

export function vrata(s: Stroitel, w: number, h: number, t: number, cv = "#f6f3ec", otvorena = 0) {
  const k = 0.085;
  for (const z of [0.01, -t - 0.01]) {
    s.kutiya("boya", cv, k, h + k, 0.022, -w / 2 - k / 2 + 0.02, 0, z);
    s.kutiya("boya", cv, k, h + k, 0.022, w / 2 + k / 2 - 0.02, 0, z);
    s.kutiya("boya", cv, w + 2 * k - 0.04, k, 0.024, 0, h, z);
  }
  s.v(-w / 2 + 0.02, 0, -t * 0.4, otvorena, () => {
    const lw = w - 0.045;
    s.kutiya("boya", cv, lw, h - 0.02, 0.042, lw / 2, 0.01, 0, { b: 0.004 });
    for (const [y, hh] of [[0.18, h * 0.36], [0.18 + h * 0.36 + 0.12, h * 0.42]] as const) {
      s.kutiya("boya", cv, lw * 0.66, hh, 0.012, lw / 2, y, 0.024, { b: 0.005 });
    }
    s.kutiya("hrom", "#c9ccce", 0.035, 0.16, 0.012, lw - 0.08, 0.98, 0.027);
    s.kutiya("hrom", "#c9ccce", 0.12, 0.018, 0.018, lw - 0.12, 1.06, 0.062);
    s.cil("hrom", "#c9ccce", 0.009, 0.009, 0.045, lw - 0.075, 1.045, 0.045, { rx: Math.PI / 2 });
  });
}

/** Завеса с истински гънки, висяща от корниз. */
export function zavesa(s: Stroitel, w: number, h: number, cv = "#e7ded0") {
  const g = new THREE.PlaneGeometry(w, h, 90, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), dolu = 0.5 - p.getY(i) / h;
    p.setZ(i, Math.sin((x / w) * Math.PI * 2 * (w / 0.13)) * 0.032 * (0.7 + dolu * 0.5));
  }
  g.computeVertexNormals();
  s.geo("list", cv, g, 0, h / 2, 0);
}

export function korniz(s: Stroitel, w: number, y: number, cv = "#3a3d40") {
  s.cil("metal", cv, 0.013, 0.013, w, 0, y - w / 2, 0.1, { rz: Math.PI / 2 });
  for (const x of [-w / 2, w / 2]) { s.sfera("metal", cv, 0.026, x, y, 0.1); s.kutiya("metal", cv, 0.02, 0.02, 0.1, x * 0.92, y - 0.01, 0.05); }
}

type Lice = NonNullable<Parameters<typeof stena>[3]> & { fn?: () => void };

/** Стая в разрез: постамент, задна стена (z = -D/2) и лява стена (x = -W/2).
    fn на стената работи в нейните координати: x по дължината, +z навътре. */
export function staya(s: Stroitel, o: { W: number; D: number; H?: number; pod: Mat; podCv?: string; zad?: Lice; lyava?: Lice | false }) {
  const { W, D, H = 2.6 } = o;
  postament(s, W, D, o.pod, o.podCv);
  s.v(-W / 2, 0, -D / 2, 0, () => { stena(s, W, H, o.zad); o.zad?.fn?.(); });
  if (o.lyava !== false) s.kutiya("gips", o.zad?.cv ?? BYALO, 0.166, H - 0.01, 0.166, -W / 2 - 0.08, 0, -D / 2 - 0.08, { b: 0 }); // ъгълът: без процеп между двете стени
  if (o.lyava !== false) s.v(-W / 2, 0, D / 2, Math.PI / 2, () => { stena(s, D, H, o.lyava || {}); if (o.lyava) o.lyava.fn?.(); });
}

/** Завеси от двете страни на прозорец с начало x и ширина w. */
export function zavesi(s: Stroitel, x: number, w: number, H: number, cv?: string) {
  s.v(x + w / 2, 0, 0, 0, () => korniz(s, w + 0.7, H));
  for (const q of [x - 0.12, x + w + 0.12]) s.v(q, 0.03, 0.1, 0, () => zavesa(s, 0.46, H - 0.04, cv));
}

/** Облицовка върху вътрешното лице на стена. */
export function oblicovka(s: Stroitel, mat: Mat, cv: string, x: number, w: number, y: number, h: number, deb = 0.012) {
  s.kutiya(mat, cv, w, h, deb, x + w / 2, y, deb / 2, { b: 0.002 });
}

/** Летвена стена от дърво. */
export function letvi(s: Stroitel, x: number, w: number, y: number, h: number, cv = DAB) {
  s.kutiya("mat", "#2b2623", w, h, 0.012, x + w / 2, y, 0.006);
  const n = Math.round(w / 0.07);
  for (let i = 0; i < n; i++) s.kutiya("darvo", cv, 0.042, h, 0.03, x + (i + 0.5) * (w / n), y, 0.027, { b: 0.004 });
}

/** Релса с насочени спотове. */
export function spotove(s: Stroitel, w: number, n: number, cv = "#26292c") {
  s.kutiya("boya", cv, w, 0.03, 0.035, 0, 0, 0);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n;
    s.cil("boya", cv, 0.012, 0.012, 0.06, x, -0.06, 0);
    s.cil("boya", cv, 0.038, 0.038, 0.13, x, -0.17, 0.02, { rx: -0.5 });
    s.cil("svetlo", "#fff0cf", 0.031, 0.031, 0.004, x, -0.17, 0.052, { rx: -0.5 });
  }
}
