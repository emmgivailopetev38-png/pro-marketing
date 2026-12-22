/* Дървото, каменните плочи, паркетът „рибена кост“, мокетът и дамаските.
   Рисуват се пиксел по пиксел със зърно, жилки и пори, за да издържат отблизо. */

import * as THREE from "three";
import { rng } from "./teksturi";

const razbij = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function platno(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("няма 2D контекст");
  return { c, ctx };
}

export function kato(c: HTMLCanvasElement, cvyat = true) {
  const t = new THREE.CanvasTexture(c);
  if (cvyat) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Периодичен гладък шум в една посока. */
function red(r: () => number, n: number, vazli: number) {
  const v = Array.from({ length: vazli }, r);
  const o = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / n) * vazli;
    const a = Math.floor(x);
    const f = x - a;
    const s = f * f * (3 - 2 * f);
    o[i] = v[a % vazli] * (1 - s) + v[(a + 1) % vazli] * s;
  }
  return o;
}

/** Рисува парче дърво (жилките вървят по височината) върху готов контекст. */
export function dabParche(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, osnova: number[], r: () => number, sila = 1) {
  const img = ctx.createImageData(w, h);
  const D = img.data;
  const edro = red(r, 1024, 9);
  const sredno = red(r, 1024, 46);
  const fino = red(r, 1024, 330);
  const kriva = red(r, 1024, 5);
  const kriva2 = red(r, 1024, 13);
  const po = red(r, 1024, 260);
  const [R, G, B] = osnova;
  for (let y = 0; y < h; y++) {
    const q = Math.floor((y / h) * 1024) & 1023;
    const izm = (kriva[q] - 0.5) * 62 + (kriva2[q] - 0.5) * 12;
    for (let x = 0; x < w; x++) {
      const u = (x / w) * 1024;
      const a = edro[Math.floor(u + izm + 2048) & 1023];
      const b = sredno[Math.floor(u + izm * 0.55 + 2048) & 1023];
      const c = fino[Math.floor(u + izm * 0.2 + 2048) & 1023];
      const g = po[(Math.floor(u * 3.1) + q * 7) & 1023];
      let k = 1 + sila * ((a - 0.5) * 0.2 + (b - 0.5) * 0.16 + (c - 0.5) * 0.13 + (g - 0.5) * 0.05);
      const pora = c > 0.83 && po[(q * 5 + x * 3) & 1023] > 0.52 ? 1 - 0.2 * sila : 1;
      k *= pora;
      const i = (y * w + x) * 4;
      D[i] = R * k;
      D[i + 1] = G * (k * 1.06 - 0.06);
      D[i + 2] = B * (k * 1.14 - 0.14);
      D[i + 3] = 255;
    }
  }
  ctx.putImageData(img, x0, y0);
}

/** Дъбов фурнир: 0,9 × 1,8 m. */
export function dab(osnova: string, seed: number, sila = 1) {
  const { c, ctx } = platno(512, 1024);
  dabParche(ctx, 0, 0, 512, 1024, razbij(osnova), rng(seed), sila);
  return kato(c);
}

/** Паркет „рибена кост“, дъски 11 × 55 cm; едно повторение е 1,1 × 1,1 m. */
export function ribenaKost(osnova: string, seed: number) {
  const n = 5;
  const k = 100;
  const S = 2 * n * k;
  const { c, ctx } = platno(S, S);
  const r = rng(seed);
  const [R, G, B] = razbij(osnova);
  // няколко готови дъски, после се редят завъртени
  const daski = Array.from({ length: 9 }, () => {
    const d = platno(k, n * k);
    const s = 0.84 + r() * 0.3;
    const t = (r() - 0.5) * 0.06;
    dabParche(d.ctx, 0, 0, k, n * k, [R * s * (1 + t), G * s, B * s * (1 - t)], r, 1.15);
    d.ctx.fillStyle = "rgba(255,240,215,0.16)";
    d.ctx.fillRect(1, 0, 2, n * k);
    d.ctx.fillStyle = "rgba(20,10,4,0.75)";
    d.ctx.fillRect(0, 0, 1.4, n * k);
    d.ctx.fillRect(k - 1.4, 0, 1.4, n * k);
    d.ctx.fillRect(0, 0, k, 1.4);
    d.ctx.fillRect(0, n * k - 1.4, k, 1.4);
    return d.c;
  });
  const daska = () => daski[Math.floor(r() * daski.length)];
  for (let y = 0; y < 2 * n; y++) {
    const h = daska();
    for (const dx of [-2 * n, 0]) {
      ctx.save();
      ctx.translate((y + dx + n) * k, y * k);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(h, 0, 0);
      ctx.restore();
    }
    // вертикалната дъска в колона y: редове [y − 2n + 1, y − n]
    const v = daska();
    for (const dy of [0, 2 * n]) ctx.drawImage(v, y * k, (y - 2 * n + 1 + dy) * k);
  }
  return kato(c);
}

