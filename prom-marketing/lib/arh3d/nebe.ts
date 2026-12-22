// Платната на средата: небето с далечните дървета зад прозорците, тревата и
// пътеката на макета, шарката на дюшемето. Само <canvas>, без външни файлове.

import * as THREE from "three";
import type { Pravo } from "./tipove";

function sluchayno(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function platno(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const m = c.getContext("2d");
  if (!m) throw new Error("няма 2D контекст");
  return [c, m];
}

function gotova(c: HTMLCanvasElement, anizo = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anizo;
  return t;
}

// Панорама (equirect) за изгледа през прозореца: небе, леки облаци, два реда
// размити дървета и поляна. Меко, за да остане погледът в стаята.
export function nebeTekstura(gore: string, dolu: string, etazh: boolean): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const [c, m] = platno(W, H);
  const hor = H * 0.5;
  const g = m.createLinearGradient(0, 0, 0, hor);
  g.addColorStop(0, gore);
  g.addColorStop(0.55, gore);
  g.addColorStop(1, dolu);
  m.fillStyle = g;
  m.fillRect(0, 0, W, hor + 2);
  const r = sluchayno(11);
  m.filter = "blur(14px)";
  for (let i = 0; i < 46; i++) {
    const x = r() * W;
    const y = hor * (0.35 + r() * 0.5);
    m.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.2})`;
    for (const dx of [-W, 0, W]) {
      m.beginPath();
      m.ellipse(x + dx, y, 60 + r() * 130, 9 + r() * 16, 0, 0, 7);
      m.fill();
    }
  }
  // ред дървета: корони от много малки петна в няколко тона, по-светли отгоре
  const glavno = m;
  const red = (y: number, vis: number, cvyat: [number, number, number], blur: number, broi: number) => {
    // размиването е веднъж за целия ред: по петно би забавило телефона с секунди
    const [c2, m] = platno(W, H);
    m.fillStyle = `hsl(${cvyat[0]} ${cvyat[1]}% ${cvyat[2]}%)`;
    m.fillRect(-20, y - vis * 0.25, W + 40, vis * 0.5 + 30);
    for (let i = 0; i < broi; i++) {
      const x = r() * W;
      const h = vis * (0.45 + r() * 0.75);
      for (let k = 0; k < 16; k++) {
        const t = r();
        const yy = y - h * (0.15 + t * 0.85);
        const sh = h * 0.55 * Math.sqrt(1 - t * t * 0.8);
        const q = h * (0.1 + r() * 0.13);
        m.fillStyle = `hsl(${cvyat[0] + (r() - 0.5) * 16} ${cvyat[1] + (r() - 0.5) * 8}% ${cvyat[2] + (t - 0.45) * 13 + (r() - 0.5) * 7}%)`;
        const xx = x + (r() - 0.5) * 2 * sh;
        for (const dx of [-W, 0, W]) {
          m.beginPath();
          m.arc(xx + dx, yy, q, 0, 7);
          m.fill();
        }
      }
    }
    glavno.filter = `blur(${blur}px)`;
    glavno.drawImage(c2, 0, 0);
    glavno.filter = "none";
    c2.width = c2.height = 1;
  };
  const nadolu = etazh ? 34 : 0; // от етажа хоризонтът и дърветата падат по-ниско
  const p = m.createLinearGradient(0, hor, 0, H);
  p.addColorStop(0, "#b9c2a6");
  p.addColorStop(0.25, "#a6b18e");
  p.addColorStop(1, "#8d9878");
  m.filter = "none";
  m.fillStyle = p;
  m.fillRect(0, hor, W, H - hor);
  red(hor + nadolu, 34, [150, 9, 72], 2.4, 110);
  red(hor + 8 + nadolu, 52, [105, 15, 56], 1.8, 80);
  if (!etazh) red(hor + 20, 84, [94, 20, 43], 1.3, 30);
  m.filter = "none";
  m.fillStyle = p;
  m.globalAlpha = 0.9;
  m.fillRect(0, hor + 40 + nadolu, W, H - hor);
  m.globalAlpha = 1;
  const t = gotova(c);
  return t;
}

// Теренът на макета: приглушена тревна мат с хоризонтали (изолинии) и настилка.
export function terenTekstura(zona: Pravo, pateka: Pravo[]): THREE.CanvasTexture {
  const W = 1024;
  const kx = W / (zona.x1 - zona.x0);
  const H = Math.round(kx * (zona.y1 - zona.y0));
  const [c, m] = platno(W, H);
  m.fillStyle = "#a3a88f";
  m.fillRect(0, 0, W, H);
  const r = sluchayno(5);
  for (let i = 0; i < 240; i++) {
    const x = r() * W;
    const y = r() * H;
    const q = 30 + r() * 150;
    const g = m.createRadialGradient(x, y, 0, x, y, q);
    g.addColorStop(0, r() < 0.5 ? "rgba(140,152,115,0.16)" : "rgba(196,199,168,0.16)");
    g.addColorStop(1, "rgba(170,176,147,0)");
    m.fillStyle = g;
    m.fillRect(x - q, y - q, q * 2, q * 2);
  }
  for (let i = 0; i < 26000; i++) {
    m.fillStyle = r() < 0.5 ? "rgba(92,104,72,0.16)" : "rgba(225,227,199,0.15)";
    m.fillRect(r() * W, r() * H, 1.4, 1.4 + r() * 2);
  }
  // хоризонталите: меки криви от сбор на вълни
  m.strokeStyle = "rgba(250,248,238,0.42)";
  m.lineWidth = 1.5;
  for (let k = 0; k < 15; k++) {
    m.beginPath();
    for (let i = 0; i <= 80; i++) {
      const x = (i / 80) * W;
      const y = (k / 14) * H * 1.3 - H * 0.15 + Math.sin(i * 0.07 + k * 0.42) * 46 + Math.sin(i * 0.021 + k * 0.2) * 70;
      if (i) m.lineTo(x, y);
      else m.moveTo(x, y);
    }
    m.stroke();
  }
  // настилката: плочи с тревна фуга
  for (const p of pateka) {
    const x = (p.x0 - zona.x0) * kx;
    const y = (p.y0 - zona.y0) * kx;
    const w = (p.x1 - p.x0) * kx;
    const h = (p.y1 - p.y0) * kx;
    m.fillStyle = "rgba(70,78,55,0.35)";
    m.fillRect(x + 2, y + 3, w, h);
    m.fillStyle = "#cbc6ba";
    m.fillRect(x, y, w, h);
    m.fillStyle = "rgba(255,255,255,0.25)";
    m.fillRect(x, y, w, 1.5);
  }
  return gotova(c, 8);
}

// Дъските на верандата: 14 см с 6 мм фуга, шарка по дължината (оста x).
export function dyushemeTekstura(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const [c, m] = platno(W, H);
  const r = sluchayno(23);
  const n = 7; // 7 дъски = 1,02 м
  const h = H / n;
  const tonove = ["#a98a68", "#b19270", "#a08160", "#ad8e6c", "#9c7d5d", "#b49674", "#a68765"];
  for (let i = 0; i < n; i++) {
    const kraj = r() * W;
    m.fillStyle = tonove[i];
    m.fillRect(0, i * h, W, h);
    for (let k = 0; k < 38; k++) {
      m.strokeStyle = `rgba(74,52,34,${0.05 + r() * 0.13})`;
      m.lineWidth = 0.6 + r() * 1.4;
      m.beginPath();
      const y = i * h + r() * h;
      const f = r() * 7;
      for (let x = 0; x <= W; x += 32) {
        const yy = y + Math.sin((x / W) * Math.PI * 4 + f) * 2;
        if (x) m.lineTo(x, yy);
        else m.moveTo(x, yy);
      }
      m.stroke();
    }
    m.fillStyle = "rgba(38,28,20,0.85)";
    m.fillRect(0, i * h, W, 3.2);
    m.fillRect(kraj, i * h, 2.4, h);
    m.fillStyle = "rgba(255,240,215,0.18)";
    m.fillRect(0, i * h + 3.2, W, 1.4);
  }
  const t = gotova(c, 8);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 2.04, 1 / 1.02);
  return t;
}

// Тих абстрактен принт с цветовете на стила: две полета, дъга и линия.
export function kartinaTekstura(cveta: string[], seed: number): THREE.CanvasTexture {
  const W = 384;
  const H = 512;
  const [c, m] = platno(W, H);
  const r = sluchayno(seed);
  m.fillStyle = "#f5f1ea";
  m.fillRect(0, 0, W, H);
  const q = 46;
  m.save();
  m.beginPath();
  m.rect(q, q, W - 2 * q, H - 2 * q);
  m.clip();
  m.fillStyle = "#ece5d9";
  m.fillRect(0, 0, W, H);
  const [a, b, d] = cveta;
  m.fillStyle = a;
  m.beginPath();
  m.ellipse(W * (0.35 + r() * 0.3), H * (0.62 + r() * 0.1), W * 0.42, H * 0.3, (r() - 0.5) * 0.7, 0, 7);
  m.fill();
  m.fillStyle = b;
  m.beginPath();
  m.arc(W * (0.45 + r() * 0.2), H * (0.34 + r() * 0.06), W * 0.17, 0, 7);
  m.fill();
  m.globalAlpha = 0.85;
  m.fillStyle = d;
  m.beginPath();
  m.ellipse(W * (0.6 + r() * 0.15), H * 0.86, W * 0.5, H * 0.17, -0.2, 0, 7);
  m.fill();
  m.globalAlpha = 1;
  m.strokeStyle = "rgba(40,36,32,0.75)";
  m.lineWidth = 2.4;
  m.beginPath();
  m.moveTo(W * 0.2, H * 0.8);
  m.bezierCurveTo(W * 0.4, H * 0.3, W * 0.55, H * 0.9, W * 0.82, H * (0.25 + r() * 0.2));
  m.stroke();
  for (let i = 0; i < 9000; i++) {
    m.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(60,40,20,0.05)";
    m.fillRect(r() * W, r() * H, 1.6, 1.6);
  }
  m.restore();
  return gotova(c, 4);
}
