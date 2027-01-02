// Платната зад текстурите: шум, цветове, дървесни влакна и специалните
// текстури (котлон, меки сенки, ъглите, етикетите на размерите).
// Само за клиента: зарежда се през Scena3D (next/dynamic, ssr: false).

import * as THREE from "three";

export type Komplekt = {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  razmer: [number, number]; // колко метра покрива текстурата по u и по v
  cvetna: boolean; // true: картата носи цвета (дърво, плочки); false: неутрална, цветът е в материала
  norm?: THREE.CanvasTexture; // нормалната карта от релефа (прави я Teksturi)
  grub?: THREE.CanvasTexture; // картата на грапавостта
};

// ───────── дребни помощници ─────────

export function hesh(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type RGB = [number, number, number];

export function rgb(hex: string): RGB {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [200, 200, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function smesi(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function sAlfa(hex: string, a: number): string {
  const c = rgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

export function kanava(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  return [c, ctx];
}

// Шумът: фин (на пиксел) + меки петна, безшевен, един за цялата сесия.
let SHUM: HTMLCanvasElement | null = null;
export function shum(): HTMLCanvasElement {
  if (SHUM) return SHUM;
  const r = rng(7);
  const [fin, fctx] = kanava(256, 256);
  const img = fctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.floor(r() * 36) + Math.floor(r() * 36);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  fctx.putImageData(img, 0, 0);
  const [gr, gctx] = kanava(16, 16);
  const gi = gctx.createImageData(16, 16);
  for (let i = 0; i < gi.data.length; i += 4) {
    const v = 100 + Math.floor(r() * 56);
    gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v;
    gi.data[i + 3] = 255;
  }
  gctx.putImageData(gi, 0, 0);
  // 3 × 3 копия, после средното, увеличено с изглаждане: без шев по ръба.
  const [t3, tctx] = kanava(48, 48);
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) tctx.drawImage(gr, x * 16, y * 16);
  const [out, octx] = kanava(256, 256);
  octx.imageSmoothingEnabled = true;
  octx.drawImage(t3, -256, -256, 768, 768);
  octx.globalAlpha = 0.55;
  octx.drawImage(fin, 0, 0);
  SHUM = out;
  return out;
}

// Шум върху цялото платно, с плочка от px пиксела.
export function prekriiShum(ctx: CanvasRenderingContext2D, w: number, h: number, px: number, alfa: number, op: GlobalCompositeOperation) {
  const s = shum();
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.globalCompositeOperation = op;
  for (let x = 0; x < w; x += px) for (let y = 0; y < h; y += px) ctx.drawImage(s, x, y, px, px);
  ctx.restore();
}

// Рисува fn на x и на x ± w, за да се затвори шевът при повторение.
export function obikoli(x: number, sh: number, w: number, fn: (x: number) => void) {
  fn(x);
  if (x + sh > w) fn(x - w);
  if (x < 0) fn(x + w);
}

export function tekstura(c: HTMLCanvasElement, cvetna: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = cvetna ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export function komplekt(map: HTMLCanvasElement, bump: HTMLCanvasElement, razmer: [number, number], cvetna: boolean): Komplekt {
  const m = tekstura(map, cvetna);
  const b = tekstura(bump, false);
  m.repeat.set(1 / razmer[0], 1 / razmer[1]);
  b.repeat.set(1 / razmer[0], 1 / razmer[1]);
  return { map: m, bump: b, razmer, cvetna };
}

// Влакна на дърво: вълнообразни линии по дължината (вертикални при vert).
export function vlakna(
  ctx: CanvasRenderingContext2D,
  r: () => number,
  x0: number,
  y0: number,
  w: number,
  h: number,
  vert: boolean,
  tamno: string,
  svetlo: string,
  broi: number,
  s: number,
) {
  for (let i = 0; i < broi; i++) {
    const svetla = r() < 0.25;
    ctx.strokeStyle = sAlfa(svetla ? svetlo : tamno, svetla ? 0.05 + r() * 0.07 : 0.04 + r() * 0.13);
    ctx.lineWidth = (0.5 + r() * 1.8) * s;
    const dalzh = vert ? h : w;
    const shir = vert ? w : h;
    const p = r() * shir;
    const amp = (0.4 + r() * 2.2) * s;
    const k = 1 + Math.floor(r() * 3);
    const f = r() * Math.PI * 2;
    ctx.beginPath();
    const st = 24;
    for (let j = 0; j <= st; j++) {
      const t = (j / st) * dalzh;
      const o = p + Math.sin((t / dalzh) * Math.PI * 2 * k + f) * amp;
      if (vert) {
        if (j === 0) ctx.moveTo(x0 + o, y0 + t);
        else ctx.lineTo(x0 + o, y0 + t);
      } else if (j === 0) ctx.moveTo(x0 + t, y0 + o);
      else ctx.lineTo(x0 + t, y0 + o);
    }
    ctx.stroke();
  }
}

// ───────── специалните: котлон, сенки, етикети ─────────

export function kotlonTekstura(): THREE.CanvasTexture {
  const [c, m] = kanava(512, 512);
  m.fillStyle = "#151617";
  m.fillRect(0, 0, 512, 512);
  m.strokeStyle = "rgba(150,152,156,0.55)";
  m.lineWidth = 3;
  for (const [x, y, rr] of [
    [140, 150, 86],
    [372, 150, 66],
    [140, 362, 66],
    [372, 362, 86],
  ]) {
    m.beginPath();
    m.arc(x, y, rr, 0, Math.PI * 2);
    m.stroke();
  }
  m.fillStyle = "rgba(150,152,156,0.5)";
  for (let i = 0; i < 4; i++) m.fillRect(200 + i * 30, 482, 14, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Мека правоъгълна сянка (бял център върху черно) за alphaMap.
export function senkaTekstura(): THREE.CanvasTexture {
  const [c, m] = kanava(128, 128);
  m.fillStyle = "#000";
  m.fillRect(0, 0, 128, 128);
  m.fillStyle = "#fff";
  m.shadowColor = "#fff";
  m.shadowBlur = 22;
  m.fillRect(30, 30, 68, 68);
  return new THREE.CanvasTexture(c);
}

// Преливане за ъглите (AO ивица): v = 0 при стената → тъмно, v = 1 → нищо.
export function aoTekstura(): THREE.CanvasTexture {
  const [c, m] = kanava(4, 128);
  const g = m.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.25, "#8a8a8a");
  g.addColorStop(0.6, "#262626");
  g.addColorStop(1, "#000");
  m.fillStyle = g;
  m.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// Етикет-хапче: тъмен текст върху светъл заоблен фон.
export function etiketTekstura(tekst: string, malak: boolean): { tex: THREE.CanvasTexture; aspekt: number } {
  const H = 64;
  const shrift = `600 ${malak ? 32 : 36}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const [, probna] = kanava(8, 8);
  probna.font = shrift;
  const tw = Math.ceil(probna.measureText(tekst).width);
  const W = Math.min(2048, tw + 44);
  const [c, m] = kanava(W, H);
  const rad = H / 2 - 4;
  m.fillStyle = malak ? "rgba(255,253,249,0.9)" : "rgba(255,253,249,0.95)";
  m.strokeStyle = "rgba(38,40,43,0.18)";
  m.lineWidth = 2;
  m.beginPath();
  m.moveTo(4 + rad, 4);
  m.lineTo(W - 4 - rad, 4);
  m.arc(W - 4 - rad, H / 2, rad, -Math.PI / 2, Math.PI / 2);
  m.lineTo(4 + rad, H - 4);
  m.arc(4 + rad, H / 2, rad, Math.PI / 2, (Math.PI * 3) / 2);
  m.closePath();
  m.fill();
  m.stroke();
  m.font = shrift;
  m.fillStyle = malak ? "#3a3d41" : "#232528";
  m.textAlign = "center";
  m.textBaseline = "middle";
  m.fillText(tekst, W / 2, H / 2 + 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex: t, aspekt: W / H };
}
