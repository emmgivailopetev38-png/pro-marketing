/* Рисунки върху canvas: знакът, фолиото на стъклото, гледката навън, преходите за светлината,
   листата, папката, табелите. */

import * as THREE from "three";
import { korona, rng } from "../teksturi";
import { MARKA } from "./marka";

export function platno(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  return { c, ctx };
}

export function kanvaTex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Короната и буквите; s = половин ширина в пиксели. */
export function znak(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, cvyat: string | null) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 100, s / 100);
  if (cvyat) {
    // едноцветно: рисуваме короната в отделно платно и я боядисваме
    const k = platno(200, 160);
    korona(k.ctx, 100, 80, 1);
    k.ctx.globalCompositeOperation = "source-in";
    k.ctx.fillStyle = cvyat;
    k.ctx.fillRect(0, 0, 200, 160);
    ctx.drawImage(k.c, -100, MARKA.monogram ? -130 : -80);
  } else korona(ctx, 0, MARKA.monogram ? -50 : 0, 1);
  if (MARKA.monogram) {
    ctx.strokeStyle = cvyat ?? "#d9ad52";
    ctx.lineWidth = 17;
    ctx.lineJoin = "miter";
    for (const m of [-1, 1]) {
      ctx.save();
      ctx.scale(m, 1);
      ctx.beginPath();
      ctx.moveTo(24, 118);
      ctx.lineTo(24, 20);
      ctx.lineTo(66, 20);
      ctx.arc(66, 48, 28, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(24, 76);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(-24, 66);
    ctx.lineTo(24, 66);
    ctx.stroke();
  }
  ctx.restore();
}

/** Знакът като златна апликация (прозрачен фон). */
export function znakTex() {
  const { c, ctx } = platno(512, 512);
  znak(ctx, 256, 250, 190, null);
  return kanvaTex(c);
}

type Tochki = [number, number][];

/** Плавна линия през точките (в сантиметри, y нагоре). */
function kriva(ctx: CanvasRenderingContext2D, t: Tochki) {
  ctx.moveTo(t[0][0], -t[0][1]);
  for (let i = 0; i < t.length - 1; i++) {
    const [a, b, c, d] = [t[Math.max(0, i - 1)], t[i], t[i + 1], t[Math.min(t.length - 1, i + 2)]];
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, -(b[1] + (c[1] - a[1]) / 6), c[0] - (d[0] - b[0]) / 6, -(c[1] - (d[1] - b[1]) / 6), c[0], -c[1]);
  }
}

/** Контурите по фолиото: двама в разговор, човек с папка, човек с чаша. Прекъснати линии, както са изрязани. */
const HORA: Tochki[][] = [
  [
    [[-3, 152], [-8, 156], [-10, 164], [-7, 173], [1, 176], [8, 172], [9, 163], [6, 155], [4, 151], [6, 147]],
    [[-3, 152], [-5, 147], [-15, 143], [-21, 137], [-24, 122], [-26, 106], [-20, 97], [-8, 101], [5, 107]],
    [[6, 147], [16, 143], [22, 136], [25, 120], [24, 104], [21, 92], [18, 86]],
    [[-18, 126], [-16, 108]],
    [[-19, 96], [-19, 82], [-16, 60], [-15, 36], [-15, 10], [-20, 3], [-8, 2], [-6, 30], [-1, 74]],
    [[17, 88], [16, 60], [14, 34], [14, 10], [22, 3], [8, 2], [5, 34], [1, 74]],
  ],
  [
    [[-2, 146], [-9, 144], [-11, 154], [-9, 165], [0, 169], [8, 165], [9, 154], [8, 144], [3, 146]],
    [[-3, 145], [-13, 140], [-18, 132], [-20, 118], [-16, 106], [-2, 103], [10, 108]],
    [[4, 145], [13, 140], [18, 131], [19, 117], [13, 108]],
    [[8, 128], [25, 124], [22, 104], [6, 108], [8, 128]],
    [[-13, 105], [-16, 90], [-15, 74], [-12, 62], [11, 62], [15, 76], [14, 92], [12, 103]],
    [[-9, 61], [-8, 34], [-7, 8], [-12, 2], [-3, 2], [-2, 34], [0, 60]],
    [[8, 61], [8, 34], [6, 8], [11, 2], [3, 2], [2, 34]],
  ],
];

