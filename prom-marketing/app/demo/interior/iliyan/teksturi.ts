// Процедурните текстури на 3D сцената: само <canvas>, без външни файлове.
// Всяка текстура покрива известен размер в метри (razmer), а геометрията има
// UV в метри, така че дъските, плочките и фугите са в реалния си размер.
// Само за клиента: зарежда се през Scena3D (next/dynamic, ssr: false).

import type { Vid } from "./danni";
import { kartiOtVisochina } from "./karti3d";
import { kozha, oblicovka } from "./teksturi2";
import {
  hesh,
  rng,
  smesi,
  sAlfa,
  kanava,
  prekriiShum,
  obikoli,
  komplekt,
  vlakna,
  type Komplekt,
} from "./platna";

// останалите модули взимат всичко за текстурите оттук
export { aoTekstura, etiketTekstura, hesh, kotlonTekstura, rng, senkaTekstura, type Komplekt } from "./platna";

// ───────── паркет / ламинат ─────────

function parket(v: Extract<Vid, { tip: "parket" }>, q: number): Komplekt {
  const r = rng(hesh(JSON.stringify(v)));
  const redove = 6;
  const L = v.daskaD;
  const razmer: [number, number] = [2 * L, redove * v.daskaSh];
  const W = q;
  const H = q / 2;
  const pu = W / razmer[0];
  const ph = H / redove;
  const s = q / 2048;
  const [mc, m] = kanava(W, H);
  const [bc, b] = kanava(W, H);
  b.fillStyle = "#8c8c8c";
  b.fillRect(0, 0, W, H);
  for (let red = 0; red < redove; red++) {
    const y0 = red * ph;
    const off = ((red * 0.41 + r() * 0.35) % 1) * L * pu;
    for (let k = -1; k <= 2; k++) {
      const x = off + k * L * pu;
      if (x >= W || x + L * pu <= 0) continue;
      const t = r();
      const baza = t < 0.3 ? smesi(v.svetlo, v.osnova, r()) : t < 0.75 ? smesi(v.osnova, v.tamno, r() * 0.35) : smesi(v.osnova, v.tamno, 0.35 + r() * 0.5);
      const seed = r();
      const sivo = 128 + Math.round((r() - 0.5) * 22);
      obikoli(x, L * pu, W, (xx) => {
        const rr = rng(Math.floor(seed * 1e9));
        m.save();
        m.beginPath();
        m.rect(xx, y0, L * pu, ph);
        m.clip();
        m.fillStyle = baza;
        m.fillRect(xx, y0, L * pu, ph);
        // лек тон по дължината на дъската
        const g = m.createLinearGradient(xx, 0, xx + L * pu, 0);
        g.addColorStop(0, sAlfa(v.tamno, rr() * 0.12));
        g.addColorStop(0.5, sAlfa(v.svetlo, rr() * 0.08));
        g.addColorStop(1, sAlfa(v.tamno, rr() * 0.12));
        m.fillStyle = g;
        m.fillRect(xx, y0, L * pu, ph);
        vlakna(m, rr, xx, y0, L * pu, ph, false, v.tamno, v.svetlo, 34, s);
        if (rr() < 0.22) {
          const cx = xx + rr() * L * pu;
          const cy = y0 + (0.25 + rr() * 0.5) * ph;
          const rg = m.createRadialGradient(cx, cy, 0, cx, cy, 9 * s);
          rg.addColorStop(0, sAlfa(v.tamno, 0.45));
          rg.addColorStop(1, sAlfa(v.tamno, 0));
          m.fillStyle = rg;
          m.beginPath();
          m.ellipse(cx, cy, 14 * s, 6 * s, 0, 0, Math.PI * 2);
          m.fill();
        }
        // фугите: тъмна линия + светъл ръб (фаска)
        m.fillStyle = sAlfa(v.tamno, 0.55);
        m.fillRect(xx, y0, L * pu, 1.6 * s);
        m.fillRect(xx, y0, 1.6 * s, ph);
        m.fillStyle = "rgba(255,255,255,0.10)";
        m.fillRect(xx, y0 + 1.6 * s, L * pu, 1.2 * s);
        m.restore();
        b.fillStyle = `rgb(${sivo},${sivo},${sivo})`;
        b.fillRect(xx, y0, L * pu, ph);
        b.fillStyle = "#1a1a1a";
        b.fillRect(xx, y0, L * pu, 2 * s);
        b.fillRect(xx, y0, 2 * s, ph);
      });
    }
  }
  prekriiShum(m, W, H, 256 * s, 0.1, "overlay");
  prekriiShum(b, W, H, 256 * s, 0.25, "overlay");
  return komplekt(mc, bc, razmer, true);
}

