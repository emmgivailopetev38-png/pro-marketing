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

/** Човешки силует с една линия — като рисунките по матовото фолио. */
function siluet(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, m: number, zhena: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((m * h) / 100, h / 100);
  ctx.beginPath();
  ctx.ellipse(0, -93, 4.6, 6, 0, 0, 6.3);
  ctx.moveTo(-3, -87);
  ctx.bezierCurveTo(-5, -83, -12, -83, -13, -77);
  ctx.bezierCurveTo(-15, -68, -14, -60, -8, -56);
  ctx.lineTo(4, -60);
  ctx.moveTo(-8, -72);
  ctx.lineTo(-8, -48);
  if (zhena) {
    ctx.bezierCurveTo(-12, -42, -12, -34, -9, -27);
    ctx.lineTo(9, -27);
    ctx.bezierCurveTo(12, -34, 11, -44, 8, -50);
    ctx.moveTo(-6, -27);
    ctx.lineTo(-5, 0);
    ctx.moveTo(5, -27);
    ctx.lineTo(4, 0);
  } else {
    ctx.lineTo(-9, 0);
    ctx.lineTo(-2, 0);
    ctx.lineTo(0, -42);
    ctx.lineTo(4, 0);
    ctx.lineTo(10, 0);
    ctx.lineTo(8, -48);
  }
  ctx.lineTo(8, -72);
  ctx.moveTo(3, -87);
  ctx.bezierCurveTo(5, -83, 12, -83, 13, -77);
  ctx.bezierCurveTo(16, -66, 14, -58, 6, -62);
  ctx.lineTo(-3, -66);
  ctx.restore();
  ctx.stroke();
}

/** Фолиото: 4 стъклени панела (5 m × 2,6 m). Алфа = матираното; линиите са прозрачни. */
export function folio(w: number) {
  const { c, ctx } = platno(w, w / 2);
  const m = w / 5;
  const y = (v: number) => (2.6 - v) * m * (w / 2 / (2.6 * m));
  ctx.fillStyle = "rgba(203,212,205,0.84)";
  ctx.fillRect(0, y(2.02), w, y(0) - y(2.02));
  // стъклото над фолиото носи съвсем лек зелен тон
  ctx.fillStyle = "rgba(190,205,198,0.10)";
  ctx.fillRect(0, 0, w, y(2.02));
  ctx.globalCompositeOperation = "destination-out";
  ctx.strokeStyle = "rgba(0,0,0,0.95)";
  ctx.lineWidth = w / 480;
  for (const [x, h, o, zh] of [
    [0.35, 1.62, 1, true],
    [0.92, 1.74, -1, false],
    [4.05, 1.7, 1, false],
    [4.6, 1.6, -1, true],
  ] as const)
    siluet(ctx, x * m, y(0.12), h * (w / 2 / 2.6), o * 1, zh);
  ctx.globalCompositeOperation = "source-over";
  znak(ctx, 2.14 * m, y(1.52), 0.13 * m, "rgba(40,44,46,0.9)");
  znak(ctx, 2.86 * m, y(1.52), 0.13 * m, "rgba(248,250,248,0.95)");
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
