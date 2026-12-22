// Дребните неща, които правят стаята обитавана: одеяло и килим в спалнята,
// книги и чаша на нощното шкафче, дъски, буркани и чайник на плота, чинии на
// масата, кърпи, поставка и килимче в банята. Всичко стъпва върху мебелите от проекта.

import { Formi, kutM, lokal } from "./formi";
import { kutL, litsa, svobodno } from "./detaili";
import { chastiNa, otpechatakM, type AMebel, type AProekt } from "./tipove";

export function postroiDekor(p: AProekt, f: Formi) {
  let nKuhnya = 0;
  for (const m of p.mebeli) {
    if (m.vid === "leglo" || m.vid === "detskoLeglo") leglo(p, m, f);
    else if (m.vid === "noshtnoShkafche") shkafche(m, f);
    else if (m.vid === "kuhnyaDolen") {
      if (m.podvid !== "mivka" && m.podvid !== "kotlon" && m.podvid !== "furna" && m.podvid !== "hladilnik" && m.podvid !== "kolonaFurna" && m.sh >= 0.38) plot(m, f, nKuhnya++);
    } else if (m.vid === "ostrov") kupa(m.x, m.z + m.v, m.y, f);
    else if (m.vid === "trapezMasa") masa(p, m, f);
    else if (m.vid === "mivkaBanya") mivka(m, f);
    else if (m.vid === "dush") kilimche(p, m, f);
    else if (m.vid === "divan") odeyaloDivan(m, f);
  }
  kerpi(p, f);
}

function leglo(p: AProekt, m: AMebel, f: Formi) {
  const { sh, d } = m;
  // плетено одеяло през долната третина, спуска се отстрани
  const z0 = d / 2 - 0.78;
  const z1 = d / 2 - 0.24;
  kutM(f, m, "odeyalo", -sh / 2 - 0.018, sh / 2 + 0.018, 0.53, 0.562, z0, z1, 0.014, 3);
  for (const s of [-1, 1]) kutM(f, m, "odeyalo", s * (sh / 2 + 0.004), s * (sh / 2 + 0.024), 0.24, 0.55, z0 + 0.006, z1 - 0.006, 0.009, 2);
  // килим под леглото, ако в стаята няма: излиза с 55 см от двете страни
  if (p.mebeli.some((q) => q.staia === m.staia && q.vid === "kilim") || sh < 1.2) return;
  const st = p.stai.find((q) => q.id === m.staia);
  if (!st) return;
  const { na } = lokal(m);
  const [ax, az] = na(-sh / 2 - 0.55, -d / 2 + 0.75);
  const [bx, bz] = na(sh / 2 + 0.55, d / 2 + 0.42);
  const r = { x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(az, bz), y1: Math.max(az, bz) };
  const g = chastiNa(st)[0];
  r.x0 = Math.max(r.x0, g.x0 + 0.12);
  r.x1 = Math.min(r.x1, g.x1 - 0.12);
  r.y0 = Math.max(r.y0, g.y0 + 0.12);
  r.y1 = Math.min(r.y1, g.y1 - 0.12);
  // отдръпва се от гардероби и шкафчета
  for (const q of p.mebeli) {
    if (q.staia !== m.staia || q.id === m.id || q.z > 0.1 || q.vid === "leglo") continue;
    const o = otpechatakM(q);
    if (o.x0 >= r.x1 || o.x1 <= r.x0 || o.y0 >= r.y1 || o.y1 <= r.y0) continue;
    const otsechki = [
      { k: "x1" as const, v: o.x0 - 0.05, zag: r.x1 - o.x0 },
      { k: "x0" as const, v: o.x1 + 0.05, zag: o.x1 - r.x0 },
      { k: "y1" as const, v: o.y0 - 0.05, zag: r.y1 - o.y0 },
      { k: "y0" as const, v: o.y1 + 0.05, zag: o.y1 - r.y0 },
    ].sort((a, b) => a.zag - b.zag)[0];
    r[otsechki.k] = otsechki.v;
  }
  if (r.x1 - r.x0 < 1 || r.y1 - r.y0 < 1) return;
  f.kut("kilim", r.x0, 0.0005, r.y0, r.x1, 0.012, r.y1, 0.005);
}

function shkafche(m: AMebel, f: Formi) {
  const y = m.z + m.v;
  if (m.sh < 0.34) return;
  const x = m.sh * 0.24;
  kutM(f, m, "kniga1", x - 0.075, x + 0.075, y, y + 0.022, -0.04, 0.09, 0.002);
  kutM(f, m, "kniga2", x - 0.065, x + 0.07, y + 0.022, y + 0.04, -0.035, 0.08, 0.002);
}