/** Каменни плочи 60 × 60 cm с фуга 3 mm; едно повторение е 2,4 × 2,4 m. Втората е за грапавостта. */
export function plochi(osnova: string, seed: number, petna = 1) {
  const S = 1024;
  const n = 4;
  const p = S / n;
  const { c, ctx } = platno(S, S);
  const g = platno(S, S);
  const r = rng(seed);
  const [R, G, B] = razbij(osnova);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const k = 0.93 + r() * 0.14;
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * p, j * p, p, p);
      ctx.clip();
      ctx.fillStyle = `rgb(${R * k},${G * k},${B * k})`;
      ctx.fillRect(i * p, j * p, p, p);
      for (let q = 0; q < 70; q++) {
        const x = i * p + r() * p;
        const y = j * p + r() * p;
        const rr = 8 + r() * 60;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, rr);
        const sv = r() > 0.5;
        const al = (0.03 + r() * 0.07) * petna;
        gr.addColorStop(0, sv ? `rgba(255,225,185,${al})` : `rgba(30,14,6,${al * 1.4})`);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      }
      for (let v = 0; v < 5; v++) {
        ctx.strokeStyle = `rgba(${r() > 0.4 ? "255,235,205" : "40,20,10"},${(0.05 + r() * 0.1) * petna})`;
        ctx.lineWidth = 0.6 + r() * 1.2;
        ctx.beginPath();
        let x = i * p + r() * p;
        let y = j * p + r() * p;
        ctx.moveTo(x, y);
        for (let s = 0; s < 7; s++) {
          x += (r() - 0.3) * 40;
          y += (r() - 0.4) * 40;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      g.ctx.fillStyle = `rgb(255,${200 + r() * 45},255)`;
      g.ctx.fillRect(i * p, j * p, p, p);
    }
  for (let q = 0; q < 9000; q++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(255,240,220,0.07)" : "rgba(20,10,0,0.09)";
    ctx.fillRect(r() * S, r() * S, 1 + r() * 1.6, 1 + r() * 1.6);
  }
  for (let i = 0; i < n; i++) {
    for (const [cx, sv] of [[ctx, "rgba(38,28,22,0.72)"], [g.ctx, "rgb(255,255,255)"]] as const) {
      cx.fillStyle = sv;
      cx.fillRect(i * p - 0.9, 0, 1.8, S);
      cx.fillRect(0, i * p - 0.9, S, 1.8);
    }
  }
  ctx.fillStyle = "rgba(38,28,22,0.72)";
  ctx.fillRect(S - 0.9, 0, 0.9, S);
  ctx.fillRect(0, S - 0.9, S, 0.9);
  return { map: kato(c), rough: kato(g.c, false) };
}

/** Мокет на плочи 50 × 50 cm с ромбоидна шарка; едно повторение е 1 × 1 m. */
export function moket(osnova: string, shnur: string, seed: number) {
  const S = 512;
  const { c, ctx } = platno(S, S);
  const r = rng(seed);
  ctx.fillStyle = osnova;
  ctx.fillRect(0, 0, S, S);
  const st = S / 4;
  ctx.strokeStyle = shnur;
  ctx.lineWidth = 3;
  for (let i = -4; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * st, 0);
    ctx.lineTo(i * st + S / 2, S);
    ctx.moveTo(i * st, 0);
    ctx.lineTo(i * st - S / 2, S);
    ctx.stroke();
  }
  // бримките
  for (let y = 0; y < S; y += 3)
    for (let x = 0; x < S; x += 3) {
      const a = r();
      ctx.fillStyle = a > 0.5 ? `rgba(255,250,240,${(a - 0.5) * 0.2})` : `rgba(0,0,0,${(0.5 - a) * 0.42})`;
      ctx.fillRect(x, y, 2.4, 2.4);
    }
  return kato(c);
}

/** Плътна дамаска: 12 × 12 cm. Сива, цветът идва от материала. */
export function tkan(seed: number) {
  const S = 128;
  const { c, ctx } = platno(S, S);
  const r = rng(seed);
  ctx.fillStyle = "#e2e2e2";
  ctx.fillRect(0, 0, S, S);
  const p = 4;
  for (let y = 0; y < S; y += p)
    for (let x = 0; x < S; x += p) {
      const hor = ((x + y) / p) % 2 === 0;
      const v = Math.round((hor ? 236 : 196) + (r() - 0.5) * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, hor ? p : p - 1, hor ? p - 1 : p);
    }
  return kato(c);
}

/** Мека сива мраморна мазилка за стени и таван, почти невидима. */
export function mazilka(osnova: string, seed: number) {
  const S = 256;
  const { c, ctx } = platno(S, S);
  const r = rng(seed);
  ctx.fillStyle = osnova;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(90,70,50,0.035)";
    ctx.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
  }
  return kato(c);
}
