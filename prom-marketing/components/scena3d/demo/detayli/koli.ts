/* Превозните средства: профил с истински пропорции, стъкла, колела, фарове. */
import type { Stroitel, Tochka } from "../osnova/stroitel";

export function kolelo(s: Stroitel, r: number, w: number, x: number, z: number) {
  const st = z > 0 ? 1 : -1;
  s.v(x, r, z, { rx: Math.PI / 2 }, () => {
    s.strug("mat", "#1a1c1e", [[r * 0.62, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.93, w / 2], [r * 0.62, w / 2]], 0, 0, 0, { seg: 32 });
    s.cil("metal", "#c3c8cb", r * 0.62, r * 0.62, w * 0.7, 0, -w * 0.35, 0);
    s.cil("boya", "#2b2f33", r * 0.5, r * 0.5, 0.01, 0, st * w * 0.36 - 0.005, 0);
    for (let i = 0; i < 5; i++) s.kutiya("metal", "#d5d9db", r * 0.5, 0.02, r * 0.15, Math.cos(i * 1.2566) * r * 0.3, st * w * 0.37 - 0.01, Math.sin(i * 1.2566) * r * 0.3, { ry: -i * 1.2566 });
    s.cil("hrom", "#e3e6e8", r * 0.13, r * 0.13, 0.03, 0, st * w * 0.38 - 0.015, 0, { seg: 14 });
  });
}

const STAKLO = "#1b262e";

/** Микробус 5,3 м; предницата е към +x. table = рисунка за страницата. */
export function van(s: Stroitel, cv = "#f6f5f1", o: { ivica?: string; tabela?: HTMLCanvasElement; zadna?: boolean } = {}) {
  const w = 1.92;
  const p: Tochka[] = [[-2.62, 0.42], [-2.66, 2.25], [-2.5, 2.42], [0.95, 2.42], [1.28, 2.26], [1.88, 1.42], [2.5, 1.18], [2.64, 0.98], [2.68, 0.42]];
  s.profil("lak", cv, p, w, 0, 0, 0, { b: 0.07 });
  s.kutiya("boya", "#24282b", 5.24, 0.2, w - 0.06, 0, 0.3, 0, { b: 0.04 });
  // предно и странични стъкла
  s.profil("lak", STAKLO, [[1.3, 2.18], [1.9, 1.4], [1.94, 1.42], [1.35, 2.22]], w - 0.26, 0.018, 0, 0, { b: 0 });
  for (const z of [w / 2 + 0.002, -w / 2 - 0.002]) {
    s.profil("lak", STAKLO, [[0.42, 1.4], [0.42, 2.1], [1.16, 2.1], [1.64, 1.4]], 0.012, 0, 0, z, { b: 0.004 });
    for (const x of [0.3, 1.72]) s.kutiya("boya", "#a9adaf", 0.008, 1.3, 0.006, x, 0.5, z, { b: 0.001 });
    s.kutiya("boya", "#2b2f32", 0.17, 0.035, 0.03, 0.52, 1.2, z);
    s.kutiya("boya", "#2b2f32", 2.7, 0.035, 0.012, -1.1, 1.05, z);
    if (o.ivica) s.kutiya("lak", o.ivica, 2.86, 0.13, 0.006, -1.15, 0.62, z, { b: 0.001 });
    s.kutiya("boya", "#24282b", 0.1, 0.24, 0.16, 1.6, 1.42, z > 0 ? z + 0.12 : z - 0.12, { b: 0.03 });
  }
  if (o.tabela) { s.risunka(o.tabela, 2.3, 0.62, -1.16, 1.62, w / 2 + 0.006, {}, false); s.risunka(o.tabela, 2.3, 0.62, -1.16, 1.62, -w / 2 - 0.006, { ry: Math.PI }, false); }
  s.kutiya("boya", "#24282b", 0.06, 0.2, 1.1, 2.655, 0.66, 0, { b: 0.02 });
  for (const z of [-0.74, 0.74]) {
    s.kutiya("lak", "#f4f8fb", 0.14, 0.2, 0.3, 2.56, 0.88, z, { b: 0.05 });
    s.kutiya("svetlo", "#fffbe8", 0.01, 0.07, 0.14, 2.632, 0.94, z);
    s.kutiya("lak", "#b3271e", 0.03, 0.52, 0.12, -2.65, 0.95, z * 1.13, { b: 0.01 });
  }
  s.kutiya("boya", "#eceff0", 0.012, 0.11, 0.5, 2.69, 0.44, 0);
  for (const x of [-1.62, 1.72]) for (const z of [-0.86, 0.86]) { s.cil("mat", "#111315", 0.43, 0.43, 0.08, x, 0.36, z * 1.075, { rx: Math.PI / 2 }); kolelo(s, 0.35, 0.22, x, z * 1.02); }
}