const BURKAN: [number, number][] = [
  [0.001, 0],
  [0.046, 0],
  [0.05, 0.006],
  [0.05, 0.13],
  [0.044, 0.142],
  [0.001, 0.142],
];

function plot(m: AMebel, f: Formi, n: number) {
  const y = m.z + m.v + 0.001;
  const { na } = lokal(m);
  const zg = -m.d / 2 + 0.02;
  const vid = n % 4;
  if (vid === 0) {
    // две дъски, подпрени на гърба
    kutM(f, m, "darvoDekor", -0.17, 0.09, y, y + 0.36, zg, zg + 0.018, 0.012);
    kutM(f, m, "darvoTamno", -0.02, 0.17, y, y + 0.27, zg + 0.02, zg + 0.036, 0.012);
  } else if (vid === 1) {
    [0.055, 0, -0.03].forEach((dh, i) => {
      const [x, z] = na(-0.13 + i * 0.12, zg + 0.09);
      f.tyalo("keramikaD", BURKAN.map(([r, h]) => [r * (1 - i * 0.08), h * (1 + dh * 6)] as [number, number]), x, y, z);
      f.cil("darvoDekor", 0.047 * (1 - i * 0.08), 0.016, x, y + 0.142 * (1 + dh * 6), z, 28);
    });
  } else if (vid === 2) {
    const [x, z] = na(0, zg + 0.16);
    f.tyalo(
      "chaynik",
      [
        [0.001, 0],
        [0.085, 0],
        [0.088, 0.012],
        [0.076, 0.12],
        [0.06, 0.19],
        [0.05, 0.2],
        [0.012, 0.212],
        [0.014, 0.228],
        [0.001, 0.23],
      ],
      x,
      y,
      z,
      36,
    );
    kutM(f, m, "chaynik", 0.085, 0.1, y + 0.05, y + 0.18, zg + 0.152, zg + 0.17, 0.005);
    kutM(f, m, "chaynik", 0.05, 0.1, y + 0.165, y + 0.18, zg + 0.152, zg + 0.17, 0.005);
  } else {
    const [x, z] = na(0, zg + 0.12);
    f.tyalo(
      "keramikaD",
      [
        [0.001, 0],
        [0.055, 0],
        [0.075, 0.08],
        [0.07, 0.11],
        [0.063, 0.11],
        [0.001, 0.09],
      ],
      x,
      y,
      z,
    );
    klonki(f, x, y + 0.09, z, 0.2, 9);
  }
}

function klonki(f: Formi, x: number, y: number, z: number, h: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + i * 0.7;
    const r = 0.03 + 0.05 * ((i * 7) % 5) * 0.25;
    const hh = h * (0.6 + 0.4 * (((i * 3) % 5) / 4));
    for (let k = 1; k <= 4; k++) {
      const t = k / 4;
      const px = x + Math.cos(a) * r * t * 1.7;
      const pz = z + Math.sin(a) * r * t * 1.7;
      f.kut("zeleno", px - 0.011, y + hh * t - 0.017, pz - 0.011, px + 0.011, y + hh * t + 0.017, pz + 0.011, 0.0105, 2);
    }
  }
}

function kupa(x: number, y: number, z: number, f: Formi) {
  f.tyalo(
    "keramikaD",
    [
      [0.001, 0],
      [0.06, 0],
      [0.12, 0.045],
      [0.14, 0.085],
      [0.133, 0.086],
      [0.112, 0.05],
      [0.055, 0.01],
      [0.001, 0.01],
    ],
    x,
    y,
    z,
    40,
  );
  const plod: [number, number, number][] = [
    [-0.05, 0.05, 0.02],
    [0.045, 0.05, 0.035],
    [0.005, 0.052, -0.05],
    [0.0, 0.1, 0.0],
  ];
  plod.forEach(([dx, dy, dz], i) => f.kut(i % 2 ? "limon" : "yabalka", x + dx - 0.037, y + dy - 0.022, z + dz - 0.037, x + dx + 0.037, y + dy + 0.05, z + dz + 0.037, 0.0355, 5));
}

function masa(p: AProekt, m: AMebel, f: Formi) {
  const y = m.z + m.v + 0.001;
  const r = otpechatakM(m);
  for (const s of p.mebeli) {
    if (s.vid !== "stol" || s.staia !== m.staia) continue;
    const dx = Math.max(r.x0 - s.x, 0, s.x - r.x1);
    const dy = Math.max(r.y0 - s.y, 0, s.y - r.y1);
    if (Math.hypot(dx, dy) > 0.42) continue;
    const x = Math.min(r.x1 - 0.19, Math.max(r.x0 + 0.19, s.x));
    const z = Math.min(r.y1 - 0.19, Math.max(r.y0 + 0.19, s.y));
    f.cil("podlozhka", 0.17, 0.003, x, y, z, 40);
    f.tyalo(
      "keramikaD",
      [
        [0.001, 0.003],
        [0.075, 0.003],
        [0.128, 0.018],
        [0.127, 0.021],
        [0.075, 0.008],
        [0.001, 0.008],
      ],
      x,
      y,
      z,
      44,
    );
  }
}

