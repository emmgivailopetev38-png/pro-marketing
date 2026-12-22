/* Търговското: хладилна витрина, стелаж със стока, маса за опаковане, стелаж за палети. */
import type { Stroitel } from "../osnova/stroitel";
import { sluchai } from "../osnova/teksturi";
import { raft } from "./mebeli";
import { burkan, butilka, kashon, paleKashoni } from "./stoka";

/** Витрина с извито стъкло; fn реди стоката върху плота на y = 0,86. */
export function hladVitrina(s: Stroitel, w: number, o: { cv?: string; fn?: () => void } = {}) {
  s.kutiya("boya", "#24292c", w - 0.06, 0.12, 0.8); s.kutiya("boya", o.cv ?? "#8f2f28", w, 0.6, 0.95, 0, 0.12, 0, { b: 0.02 }); s.kutiya("metal", "#c9ced1", w + 0.02, 0.07, 0.98, 0, 0.71, 0);
  s.kutiya("metal", "#e3e7e8", w - 0.05, 0.02, 0.84, 0, 0.8, 0.02);
  for (const q of [-1, 1]) s.v(q * (w / 2 - 0.012), 0.78, 0, { ry: Math.PI / 2 }, () => s.profil("staklo", "#bfe0e6", [[-0.46, 0], [0.46, 0], [0.34, 0.42], [-0.05, 0.55], [-0.46, 0.55]], 0.014, 0, 0, 0, { b: 0 }));
  s.v(0, 0.78, 0.46, { rx: -0.28 }, () => s.kutiya("staklo", "#bfe0e6", w - 0.03, 0.44, 0.012)); s.v(0, 1.2, 0.335, { rx: -1.24 }, () => s.kutiya("staklo", "#bfe0e6", w - 0.03, 0.41, 0.012));
  s.kutiya("mramor", "#f2efe9", w + 0.02, 0.035, 0.42, 0, 1.32, -0.27); s.kutiya("svetlo", "#fff3df", w - 0.1, 0.02, 0.03, 0, 1.3, -0.05);
  o.fn?.();
}

/** Рафт, пълен с различна стока: кутии, буркани, бутилки. */
export function raftStoka(s: Stroitel, w: number, h: number, n: number, cv: string[], seme = 3, darvo = "#d3ad7d") {
  const r = sluchai(seme * 31 + 5);
  raft(s, w, h, 0.38, n, { cv: darvo }, (y, i) => {
    let x = -w / 2 + 0.05; const vid = (i + seme) % 3;
    while (x < w / 2 - 0.16) {
      const c = cv[Math.floor(r() * cv.length)];
      if (vid === 0) { const q = 0.055 + r() * 0.02; burkan(s, q, 0.2 + r() * 0.06, c, x + q, y, 0.02, "#24282b"); x += q * 2 + 0.018; }
      else if (vid === 1) { const q = 0.13 + r() * 0.05; s.kutiya("boya", c, q, 0.18 + r() * 0.08, 0.2, x + q / 2, y, 0.02, { b: 0.003 }); s.kutiya("mat", "#fbfaf6", q * 0.7, 0.07, 0.003, x + q / 2, y + 0.06, 0.122); x += q + 0.012; }
      else { butilka(s, 0.26 + r() * 0.03, c, x + 0.04, y, 0.03); x += 0.088; }
    }
  });
}

export function pakMasa(s: Stroitel, w = 1.9) {
  s.kutiya("darvo", "#d8b487", w, 0.04, 0.85, 0, 0.88, 0); for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) for (const z of [-0.36, 0.36]) s.kutiya("boya", "#4a545b", 0.06, 0.88, 0.06, x, 0, z); s.kutiya("darvo", "#c9a676", w - 0.16, 0.025, 0.7, 0, 0.25, 0);
  for (let i = 0; i < 9; i++) s.kutiya("mat", i % 2 ? "#c79a66" : "#bd8f5b", 0.5, 0.012, 0.38, -w / 2 + 0.4, 0.276 + i * 0.012, 0);
  s.v(w / 2 - 0.28, 0.92, -0.2, 0, () => { s.strug("mat", "#c99c5e", [[0.035, 0], [0.07, 0], [0.07, 0.05], [0.035, 0.05], [0.035, 0]], 0, 0, 0); });
}

/** Стелаж за палети: оранжеви греди, сини колони. */
export function palStelazh(s: Stroitel, polya: number, niva: number, cv: string[] = ["#c79a66", "#d5ab78", "#b98a55"]) {
  const w = 1.5, W = polya * w, H = niva * 1.45;
  for (let i = 0; i <= polya; i++) for (const z of [-0.45, 0.45]) { s.kutiya("boya", "#2f5d8f", 0.09, H + 0.25, 0.08, -W / 2 + i * w, 0, z); s.kutiya("boya", "#e2a72b", 0.12, 0.3, 0.1, -W / 2 + i * w, 0, z); }
  for (let n = 0; n < niva; n++) { if (n) for (const z of [-0.45, 0.45]) s.kutiya("boya", "#df7426", W, 0.12, 0.05, 0, n * 1.45 - 0.12, z); for (let i = 0; i < polya; i++) if ((i + n * 2) % 5 !== 4) s.v(-W / 2 + w * (i + 0.5), n * 1.45, 0, 0, () => paleKashoni(s, (i + n) % 2 ? 3 : 2, cv[(i + n) % cv.length])); }
}

export function pratki(s: Stroitel, x: number, z: number, n = 5) { const r = sluchai(n * 13); for (let i = 0; i < n; i++) kashon(s, 0.3 + r() * 0.16, 0.2 + r() * 0.14, 0.28, x + (i % 2) * 0.5, Math.floor(i / 2) * 0.3, z + (r() - 0.5) * 0.06, (r() - 0.5) * 0.3); }