function siluet(ctx: CanvasRenderingContext2D, x: number, y: number, pxCm: number, m: number, koi: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(m * pxCm, pxCm);
  ctx.beginPath();
  for (const l of HORA[koi]) kriva(ctx, l);
  ctx.restore();
  ctx.stroke();
}

/** Горният и долният ръб на матираното (m) — над и под него стъклото е чисто, както на снимките. */
const MATIRANO = { dolu: 0.27, gore: 1.96 };

/** Фолиото: 4 стъклени панела (5 m × 2,62 m). Алфа = матираното; линиите са изрязани в него. */
export function folio(w: number) {
  const { c, ctx } = platno(w, w / 2);
  const m = w / 5;
  const my = w / 2 / 2.62;
  const y = (v: number) => (2.62 - v) * my;
  const { dolu, gore } = MATIRANO;
  // матираното разсейва светлината: горе е по-светло, към пода потъмнява
  const g = ctx.createLinearGradient(0, y(gore), 0, y(dolu));
  g.addColorStop(0, "rgba(206,212,203,0.93)");
  g.addColorStop(0.55, "rgba(188,196,185,0.9)");
  g.addColorStop(1, "rgba(158,163,150,0.86)");
  ctx.fillStyle = g;
  // всеки панел е отделно парче: до ръба на стъклото остават по 4 мм чисто
  for (let i = 0; i < 4; i++) ctx.fillRect((i * w) / 4 + m * 0.004, y(gore), w / 4 - m * 0.008, y(dolu) - y(gore));
  // през него бледо прозират вратите и стената отзад
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.filter = `blur(${Math.round(w / 45)}px)`;
  ctx.fillStyle = "rgba(92,84,72,0.30)";
  for (const x of [0.75, 3.9]) ctx.fillRect(x * m, y(1.75), 0.62 * m, 1.6 * my);
  ctx.fillStyle = "rgba(236,232,220,0.34)";
  for (const x of [1.9, 4.75]) ctx.fillRect(x * m, y(1.7), 0.5 * m, 0.9 * my);
  ctx.restore();
  ctx.globalCompositeOperation = "destination-out";
  ctx.strokeStyle = "rgba(0,0,0,0.95)";
  ctx.lineWidth = w / 620;
  ctx.lineCap = "round";
  for (const [x, o, koi] of [
    [0.36, 1, 0],
    [0.86, -1, 1],
    [4.1, 1, 1],
    [4.62, -1, 0],
  ] as const)
    siluet(ctx, x * m, y(0.12), my / 100, o, koi);
  ctx.globalCompositeOperation = "source-over";
  znak(ctx, 2.14 * m, y(1.5), 0.12 * m, "rgba(40,44,46,0.92)");
  znak(ctx, 2.86 * m, y(1.5), 0.12 * m, "rgba(244,246,242,0.96)");
  const t = kanvaTex(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Размазана градина зад прозорците. */
export function gradina(seed: number) {
  const { c, ctx } = platno(1024, 512);
  const r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#dfeaf2");
  g.addColorStop(0.5, "#eef3ee");
  g.addColorStop(0.72, "#a9b894");
  g.addColorStop(1, "#8b9a72");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.filter = "blur(5px)";
  for (let i = 0; i < 420; i++) {
    const y = 120 + r() * 300;
    const k = 0.6 + r() * 0.6;
    ctx.fillStyle = `rgba(${95 * k},${128 * k},${70 * k},${0.2 + r() * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(r() * 1024, y, 8 + r() * 34, 6 + r() * 24, r() * 3, 0, 6.3);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(92,76,58,0.55)";
  for (let i = 0; i < 9; i++) {
    const x = r() * 1024;
    ctx.lineWidth = 5 + r() * 9;
    ctx.beginPath();
    ctx.moveTo(x, 480);
    ctx.quadraticCurveTo(x + (r() - 0.5) * 40, 300, x + (r() - 0.5) * 60, 150);
    ctx.stroke();
  }
  ctx.filter = "none";
  return kanvaTex(c);
}

/** Меко петно/ивица светлина; „lenta“ гасне надолу, „konus“ е следата на луничка по стена. */
export function siyanie(vid: "lenta" | "konus" | "krag") {
  const { c, ctx } = platno(vid === "lenta" ? 8 : 128, 256);
  if (vid === "krag") c.height = 128;
  const w = c.width;
  const h = c.height;
  const d = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) / w) * 2 - 1;
      const v = (y + 0.5) / h;
      let a: number;
      if (vid === "lenta") a = (1 - v) ** 2.6;
      else if (vid === "krag") a = Math.max(0, 1 - Math.hypot(u, v * 2 - 1)) ** 2;
      else {
        const sh = 0.16 + Math.sqrt(v) * 0.62;
        a = Math.max(0, 1 - (u / sh) ** 2) ** 1.6 * Math.min(1, v * 9) * (1 - v) ** 1.5;
      }
      const i = (y * w + x) * 4;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * a;
      d.data[i + 3] = 255;
    }
  ctx.putImageData(d, 0, 0);
  return kanvaTex(c, false);
}

/** Знакът за изход: зелен, свети. */
export function izhod() {
  const { c, ctx } = platno(512, 200);
  ctx.fillStyle = "#0b7a43";
  ctx.fillRect(0, 0, 512, 200);
  ctx.fillStyle = "#f4fff8";
  ctx.font = '700 104px "Helvetica Neue", Arial, sans-serif';
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", 214, 106);
  // човечето и вратата
  ctx.fillRect(28, 26, 74, 148);
  ctx.fillStyle = "#0b7a43";
  ctx.fillRect(38, 36, 54, 138);
  ctx.strokeStyle = ctx.fillStyle = "#f4fff8";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(122, 46, 13, 0, 6.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(116, 74);
  ctx.lineTo(104, 114);
  ctx.lineTo(126, 138);
  ctx.lineTo(120, 170);
  ctx.moveTo(104, 114);
  ctx.lineTo(80, 142);
  ctx.moveTo(114, 80);
  ctx.lineTo(144, 98);
  ctx.moveTo(112, 80);
  ctx.lineTo(86, 92);
  ctx.stroke();
  return kanvaTex(c);
}

/** Папката на участника: тъмна корица със златния знак; „list“ — бял лист с редове. */
export function papka(vid: "papka" | "list") {
  const { c, ctx } = platno(212, 300);
  if (vid === "papka") {
    ctx.fillStyle = "#34373b";
    ctx.fillRect(0, 0, 212, 300);
    znak(ctx, 106, 140, 34, null);
  } else {
    ctx.fillStyle = "#f6f4ee";
    ctx.fillRect(0, 0, 212, 300);
    znak(ctx, 106, 34, 14, "#8b6a33");
    ctx.fillStyle = "rgba(70,74,84,0.35)";
    for (let y = 76; y < 280; y += 17) ctx.fillRect(22, y, 168, 1.4);
  }
  return kanvaTex(c);
}

/** Точката по пода: „ела тук“. */
export function tochka() {
  const { c, ctx } = platno(128, 128);
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, 6.3);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.arc(64, 64, 26, 0, 6.3);
  ctx.fill();
  return kanvaTex(c);
}

/** Пейзаж в рамка за фоайето: маслени петна, хълмове и небе. */
export function kartina(seed: number) {
  const { c, ctx } = platno(384, 256);
  const r = rng(seed);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 384;
    const y = r() * 256;
    const hor = 118 + Math.sin(x * 0.018) * 22 + Math.sin(x * 0.05) * 7;
    const n = y < hor ? [196 + r() * 40, 186 + r() * 36, 160 + r() * 40] : y < hor + 34 ? [92 + r() * 34, 104 + r() * 30, 84 + r() * 26] : [140 + r() * 60, 122 + r() * 44, 62 + r() * 30];
    ctx.fillStyle = `rgba(${n[0]},${n[1]},${n[2]},0.75)`;
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + r() * 14, 2 + r() * 4, (r() - 0.5) * 0.7, 0, 6.3);
    ctx.fill();
  }
  return kanvaTex(c);
}