function mivka(m: AMebel, f: Formi) {
  const y = m.z + m.v + 0.001;
  const { na } = lokal(m);
  if (m.sh < 0.48) return;
  const s = m.sh / 2 - 0.055;
  const [x, z] = na(s, -m.d / 2 + 0.1);
  f.tyalo(
    "dozator",
    [
      [0.001, 0],
      [0.03, 0],
      [0.032, 0.006],
      [0.032, 0.1],
      [0.024, 0.118],
      [0.009, 0.122],
      [0.009, 0.145],
      [0.001, 0.145],
    ],
    x,
    y,
    z,
    28,
  );
  kutM(f, m, "metal", s - 0.006, s + 0.006, y + 0.143, y + 0.152, -m.d / 2 + 0.095, -m.d / 2 + 0.145, 0.003);
  const [x2, z2] = na(-s, -m.d / 2 + 0.1);
  f.tyalo("keramikaD", [[0.001, 0], [0.032, 0], [0.034, 0.09], [0.03, 0.09], [0.001, 0.07]], x2, y, z2, 28);
}

function kilimche(p: AProekt, m: AMebel, f: Formi) {
  const { na } = lokal(m);
  const w = Math.min(0.62, m.sh - 0.1) / 2;
  const [ax, az] = na(-w, m.d / 2 + 0.06);
  const [bx, bz] = na(w, m.d / 2 + 0.48);
  const r = { x0: Math.min(ax, bx), x1: Math.max(ax, bx), y0: Math.min(az, bz), y1: Math.max(az, bz) };
  const st = p.stai.find((s) => s.id === m.staia);
  if (!st || !chastiNa(st).some((c) => r.x0 > c.x0 && r.x1 < c.x1 && r.y0 > c.y0 && r.y1 < c.y1)) return;
  if (p.mebeli.some((q) => q.id !== m.id && q.z < 0.1 && ((o) => o.x0 < r.x1 && o.x1 > r.x0 && o.y0 < r.y1 && o.y1 > r.y0)(otpechatakM(q)))) return;
  f.kut("kerpa", r.x0, 0.0005, r.y0, r.x1, 0.018, r.y1, 0.008);
}

function odeyaloDivan(m: AMebel, f: Formi) {
  // одеяло, метнато през десния подлакътник
  const a = m.sh / 2;
  kutM(f, m, "odeyalo", a - 0.19, a + 0.012, 0.632, 0.65, -0.12, 0.26, 0.008);
  kutM(f, m, "odeyalo", a + 0.002, a + 0.014, 0.28, 0.645, -0.12, 0.26, 0.005);
  kutM(f, m, "odeyalo", a - 0.19, a - 0.176, 0.46, 0.645, -0.12, 0.26, 0.005);
}

// Лира за кърпи: на първата свободна стена на банята, с една метната кърпа.
function kerpi(p: AProekt, f: Formi) {
  for (const st of p.stai) {
    if (!/banya/.test(st.id)) continue;
    const ls = litsa(p).filter((l) => l.staia === st.id);
    for (const l of ls) {
      let gotovo = false;
      for (let a = l.a0 + 0.32; a < l.a1 - 0.3; a += 0.12) {
        if (!svobodno(p, l, a - 0.27, a + 0.27, 0.85, 1.85, 0.35, 0.16)) continue;
        for (const s of [-1, 1]) kutL(f, l, "metal", a + s * 0.23 - 0.011, a + s * 0.23 + 0.011, 0.92, 1.72, 0.05, 0.072, 0.009);
        for (let y = 0.98; y < 1.7; y += 0.105) kutL(f, l, "metal", a - 0.23, a + 0.23, y, y + 0.016, 0.054, 0.07, 0.007);
        for (const s of [-1, 1]) for (const y of [1.0, 1.62]) kutL(f, l, "metal", a + s * 0.23 - 0.008, a + s * 0.23 + 0.008, y, y + 0.016, 0, 0.052, 0.004);
        kutL(f, l, "kerpa", a - 0.17, a + 0.13, 1.2, 1.52, 0.074, 0.094, 0.008, 3);
        kutL(f, l, "kerpa", a - 0.17, a + 0.13, 1.505, 1.522, 0.04, 0.094, 0.008, 3);
        gotovo = true;
        break;
      }
      if (gotovo) break;
    }
  }
}