// ───────── плочки (фаянс, гранитогрес) ─────────

function zhilka(ctx: CanvasRenderingContext2D, r: () => number, x: number, y: number, dalzh: number, ugal: number, shir: number, cvyat: string, alfa: number, s: number) {
  ctx.save();
  ctx.strokeStyle = sAlfa(cvyat, alfa);
  ctx.shadowColor = sAlfa(cvyat, alfa * 0.8);
  ctx.shadowBlur = 6 * s;
  ctx.lineWidth = shir;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  let a = ugal;
  const st = 26;
  for (let i = 0; i < st; i++) {
    a += (r() - 0.5) * 0.7;
    x += Math.cos(a) * (dalzh / st);
    y += Math.sin(a) * (dalzh / st);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function plochka(v: Extract<Vid, { tip: "plochka" }>, q: number): Komplekt {
  const r = rng(hesh(JSON.stringify(v)));
  const nx = Math.max(2, Math.round(2.4 / v.sh));
  const ny = Math.max(2, Math.round(2.4 / v.v));
  const razmer: [number, number] = [nx * v.sh, ny * v.v];
  const W = q;
  const H = q;
  const tw = W / nx;
  const th = H / ny;
  const s = q / 2048;
  const pxm = W / razmer[0];
  const fuga = Math.max(1.5, 0.003 * pxm);
  const [mc, m] = kanava(W, H);
  const [bc, b] = kanava(W / 2, H / 2);
  m.fillStyle = v.fuga;
  m.fillRect(0, 0, W, H);
  b.fillStyle = "#202020";
  b.fillRect(0, 0, W / 2, H / 2);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x = i * tw + fuga / 2;
      const y = j * th + fuga / 2;
      const w = tw - fuga;
      const h = th - fuga;
      m.save();
      m.beginPath();
      m.rect(x, y, w, h);
      m.clip();
      m.fillStyle = smesi(v.cvyat, v.cvyat2, r());
      m.fillRect(x, y, w, h);
      for (let k = 0; k < 4; k++) {
        const cx = x + r() * w;
        const cy = y + r() * h;
        const rad = (0.3 + r() * 0.6) * Math.max(w, h);
        const g = m.createRadialGradient(cx, cy, 0, cx, cy, rad);
        const svetlo = r() < 0.5;
        g.addColorStop(0, svetlo ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        m.fillStyle = g;
        m.fillRect(x, y, w, h);
      }
      if (v.zhilki) {
        const n = 2 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          zhilka(m, r, x + r() * w, y + r() * h, Math.max(w, h) * (0.6 + r()), r() * Math.PI * 2, (0.8 + r() * 1.8) * s, v.zhilki, 0.22 + r() * 0.3, s);
        }
      }
      // фаска по ръба на плочката
      m.fillStyle = "rgba(255,255,255,0.08)";
      m.fillRect(x, y, w, 1.2 * s);
      m.fillRect(x, y, 1.2 * s, h);
      m.fillStyle = "rgba(0,0,0,0.06)";
      m.fillRect(x, y + h - 1.2 * s, w, 1.2 * s);
      m.fillRect(x + w - 1.2 * s, y, 1.2 * s, h);
      m.restore();
      b.fillStyle = "#c4c4c4";
      b.fillRect(x / 2 + 0.5, y / 2 + 0.5, w / 2 - 1, h / 2 - 1);
      b.fillStyle = "#e2e2e2";
      b.fillRect(x / 2 + 1.5, y / 2 + 1.5, w / 2 - 3, h / 2 - 3);
    }
  }
  prekriiShum(m, W, H, 256 * s, 0.07, "overlay");
  return komplekt(mc, bc, razmer, true);
}

