/* Картините, които се виждат зад стъкло и по стените: коридорът, гледката навън,
   пейзажът във фоайето, снопът на проектора, сянката на макета. */

import * as THREE from "three";
import { kato } from "./darvo";
import { rng } from "./teksturi";

function platno(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  return { c, ctx };
}

function edna(c: HTMLCanvasElement) {
  const t = kato(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Стената на коридора зад стъклото: топли петна, врати, цокъл. */
export function koridor() {
  const { c, ctx } = platno(1024, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#a8967e");
  g.addColorStop(0.5, "#8a7a66");
  g.addColorStop(1, "#5d5145");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 7; i++) {
    const x = 74 + i * 146;
    const r = ctx.createRadialGradient(x, 52, 4, x, 90, 120);
    r.addColorStop(0, "rgba(255,226,178,0.75)");
    r.addColorStop(1, "rgba(255,226,178,0)");
    ctx.fillStyle = r;
    ctx.fillRect(x - 130, 0, 260, 256);
  }
  for (const x of [180, 640]) {
    ctx.fillStyle = "#3a2a20";
    ctx.fillRect(x, 74, 84, 182);
    ctx.fillStyle = "#5b4231";
    ctx.fillRect(x + 7, 82, 34, 174);
    ctx.fillRect(x + 44, 82, 34, 174);
  }
  for (const x of [404, 860]) {
    ctx.fillStyle = "#2a2420";
    ctx.fillRect(x, 92, 92, 64);
    const k = ctx.createLinearGradient(x, 96, x + 84, 152);
    k.addColorStop(0, "#c7b48e");
    k.addColorStop(1, "#6d7a6a");
    ctx.fillStyle = k;
    ctx.fillRect(x + 5, 97, 82, 54);
  }
  ctx.fillStyle = "#3b2f27";
  ctx.fillRect(0, 246, 1024, 10);
  const t = edna(c);
  t.wrapS = THREE.MirroredRepeatWrapping;
  t.repeat.x = 1.55;
  return t;
}

/** Навън: небе, размити дървета, осветена зеленина. */
export function gledka(seed: number) {
  const { c, ctx } = platno(1024, 512);
  const r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#cfe2f3");
  g.addColorStop(0.45, "#eef5f8");
  g.addColorStop(0.62, "#dfe9d8");
  g.addColorStop(1, "#a9ba8f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const korona = (x: number, y: number, rr: number, cv: string) => {
    const k = ctx.createRadialGradient(x - rr * 0.2, y - rr * 0.3, 0, x, y, rr);
    k.addColorStop(0, cv);
    k.addColorStop(0.6, cv);
    k.addColorStop(1, "rgba(120,150,95,0)");
    ctx.fillStyle = k;
    ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  };
  for (let i = 0; i < 90; i++) korona(r() * 1024, 285 + r() * 60, 34 + r() * 52, `rgba(${150 + r() * 35},${178 + r() * 28},${138 + r() * 24},0.5)`);
  for (let i = 0; i < 130; i++) korona(r() * 1024, 360 + r() * 130, 24 + r() * 46, `rgba(${88 + r() * 60},${126 + r() * 56},${62 + r() * 40},0.55)`);
  for (let i = 0; i < 60; i++) korona(r() * 1024, 330 + r() * 120, 8 + r() * 16, `rgba(236,240,196,0.4)`);
  return edna(c);
}

/** Абстрактна картина в топли тонове за фоайето. */
export function kartina() {
  const { c, ctx } = platno(512, 324);
  const r = rng(77);
  ctx.fillStyle = "#e9dcc4";
  ctx.fillRect(0, 0, 512, 324);
  const cv = ["#b0713a", "#d8a85c", "#6f4a30", "#3d5a4c", "#efe6d4", "#8a9a86"];
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = cv[i % cv.length];
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    const y = 60 + i * 30;
    ctx.moveTo(0, y + r() * 30);
    ctx.bezierCurveTo(140, y - 50 + r() * 70, 330, y + 50 - r() * 90, 512, y + r() * 40);
    ctx.lineTo(512, 324);
    ctx.lineTo(0, 324);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#e7b85f";
  ctx.beginPath();
  ctx.arc(368, 78, 34, 0, Math.PI * 2);
  ctx.fill();
  return edna(c);
}

/** Мека сянка под макета. */
export function senkaMaket() {
  const { c, ctx } = platno(256, 256);
  ctx.shadowColor = "rgba(40,28,16,0.9)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetX = 1000;
  ctx.fillRect(42 - 1000, 42, 172, 172);
  const t = edna(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