/** Камион соло: кабина + каросерия; предницата е към +x. L = дължина на каросерията. */
export function kamion(s: Stroitel, cv = "#2f6fb0", o: { L?: number; karos?: string; tabela?: HTMLCanvasElement; vid?: "furgon" | "samosval" | "otvoren" } = {}) {
  const L = o.L ?? 6, w = 2.45, kx = L / 2 + 0.3, vid = o.vid ?? "furgon";
  for (const z of [-0.42, 0.42]) s.kutiya("boya", "#2a2e31", L + 2.1, 0.24, 0.09, 0.9, 0.72, z);
  const p: Tochka[] = [[0, 0.5], [0, 2.86], [0.24, 3.0], [1.35, 3.0], [1.72, 2.72], [2.02, 1.66], [2.08, 0.5]];
  s.v(kx, 0, 0, 0, () => {
    s.profil("lak", cv, p, w - 0.06, 0, 0, 0, { b: 0.08 });
    s.profil("lak", STAKLO, [[1.72, 2.62], [2.0, 1.72], [2.045, 1.73], [1.77, 2.66]], w - 0.34, 0, 0, 0, { b: 0 });
    for (const z of [w / 2 - 0.026, -w / 2 + 0.026]) {
      s.profil("lak", STAKLO, [[0.62, 1.72], [0.62, 2.6], [1.5, 2.6], [1.82, 1.72]], 0.014, 0, 0, z, { b: 0.004 });
      for (const x of [0.5, 1.9]) s.kutiya("boya", "#16191b", 0.01, 2.1, 0.006, x, 0.66, z, { b: 0.001 });
      s.kutiya("hrom", "#cfd3d5", 0.18, 0.035, 0.03, 0.72, 1.5, z);
      s.kutiya("boya", "#1f2326", 0.12, 0.46, 0.2, 1.92, 1.86, z > 0 ? z + 0.14 : z - 0.14, { b: 0.03 });
      s.kutiya("metal", "#8c9296", 0.42, 0.05, 0.12, 0.9, 0.52, z);
    }
    s.kutiya("boya", "#1f2326", 0.07, 0.66, 1.7, 2.05, 0.92, 0, { b: 0.02 });
    for (let i = 0; i < 4; i++) s.kutiya("metal", "#9aa0a4", 0.02, 0.03, 1.56, 2.09, 1.0 + i * 0.14, 0);
    s.kutiya("boya", "#d9dcdd", 0.2, 0.3, w - 0.08, 2.03, 0.42, 0, { b: 0.05 });
    for (const z of [-0.92, 0.92]) { s.kutiya("lak", "#f4f8fb", 0.05, 0.16, 0.36, 2.13, 0.52, z, { b: 0.02 }); s.kutiya("svetlo", "#fffbe8", 0.01, 0.07, 0.18, 2.156, 0.565, z); }
    s.kutiya("lak", cv, 1.0, 0.34, w - 0.5, 0.62, 3.0, 0, { b: 0.1 });
  });
  const x0 = -L / 2, kar = o.karos ?? "#f3f2ee";
  if (vid === "furgon") {
    s.kutiya("lak", kar, L, 2.45, w, 0, 1.0, 0, { b: 0.03 });
    for (const z of [-1, 1]) for (const y of [1.0, 3.4]) s.kutiya("metal", "#a4aaad", L, 0.07, 0.03, 0, y, (z * w) / 2);
    for (const z of [-0.58, 0.58]) { s.kutiya("lak", "#e6e5e0", 0.03, 2.2, 1.1, x0 - 0.012, 1.12, z); for (const q of [-0.36, 0.36]) s.cil("metal", "#8c9296", 0.018, 0.018, 2.2, x0 - 0.045, 1.12, z + q); }
    if (o.tabela) { s.risunka(o.tabela, L * 0.72, L * 0.18, 0, 2.3, w / 2 + 0.006, {}, false); s.risunka(o.tabela, L * 0.72, L * 0.18, 0, 2.3, -w / 2 - 0.006, { ry: Math.PI }, false); }
  } else {
    const hh = vid === "samosval" ? 1.35 : 0.6;
    s.kutiya("boya", "#4a5055", L, 0.14, w, 0, 0.96, 0);
    for (const z of [-1, 1]) { s.kutiya("boya", kar, L, hh, 0.06, 0, 1.1, z * (w / 2 - 0.03)); for (let i = 0; i <= 6; i++) s.kutiya("boya", kar, 0.09, hh, 0.05, x0 + 0.05 + (i * (L - 0.1)) / 6, 1.1, z * (w / 2 + 0.02)); s.kutiya("boya", kar, L, 0.09, 0.11, 0, 1.1 + hh, z * (w / 2 - 0.01)); }
    for (const x of [x0 + 0.03, -x0 - 0.03]) s.kutiya("boya", kar, 0.06, hh, w, x, 1.1, 0);
  }
  for (const z of [-0.98, 0.98]) {
    s.kutiya("lak", "#b3271e", 0.03, 0.12, 0.34, x0 - 0.03, 0.78, z);
    s.kutiya("boya", "#7c8387", L * 0.36, 0.42, 0.05, 0.35, 0.5, z * 1.12);
    for (const x of L > 5 ? [x0 + 0.95, x0 + 2.05] : [x0 + 1.15]) kolelo(s, 0.5, 0.34, x, z);
    kolelo(s, 0.5, 0.32, kx + 1.1, z);
  }
}