// ───────── декор (дърво на мебели), ламперия ─────────

function dekor(v: { osnova: string; tamno: string }, q: number, kluch: string): Komplekt {
  const r = rng(hesh(kluch));
  const razmer: [number, number] = [0.8, 1.6];
  const W = q / 2;
  const H = q;
  const s = q / 2048;
  const [mc, m] = kanava(W, H);
  const [bc, b] = kanava(W / 2, H / 2);
  m.fillStyle = v.osnova;
  m.fillRect(0, 0, W, H);
  // ивици с различен тон, като слепени ламели
  let x = 0;
  while (x < W) {
    const sh = (40 + r() * 140) * s;
    const t = r();
    m.fillStyle = sAlfa(t < 0.5 ? v.tamno : "#ffffff", t < 0.5 ? r() * 0.22 : r() * 0.07);
    m.fillRect(x, 0, sh, H);
    x += sh;
  }
  vlakna(m, r, 0, 0, W, H, true, v.tamno, v.osnova, 260, s);
  prekriiShum(m, W, H, 256 * s, 0.08, "overlay");
  b.fillStyle = "#909090";
  b.fillRect(0, 0, W / 2, H / 2);
  vlakna(b, r, 0, 0, W / 2, H / 2, true, "#000000", "#ffffff", 90, s / 2);
  return komplekt(mc, bc, razmer, true);
}

function lamperia(v: Extract<Vid, { tip: "lamperia" }>, q: number, visochina: number): Komplekt {
  const r = rng(hesh(JSON.stringify(v)));
  const n = 4;
  const razmer: [number, number] = [n * v.sh, visochina];
  const W = q / 2;
  const H = q;
  const bw = W / n;
  const s = q / 2048;
  const [mc, m] = kanava(W, H);
  const [bc, b] = kanava(W / 2, H / 2);
  b.fillStyle = "#b8b8b8";
  b.fillRect(0, 0, W / 2, H / 2);
  for (let i = 0; i < n; i++) {
    const x = i * bw;
    m.save();
    m.beginPath();
    m.rect(x, 0, bw, H);
    m.clip();
    m.fillStyle = smesi(v.osnova, v.tamno, r() * 0.4);
    m.fillRect(x, 0, bw, H);
    vlakna(m, r, x, 0, bw, H, true, v.tamno, v.osnova, 70, s);
    // каналът между дъските: сянка отляво, светъл ръб отдясно
    const g = m.createLinearGradient(x, 0, x + 7 * s, 0);
    g.addColorStop(0, "rgba(20,14,8,0.7)");
    g.addColorStop(1, "rgba(20,14,8,0)");
    m.fillStyle = g;
    m.fillRect(x, 0, 7 * s, H);
    m.fillStyle = "rgba(255,255,255,0.12)";
    m.fillRect(x + bw - 2 * s, 0, 2 * s, H);
    m.restore();
    b.fillStyle = "#141414";
    b.fillRect(x / 2, 0, 3 * s, H / 2);
  }
  prekriiShum(m, W, H, 256 * s, 0.08, "overlay");
  return komplekt(mc, bc, razmer, true);
}

// ───────── камък / мрамор (плотове) ─────────

