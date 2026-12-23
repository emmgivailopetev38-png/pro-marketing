import type { CSSProperties } from "react";

/* Темите на комплекта. Всяка е палитра + заобленост; акцентът може да е всякакъв цвят:
   текстът върху него и мастилото му се доизчисляват, докато контрастът стане AA (4,5:1). */

export type Tema = "topla" | "hladna" | "tamna" | "zelena" | "grafit" | "vino";

type Palitra = {
  fon: string; fon2: string; kart: string; lin: string; lin2: string;
  t: string; t2: string; t3: string; ak: string;
  /** Началото: фон, текст, втори текст. */
  n: string; nt: string; nt2: string;
  /** Лентата на рамката. */
  rl: string; rlt: string;
  r: number;
  tamna?: boolean;
};

export const TEMI: Record<Tema, Palitra> = {
  /* хартия и дърво: занаяти, храна, строителство */
  topla: { fon: "#f6f0e4", fon2: "#ede4d2", kart: "#fffdf8", lin: "#e0d5c0", lin2: "#c6b799", t: "#2b2117", t2: "#51453a", t3: "#6a5c4d", ak: "#b0431a", n: "#f0e6d3", nt: "#2b2117", nt2: "#51453a", rl: "#2b2117", rlt: "#fbf5ea", r: 18 },
  /* лед и стомана: счетоводство, офиси, техника */
  hladna: { fon: "#eff4f9", fon2: "#e0e9f2", kart: "#ffffff", lin: "#d2deea", lin2: "#a9bccf", t: "#12202f", t2: "#3a4b5e", t3: "#52647a", ak: "#1257c9", n: "#e3ecf6", nt: "#12202f", nt2: "#3a4b5e", rl: "#12202f", rlt: "#f2f7fc", r: 10 },
  /* нощ: видео, събития, фитнес, техно */
  tamna: { fon: "#0f1420", fon2: "#151c2c", kart: "#1b2438", lin: "#2c3852", lin2: "#485778", t: "#eff3fb", t2: "#c0cadd", t3: "#a0adc6", ak: "#ffb224", n: "#0b0f19", nt: "#f4f7fd", nt2: "#c0cadd", rl: "#080b13", rlt: "#eff3fb", r: 14, tamna: true },
  /* гора и градина: земеделие, здраве, екология */
  zelena: { fon: "#eef4ea", fon2: "#dfeada", kart: "#fcfefa", lin: "#cbdcc4", lin2: "#9db995", t: "#142a1d", t2: "#385040", t3: "#4c6453", ak: "#1d7a42", n: "#133526", nt: "#f3f9ec", nt2: "#cadcc6", rl: "#133526", rlt: "#f3f9ec", r: 24 },
  /* цех и асфалт: производство, транспорт, автомобили */
  grafit: { fon: "#f1f1ee", fon2: "#e3e3de", kart: "#ffffff", lin: "#d3d3cd", lin2: "#a3a39c", t: "#1b1d21", t2: "#44474d", t3: "#5d6067", ak: "#f05a1a", n: "#1b1d21", nt: "#f7f7f4", nt2: "#c5c7cb", rl: "#1b1d21", rlt: "#f7f7f4", r: 4 },
  /* вино и пудра: красота, хотели, подаръци */
  vino: { fon: "#faf1ef", fon2: "#f2e2df", kart: "#fffcfb", lin: "#e7d0cc", lin2: "#c9a29d", t: "#34141d", t2: "#5c3a42", t3: "#744f57", ak: "#8f1f3f", n: "#f4e3e0", nt: "#34141d", nt2: "#5c3a42", rl: "#4a1526", rlt: "#fdf3f1", r: 22 },
};

type Rgb = [number, number, number];
const kamRgb = (h: string): Rgb => {
  const p = h.replace("#", "");
  const d = p.length === 3 ? p.replace(/./g, "$&$&") : p;
  return [0, 2, 4].map((i) => parseInt(d.slice(i, i + 2), 16)) as Rgb;
};
const kamHex = (c: Rgb) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;

/** Смес: `d` е делът на първия цвят. */
export function smes(a: string, b: string, d: number): string {
  const [x, y] = [kamRgb(a), kamRgb(b)];
  return kamHex(x.map((v, i) => v * d + y[i] * (1 - d)) as Rgb);
}

function svetlost(h: string) {
  const [r, g, b] = kamRgb(h).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function kontrast(a: string, b: string): number {
  const [x, y] = [svetlost(a), svetlost(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Най-близкият до `c` цвят, който се чете върху всички фонове. */
export function dokatoSeChete(c: string, fonove: string[], prag = 4.5): string {
  const kam = svetlost(fonove[0]) > 0.18 ? "#000000" : "#ffffff";
  for (let i = 0; i <= 40; i++) {
    const opit = smes(kam, c, i / 40);
    if (fonove.every((f) => kontrast(opit, f) >= prag)) return opit;
  }
  return kam;
}

/** Текстът върху акцента: бял, почти черен или черен, първият, който се чете. */
const varhu = (c: string) => ["#ffffff", "#14161a"].find((x) => kontrast(x, c) >= 4.5) ?? "#000000";

/** CSS променливите за корена. */
export function promenlivi(tema: Tema, akcent?: string): Record<string, string> {
  const p = TEMI[tema];
  const ak = akcent ?? p.ak;
  const akS = smes(ak, p.kart, p.tamna ? 0.18 : 0.11);
  const ok = p.tamna ? "#4cc98a" : "#1b7a48";
  const vn = p.tamna ? "#ffb14a" : "#a85408";
  const okS = smes(ok, p.kart, 0.13);
  const vnS = smes(vn, p.kart, 0.13);
  const fonove = [p.kart, p.fon, p.fon2];
  const nB = dokatoSeChete(ak, [p.n], 3);
  return {
    "--fon": p.fon, "--fon2": p.fon2, "--kart": p.kart, "--lin": p.lin, "--lin2": p.lin2,
    "--t": p.t, "--t2": p.t2, "--t3": p.t3,
    "--ak": ak, "--akT": varhu(ak), "--akM": dokatoSeChete(ak, [...fonove, akS]), "--akS": akS,
    "--ok": dokatoSeChete(ok, [...fonove, okS]), "--okS": okS,
    "--vn": dokatoSeChete(vn, [...fonove, vnS]), "--vnS": vnS,
    "--n": p.n, "--nt": p.nt, "--nt2": p.nt2, "--nAk": dokatoSeChete(ak, [p.n]), "--nB": nB, "--nBT": varhu(nB),
    "--rl": p.rl, "--rlt": p.rlt,
    "--r": `${p.r}px`, "--rm": `${Math.max(3, Math.round(p.r * 0.6))}px`,
  };
}

export const stilTema = (tema: Tema, akcent?: string) => ({ ...promenlivi(tema, akcent), colorScheme: TEMI[tema].tamna ? "dark" : "light" }) as CSSProperties;
