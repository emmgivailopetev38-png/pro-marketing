import type { VidKamera } from "./danni";

/* Движението пред камерата. Чист код без React и без платно.
   Броячът расте само когато траекторията на фигура пресече линията между два кадъра
   (или когато клиент в зоната „каса“ получи бележка). Светът е 360 × 225. */

export const SHIR = 360;
export const VIS = 225;
export const OPASHKA_X = 178;
export const OPASHKA_Y = 143;
export const STAPKA_OP = 25;
export const SHTAND_Y = 156;
/** Линията през прохода може да се мести само преди опашката. */
export const LINIA_MIN = 28;
export const LINIA_MAX = 150;
export const LINIA_NACHALO = 96;
export const VRATA_X = 180;
export const MANEKEN = { x: 300, y: 158 };

const SKOROST = 46;
const LENTI = [174, 188, 203];
const RAFTOVE = [70, 140, 215];

export type Linia = "prohod" | "shtand";
export interface Otsechka {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type Sastoyanie = "hodi" | "kamMyasto" | "chaka" | "obsluzhva" | "sliza" | "izliza";

export interface Figura {
  id: number;
  x: number;
  y: number;
  /** Позицията от предишната стъпка: по нея се проверява пресичането. */
  px: number;
  py: number;
  posoka: 1 | -1;
  lenta: number;
  spira: boolean;
  s: Sastoyanie;
  /** Мястото в опашката или x на рафта. */
  myasto: number;
  chaka: number;
  /** Вече броен от линията: един човек се брои веднъж. */
  broen: boolean;
  svetna: number;
  pct: number;
  cvyat: number;
  faza: number;
  prozr: number;
}

export interface Potok {
  /** Колко фигури тръгват в този час (по масива). */
  tragvat: number;
  /** Колко от тях спират или влизат. */
  spirat: number;
  /** Най-дългата опашка за часа. */
  maxOpashka: number;
}

export interface Stan {
  vid: VidKamera;
  figuri: Figura[];
  sledvasht: number;
  doSledvasht: number;
  doObsluzhvane: number;
  palni: boolean;
  t: number;
  linia: Linia;
  liniaX: number;
  presichania: number;
  belejki: number;
  svetlina: number;
}

/** Повторяемо „случайно“ число: един и същ ден за всеки, който гледа. */
const sluch = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const interval = (vid: VidKamera) => (vid === "kasa" ? 2.6 : vid === "zala" ? 2.4 : 1.25);

/** Колко секунди от деня минават за 1 секунда на екрана: толкова, че в часа да тръгнат точно хората от масива. */
export const uskorenie = (vid: VidKamera, p: Potok) => 3600 / (Math.max(1, p.tragvat) * interval(vid));

export function liniaOtsechka(s: Pick<Stan, "linia" | "liniaX" | "vid">): Otsechka {
  if (s.linia === "prohod") return { x1: s.liniaX, y1: 160, x2: s.liniaX, y2: 218 };
  return s.vid === "vhod" ? { x1: 148, y1: SHTAND_Y, x2: 212, y2: SHTAND_Y } : { x1: 160, y1: SHTAND_Y, x2: 346, y2: SHTAND_Y };
}

/** Пресича ли отсечката (px,py)→(x,y) линията. */
export function presicha(f: Pick<Figura, "x" | "y" | "px" | "py">, l: Otsechka) {
  if (l.x1 === l.x2) {
    if (f.px === f.x || (f.px - l.x1) * (f.x - l.x1) > 0 || f.px === l.x1) return false;
    const y = f.py + ((l.x1 - f.px) / (f.x - f.px)) * (f.y - f.py);
    return y >= l.y1 && y <= l.y2;
  }
  /* Линията пред щанда брои само в посока към него. */
  if (!(f.py > l.y1 && f.y <= l.y1)) return false;
  const x = f.px + ((l.y1 - f.py) / (f.y - f.py)) * (f.x - f.px);
  return x >= l.x1 && x <= l.x2;
}

export const naOpashka = (s: Stan) => s.figuri.filter((f) => f.s === "chaka" || f.s === "obsluzhva");
export const vGlavata = (s: Stan) => s.figuri.find((f) => f.s === "obsluzhva");
const zaeti = (s: Stan) => s.figuri.filter((f) => f.s === "kamMyasto" || f.s === "chaka" || f.s === "obsluzhva");

function novaFigura(s: Stan, p: Potok): Figura {
  const id = s.sledvasht++;
  const samoSpirat = s.vid === "kasa" || s.vid === "zala";
  const dyal = p.spirat / Math.max(1, p.tragvat);
  const spira = samoSpirat || Math.floor((id + 1) * dyal) > Math.floor(id * dyal);
  const posoka: 1 | -1 = s.vid === "kasa" ? -1 : sluch(id) > 0.45 ? 1 : -1;
  const x = posoka === 1 ? -16 : SHIR + 16;
  const lenta = LENTI[Math.floor(sluch(id + 900) * LENTI.length)];
  return {
    id,
    x,
    y: lenta,
    px: x,
    py: lenta,
    posoka,
    lenta,
    spira,
    s: spira ? "kamMyasto" : "hodi",
    myasto: s.vid === "zala" ? RAFTOVE[id % RAFTOVE.length] + Math.round(sluch(id + 40) * 18) : zaeti(s).length,
    chaka: 0,
    broen: false,
    svetna: 0,
    pct: 90 + Math.floor(sluch(id + 77) * 9),
    cvyat: Math.floor(sluch(id + 31) * 6),
    faza: sluch(id + 5) * 6,
    prozr: 1,
  };
}

export function novStan(vid: VidKamera, linia: Linia = "prohod", liniaX = LINIA_NACHALO, seme = 0): Stan {
  return {
    vid,
    figuri: [],
    sledvasht: seme,
    doSledvasht: 0,
    doObsluzhvane: 2,
    palni: true,
    t: 0,
    linia,
    liniaX,
    presichania: 0,
    belejki: 0,
    svetlina: 0,
  };
}

const kam = (ot: number, d: number, stapka: number) => (Math.abs(d - ot) <= stapka ? d : ot + Math.sign(d - ot) * stapka);

function mrudni(f: Figura, s: Stan, dt: number) {
  const v = SKOROST * (0.88 + (f.cvyat % 3) * 0.12) * dt;
  f.px = f.x;
  f.py = f.y;
  if (f.s === "hodi") f.x += f.posoka * v;
  else if (f.s === "kamMyasto") {
    const vrata = s.vid === "vhod";
    const zala = s.vid === "zala";
    const celX = vrata ? VRATA_X : zala ? f.myasto : OPASHKA_X + f.myasto * STAPKA_OP;
    const celY = vrata ? 138 : zala ? 162 : OPASHKA_Y;
    if (f.x !== celX) f.x = kam(f.x, celX, v);
    else if (f.y !== celY) f.y = kam(f.y, celY, v * 0.8);
    else if (vrata) f.s = "izliza";
    else {
      f.s = "chaka";
      f.chaka = 0;
    }
  } else if (f.s === "chaka" || f.s === "obsluzhva") {
    f.chaka += dt;
    if (s.vid === "zala") {
      if (f.chaka > 3 + (f.id % 4)) f.s = "sliza";
    } else {
      f.x = kam(f.x, OPASHKA_X + f.myasto * STAPKA_OP, v);
      if (f.myasto === 0 && f.x === OPASHKA_X) f.s = "obsluzhva";
    }
  } else if (f.s === "sliza") {
    f.y = kam(f.y, f.lenta, v * 0.8);
    if (f.y === f.lenta) f.s = "hodi";
  } else {
    f.prozr -= dt * 2.4;
  }
}

function obsluzhi(s: Stan, p: Potok, dt: number) {
  if (s.vid === "vhod" || s.vid === "zala") return;
  const chakashti = naOpashka(s).length;
  /* Опашката се пълни до максимума за часа, после се стопява: вълна, каквато има и пред истински щанд. */
  if (zaeti(s).length >= p.maxOpashka) s.palni = false;
  if (zaeti(s).length <= 1) s.palni = true;
  const naChovek = (interval(s.vid) * p.tragvat) / Math.max(1, p.spirat);
  s.doObsluzhvane -= dt;
  const parvi = vGlavata(s);
  if (!parvi || s.doObsluzhvane > 0) return;
  if (s.palni && chakashti < 2 && parvi.chaka < 2.5) return;
  parvi.s = "sliza";
  s.belejki += 1;
  s.svetlina = 1;
  for (const f of zaeti(s)) f.myasto = Math.max(0, f.myasto - 1);
  s.doObsluzhvane = s.palni ? naChovek * 1.7 : Math.min(1.3, naChovek * 0.45);
}

/** Една стъпка. Връща колко нови пресичания станаха в нея. */
export function stapka(s: Stan, p: Potok, dt: number): number {
  s.t += dt;
  s.svetlina = Math.max(0, s.svetlina - dt * 1.4);
  s.doSledvasht -= dt;
  if (s.doSledvasht <= 0) {
    const f = novaFigura(s, p);
    const pulno = f.spira && s.vid !== "vhod" && s.vid !== "zala" && f.myasto >= Math.max(1, p.maxOpashka);
    if (pulno) {
      /* Опашката е пълна: на прохода човекът подминава, на касата изчаква вън от кадъра. */
      if (s.vid === "kasa") s.sledvasht -= 1;
      else {
        f.spira = false;
        f.s = "hodi";
        s.figuri.push(f);
      }
    } else s.figuri.push(f);
    s.doSledvasht += interval(s.vid);
  }
  obsluzhi(s, p, dt);

  const l = liniaOtsechka(s);
  let novi = 0;
  for (const f of s.figuri) {
    mrudni(f, s, dt);
    f.svetna = Math.max(0, f.svetna - dt);
    if (!f.broen && (s.vid === "prohod" || s.vid === "vhod") && presicha(f, l)) {
      f.broen = true;
      f.svetna = 0.7;
      novi += 1;
    }
  }
  s.presichania += novi;
  s.figuri = s.figuri.filter((f) => f.prozr > 0 && f.x > -24 && f.x < SHIR + 24);
  return novi;
}

/** Мести линията, без самото местене да брои никого. Друг вид линия започва ново броене. */
export function smeniLinia(s: Stan, linia: Linia, liniaX: number) {
  const nova = s.linia !== linia;
  s.linia = linia;
  s.liniaX = Math.min(LINIA_MAX, Math.max(LINIA_MIN, liniaX));
  if (!nova) return;
  s.presichania = 0;
  for (const f of s.figuri) f.broen = false;
}

/** Пълни кадъра с хора, преди човекът да го види, и нулира броячите. */
export function zagrei(s: Stan, p: Potok, sekundi = 14) {
  const cel = s.vid === "prohod" || s.vid === "kasa" ? Math.min(3, p.maxOpashka) : 0;
  for (let i = 0; i < sekundi * 20 || (naOpashka(s).length < cel && i < 1600); i++) stapka(s, p, 0.05);
  s.presichania = 0;
  s.belejki = 0;
  return s;
}

/** Готов кадър за събитие: точно толкова хора на опашка, колкото пише в него. */
export function nepodvizhen(vid: VidKamera, opashka: number, minavat = 0, seme = 3): Stan {
  const s = novStan(vid, "prohod", LINIA_NACHALO, seme);
  const p: Potok = { tragvat: 100, spirat: 100, maxOpashka: 9 };
  for (let i = 0; i < opashka; i++) {
    const f = novaFigura(s, p);
    Object.assign(f, { x: OPASHKA_X + i * STAPKA_OP, y: OPASHKA_Y, myasto: i, s: i === 0 ? "obsluzhva" : "chaka", spira: true });
    s.figuri.push(f);
  }
  for (let i = 0; i < minavat; i++) {
    const f = novaFigura(s, p);
    Object.assign(f, { x: 34 + i * 88, y: LENTI[(i + 1) % 3], s: "hodi", spira: false });
    s.figuri.push(f);
  }
  return s;
}