function kamak(v: { osnova: string; zhilki: string }, q: number, kluch: string): Komplekt {
  const r = rng(hesh(kluch));
  const razmer: [number, number] = [1.6, 1.6];
  const W = q;
  const H = q;
  const s = q / 2048;
  const [mc, m] = kanava(W, H);
  m.fillStyle = v.osnova;
  m.fillRect(0, 0, W, H);
  const pomesti = (fn: (dx: number, dy: number) => void) => {
    for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) fn(dx, dy);
  };
  for (let i = 0; i < 26; i++) {
    const cx = r() * W;
    const cy = r() * H;
    const rad = (120 + r() * 380) * s;
    const svetlo = r() < 0.5;
    pomesti((dx, dy) => {
      const g = m.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rad);
      g.addColorStop(0, svetlo ? "rgba(255,255,255,0.06)" : sAlfa(v.zhilki, 0.07));
      g.addColorStop(1, "rgba(0,0,0,0)");
      m.fillStyle = g;
      m.fillRect(cx + dx - rad, cy + dy - rad, rad * 2, rad * 2);
    });
  }
  const vene = (broi: number, shir: number, alfa: number, dalzh: number) => {
    for (let i = 0; i < broi; i++) {
      const x = r() * W;
      const y = r() * H;
      const a = 0.5 + (r() - 0.5) * 0.9;
      const seed = Math.floor(r() * 1e9);
      const w = (shir * (0.6 + r())) * s;
      pomesti((dx, dy) => zhilka(m, rng(seed), x + dx, y + dy, dalzh * W, a, w, v.zhilki, alfa, s));
    }
  };
  vene(5, 2.6, 0.42, 0.9);
  vene(14, 1.1, 0.26, 0.45);
  prekriiShum(m, W, H, 256 * s, 0.05, "overlay");
  const [bc, b] = kanava(4, 4);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, 4, 4);
  return komplekt(mc, bc, razmer, true);
}

// ───────── неутрални: боя, текстил, равно ─────────

function boya(q: number): Komplekt {
  const W = Math.min(512, q / 2);
  const [mc, m] = kanava(W, W);
  m.fillStyle = "#f7f7f7";
  m.fillRect(0, 0, W, W);
  prekriiShum(m, W, W, W, 0.06, "multiply");
  prekriiShum(m, W, W, W / 4, 0.05, "multiply");
  const [bc, b] = kanava(W, W);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, W, W);
  prekriiShum(b, W, W, W / 4, 0.9, "source-over");
  return komplekt(mc, bc, [0.6, 0.6], false);
}

function tkan(q: number, edra: boolean): Komplekt {
  const W = Math.min(512, q / 2);
  const r = rng(edra ? 31 : 17);
  const [mc, m] = kanava(W, W);
  const [bc, b] = kanava(W, W);
  m.fillStyle = "#f2f2f2";
  m.fillRect(0, 0, W, W);
  b.fillStyle = "#7a7a7a";
  b.fillRect(0, 0, W, W);
  const korak = edra ? 6 : 4;
  for (let y = 0; y < W; y += korak) {
    const a = 0.05 + r() * 0.09;
    m.fillStyle = `rgba(0,0,0,${a})`;
    m.fillRect(0, y, W, korak / 2);
    b.fillStyle = `rgba(0,0,0,${a * 2.6})`;
    b.fillRect(0, y, W, korak / 2);
  }
  for (let x = 0; x < W; x += korak) {
    const a = 0.03 + r() * 0.07;
    m.fillStyle = `rgba(255,255,255,${a})`;
    m.fillRect(x, 0, korak / 2, W);
    b.fillStyle = `rgba(255,255,255,${a * 2.6})`;
    b.fillRect(x, 0, korak / 2, W);
  }
  prekriiShum(m, W, W, W / 2, 0.1, "multiply");
  prekriiShum(b, W, W, W / 2, 0.3, "overlay");
  return komplekt(mc, bc, edra ? [0.45, 0.45] : [0.22, 0.22], false);
}

function ravno(): Komplekt {
  const [mc, m] = kanava(4, 4);
  m.fillStyle = "#ffffff";
  m.fillRect(0, 0, 4, 4);
  const [bc, b] = kanava(4, 4);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, 4, 4);
  return komplekt(mc, bc, [1, 1], false);
}

