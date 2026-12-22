/* Текстурите с надписи и знаци: табелата, слайдът, трибуната, листът на флипчарта, меките
   сенки. Материалите (дърво, камък, мокет, дамаска) са в darvo.ts. */

import * as THREE from "three";

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function platno(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  return { c, ctx };
}

function tekstura(c: HTMLCanvasElement, povtor = true, cvyat = true) {
  const t = new THREE.CanvasTexture(c);
  if (cvyat) t.colorSpace = THREE.SRGBColorSpace;
  if (povtor) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const hex = (r: number, g: number, b: number) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
const razbij = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function shum(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, alfa: number) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alfa * r()})` : `rgba(0,0,0,${alfa * r()})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

function zlato(ctx: CanvasRenderingContext2D, y0: number, y1: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#f6e3a1");
  g.addColorStop(0.45, "#d4a84a");
  g.addColorStop(0.55, "#b88a2e");
  g.addColorStop(1, "#e8c877");
  return g;
}

/** Златна корона — логото на хотела без надписа. */
export function korona(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = zlato(ctx, -50, 40);
  ctx.beginPath();
  ctx.moveTo(-60, 30);
  ctx.lineTo(-68, -28);
  ctx.lineTo(-34, 0);
  ctx.lineTo(0, -48);
  ctx.lineTo(34, 0);
  ctx.lineTo(68, -28);
  ctx.lineTo(60, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-62, 36, 124, 12);
  for (const [x, y] of [
    [-68, -28],
    [0, -48],
    [68, -28],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y - 7, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Табелата над вратата: „ЗАЛА“ + името, злато на тъмен орех. */
export function tabela(ime: string) {
  const { c, ctx } = platno(1024, 300);
  const g = ctx.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, "#3a2a1f");
  g.addColorStop(1, "#2a1d15");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 300);
  ctx.strokeStyle = zlato(ctx, 0, 300);
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 996, 272);
  korona(ctx, 150, 150, 1.25);
  ctx.fillStyle = zlato(ctx, 60, 250);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = '500 52px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText("З А Л А", 270, 112);
  ctx.font = '600 132px Georgia, "Times New Roman", serif';
  ctx.fillText(ime, 262, 236);
  return tekstura(c, false);
}

/** Примерният слайд на проектора. */
export function slaid(ime: string) {
  const { c, ctx } = platno(1024, 732);
  const g = ctx.createLinearGradient(0, 0, 1024, 732);
  g.addColorStop(0, "#1f3a33");
  g.addColorStop(1, "#14241f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 732);
  korona(ctx, 512, 200, 1.0);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f7efe0";
  ctx.font = '600 120px Georgia, "Times New Roman", serif';
  ctx.fillText("Добре дошли", 512, 400);
  ctx.fillStyle = zlato(ctx, 430, 470);
  ctx.fillRect(412, 440, 200, 4);
  ctx.fillStyle = "#e6d7b8";
  ctx.font = '400 44px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(`Зала ${ime} · Парк Хотел Пловдив`, 512, 530);
  return tekstura(c, false);
}

/** Предната страна на трибуната: дърво и златна корона. */
export function tribunaLice(osnova: string) {
  const { c, ctx } = platno(256, 448);
  const r = rng(11);
  const [R, G, B] = razbij(osnova);
  ctx.fillStyle = osnova;
  ctx.fillRect(0, 0, 256, 448);
  for (let j = 0; j < 40; j++) {
    const x = r() * 256;
    ctx.strokeStyle = `rgba(${r() > 0.5 ? "50,25,10" : "255,220,180"},${0.06 + r() * 0.08})`;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (r() - 0.5) * 8, 448);
    ctx.stroke();
  }
  ctx.fillStyle = hex(R * 0.8, G * 0.8, B * 0.8);
  ctx.fillRect(0, 0, 256, 10);
  korona(ctx, 128, 130, 1.1);
  return tekstura(c, false);
}

/** Мек кръг за фалшивите сенки под мебелите. */
export function senka() {
  const { c, ctx } = platno(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.55, "rgba(0,0,0,0.6)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return tekstura(c, false, false);
}

/** Вертикален преход за тъмнината в ъгъла под/до стената. */
export function aoLenta() {
  const { c, ctx } = platno(4, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,1)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  return tekstura(c, false, false);
}

/** Малък надпис (напр. „Екран“), без разтягане: връща и съотношението. */
export function nadpis(tekst: string, cvyat = "#5b4a3a") {
  const { c, ctx } = platno(512, 112);
  ctx.font = '600 56px "Helvetica Neue", Arial, sans-serif';
  const w = Math.ceil(ctx.measureText(tekst).width) + 48;
  c.width = w;
  ctx.font = '600 56px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = "rgba(255,250,242,0.88)";
  ctx.beginPath();
  ctx.roundRect(0, 0, w, 112, 56);
  ctx.fill();
  ctx.fillStyle = cvyat;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tekst, w / 2, 58);
  return { t: tekstura(c, false), aspekt: w / 112 };
}

/** Листът на флипчарта с няколко реда маркер. */
export function flipList() {
  const { c, ctx } = platno(256, 360);
  ctx.fillStyle = "#fbfbf8";
  ctx.fillRect(0, 0, 256, 360);
  ctx.strokeStyle = "#2f5aa8";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.font = '700 40px "Marker Felt", "Comic Sans MS", sans-serif';
  ctx.fillStyle = "#2f5aa8";
  ctx.fillText("План", 30, 70);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(40, 120 + i * 52, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(60, 120 + i * 52);
    ctx.lineTo(60 + 90 + ((i * 47) % 80), 120 + i * 52);
    ctx.stroke();
  }
  return tekstura(c, false);
}