export function lekaKola(s: Stroitel, cv = "#b23a35") {
  const w = 1.78;
  s.profil("lak", cv, [[-2.1, 0.32], [-2.14, 0.86], [-1.96, 0.98], [1.0, 0.98], [1.98, 0.8], [2.12, 0.6], [2.1, 0.32]], w, 0, 0, 0, { b: 0.09 });
  s.profil("lak", STAKLO, [[-1.75, 0.94], [-1.32, 1.42], [0.22, 1.44], [1.02, 0.94]], w - 0.2, 0, 0, 0, { b: 0.08 });
  s.profil("lak", cv, [[-1.36, 1.4], [-1.3, 1.46], [0.2, 1.48], [0.3, 1.4]], w - 0.24, 0, 0, 0, { b: 0.015 });
  for (const z of [w / 2 - 0.1, -w / 2 + 0.1]) s.profil("lak", cv, [[-0.5, 0.92], [-0.46, 1.44], [-0.36, 1.44], [-0.38, 0.92]], 0.05, 0, 0, z, { b: 0.01 });
  for (const z of [-0.62, 0.62]) { s.kutiya("lak", "#f4f8fb", 0.1, 0.12, 0.34, 2.02, 0.62, z, { b: 0.04 }); s.kutiya("lak", "#a8231b", 0.06, 0.13, 0.36, -2.11, 0.7, z, { b: 0.02 }); }
  for (const x of [-1.3, 1.32]) for (const z of [-0.78, 0.78]) { s.cil("mat", "#111315", 0.37, 0.37, 0.06, x, 0.3, z * 1.1, { rx: Math.PI / 2 }); kolelo(s, 0.31, 0.2, x, z * 1.03); }
}

/** Мотокар; вилиците са към +x. */
export function motokar(s: Stroitel, cv = "#e9a92c", vdig = 0.12) {
  s.kutiya("lak", cv, 1.35, 0.55, 0.98, -0.45, 0.24, 0, { b: 0.08 });
  s.kutiya("boya", "#2b2f32", 0.42, 0.62, 0.94, -0.98, 0.28, 0, { b: 0.09 });
  s.kutiya("mat", "#24282b", 0.42, 0.1, 0.46, -0.45, 0.79, 0, { b: 0.03 });
  s.kutiya("mat", "#24282b", 0.08, 0.44, 0.44, -0.68, 0.84, 0, { b: 0.03, rz: 0.12 });
  for (const z of [-0.44, 0.44]) { s.traba("boya", "#2b2f32", [[-0.98, 0.85, z], [-0.92, 2.0, z], [0.08, 2.05, z], [0.24, 0.75, z]], 0.026, { ostar: true }); s.kutiya("metal", "#565d62", 0.1, 2.0, 0.09, 0.34, 0.08, z * 0.72); }
  for (let i = 0; i < 4; i++) s.kutiya("boya", "#2b2f32", 0.05, 0.03, 0.86, -0.8 + i * 0.26, 2.03, 0);
  s.kutiya("metal", "#3a4044", 0.05, 0.36, 0.82, 0.42, vdig + 0.02, 0);
  for (const z of [-0.24, 0.24]) s.kutiya("metal", "#4b5257", 1.05, 0.04, 0.12, 0.94, vdig, z);
  for (const x of [0.12, -0.98]) for (const z of [-0.44, 0.44]) kolelo(s, x > 0 ? 0.29 : 0.23, 0.2, x, z);
}