// ───────── входът: Vid → ключ + как се прави ─────────

export type Rolya = "obshto" | "tkan" | "kilim" | "kozha" | "oblicovka";

// Релефът по вид текстура: [сила на нормалата, под кое сиво е фуга, грапавост на високото].
const RELEF: Record<string, [number, number, number]> = {
  p: [3.2, 60, 0.82],
  t: [4.5, 90, 0.72],
  d: [2.4, 0, 0.9],
  l: [5, 60, 0.9],
  k: [0.6, 0, 0.9],
  b: [1.4, 0, 1],
  r: [1, 0, 1],
  tkan: [3.2, 0, 1],
  kilim: [4.5, 0, 1],
  kozha: [2.6, 96, 0.78],
  obl: [6, 40, 1],
};

export function zayavka(vid: Vid, rolya: Rolya, visochinaStena: number): { kluch: string; napravi: (q: number) => Komplekt } {
  if (rolya === "kozha") return { kluch: "kozha", napravi: (q) => kozha(q) };
  if (rolya === "oblicovka") {
    const o = vid.tip === "kamak" ? vid.osnova : "#e3d6c0";
    return { kluch: "obl" + o, napravi: (q) => oblicovka(o, "#b9a888", q) };
  }
  if (rolya === "tkan" || rolya === "kilim") {
    return { kluch: rolya, napravi: (q) => tkan(q, rolya === "kilim") };
  }
  switch (vid.tip) {
    case "parket":
      return { kluch: "p" + JSON.stringify(vid), napravi: (q) => parket(vid, q) };
    case "plochka":
      return { kluch: "t" + JSON.stringify(vid), napravi: (q) => plochka(vid, q) };
    case "dekor": {
      const k = "d" + vid.osnova + vid.tamno;
      return { kluch: k, napravi: (q) => dekor(vid, q, k) };
    }
    case "lamperia":
      return { kluch: "l" + JSON.stringify(vid) + visochinaStena, napravi: (q) => lamperia(vid, q, visochinaStena) };
    case "kamak": {
      const k = "k" + vid.osnova + vid.zhilki;
      return { kluch: k, napravi: (q) => kamak(vid, q, k) };
    }
    case "boya":
    case "plosko":
      return { kluch: "boya", napravi: (q) => boya(q) };
    default:
      return { kluch: "ravno", napravi: () => ravno() };
  }
}

// Кешът с броене на ползвателите: смяната на вариант освобождава старото.
export class Teksturi {
  private kesh = new Map<string, { k: Komplekt; n: number }>();
  constructor(
    private q: number,
    private anizo: number,
  ) {}

  vzemi(kluch: string, napravi: (q: number) => Komplekt): Komplekt {
    const e = this.kesh.get(kluch);
    if (e) {
      e.n++;
      return e.k;
    }
    const k = napravi(this.q);
    k.map.anisotropy = this.anizo;
    const rl = RELEF[kluch] ?? RELEF[kluch.slice(0, 3)] ?? RELEF[kluch[0]] ?? RELEF.r;
    const kr = kartiOtVisochina(k.bump.image as HTMLCanvasElement, Math.min(1024, this.q), rl[0], rl[1], rl[2]);
    for (const t of [kr.norm, kr.grub]) {
      t.repeat.copy(k.map.repeat);
      t.anisotropy = this.anizo;
    }
    k.norm = kr.norm;
    k.grub = kr.grub;
    this.kesh.set(kluch, { k, n: 1 });
    return k;
  }

  pusni(kluch: string) {
    const e = this.kesh.get(kluch);
    if (!e) return;
    e.n--;
    if (e.n <= 0) {
      for (const t of [e.k.map, e.k.bump, e.k.norm, e.k.grub]) t?.dispose();
      this.kesh.delete(kluch);
    }
  }

  osvobodi() {
    for (const e of this.kesh.values()) for (const t of [e.k.map, e.k.bump, e.k.norm, e.k.grub]) t?.dispose();
    this.kesh.clear();
  }
}
