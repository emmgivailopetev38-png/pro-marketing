// Допълнителните процедурни текстури за „до последния детайл“: кожа със зърно
// и гънки, каменна облицовка на блокчета (камината), трева, фонът зад
// прозорците (небе + дървета, размити като през перде) и картините в рамки.

import * as THREE from "three";
import { hesh, kanava, komplekt, prekriiShum, rng, sAlfa, smesi, type Komplekt } from "./platna";

// Кожа: клетъчно зърно (разстояние до най-близките точки на решетка) + меки
// гънки. Картата е неутрална, цветът идва от материала.
export function kozha(q: number): Komplekt {
  const W = Math.min(512, q / 2);
  const N = 72; // клетки по страната
  const r = rng(91);
  const px = new Float32Array(N * N);
  const py = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    px[i] = r();
    py[i] = r();
  }
  const [mc, m] = kanava(W, W);
  const [bc, b] = kanava(W, W);
  const mi = m.createImageData(W, W);
  const bi = b.createImageData(W, W);
  const cs = W / N;
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const gx = x / cs;
      const gy = y / cs;
      const cx = Math.floor(gx);
      const cy = Math.floor(gy);
      let f1 = 9;
      let f2 = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const k = ((cy + j + N) % N) * N + ((cx + i + N) % N);
          const dx = cx + i + px[k] - gx;
          const dy = cy + j + py[k] - gy;
          const d = dx * dx + dy * dy;
          if (d < f1) {
            f2 = f1;
            f1 = d;
          } else if (d < f2) f2 = d;
        }
      const rab = Math.min(1, (Math.sqrt(f2) - Math.sqrt(f1)) * 2.4); // 0 в браздата
      const gan = 0.5 + 0.5 * Math.sin((x / W) * Math.PI * 6 + Math.sin((y / W) * Math.PI * 4) * 1.6) * Math.sin((y / W) * Math.PI * 2);
      const i4 = (y * W + x) * 4;
      const vis = 70 + rab * 150 + gan * 30;
      bi.data[i4] = bi.data[i4 + 1] = bi.data[i4 + 2] = vis;
      bi.data[i4 + 3] = 255;
      const c = 196 + rab * 44 + gan * 12;
      mi.data[i4] = mi.data[i4 + 1] = mi.data[i4 + 2] = c;
      mi.data[i4 + 3] = 255;
    }
  }
  m.putImageData(mi, 0, 0);
  b.putImageData(bi, 0, 0);
  prekriiShum(m, W, W, W / 2, 0.22, "multiply");
  return komplekt(mc, bc, [0.2, 0.2], false);
}

// Каменна облицовка: редове блокчета с различна дължина и тон, дълбоки фуги.
export function oblicovka(osnova: string, tamno: string, q: number): Komplekt {
  const r = rng(hesh("obl" + osnova));
  const W = Math.min(1024, q);
  const razmer: [number, number] = [1.2, 1.2];
  const redove = 8;
  const rh = W / redove;
  const [mc, m] = kanava(W, W);
  const [bc, b] = kanava(W, W);
  m.fillStyle = smesi(tamno, "#3a3128", 0.5);
  m.fillRect(0, 0, W, W);
  b.fillStyle = "#101010";
  b.fillRect(0, 0, W, W);
  const f = Math.max(2, W * 0.004);
  for (let red = 0; red < redove; red++) {
    let x = -r() * W * 0.2;
    while (x < W) {
      const w = W * (0.16 + r() * 0.24);
      const ton = r();
      const sivo = 120 + Math.round(r() * 110);
      for (const xx of [x, x - W, x + W]) {
        if (xx >= W || xx + w <= 0) continue;
        m.fillStyle = smesi(osnova, tamno, ton * 0.7);
        m.fillRect(xx + f, red * rh + f, w - 2 * f, rh - 2 * f);
        const g = m.createLinearGradient(0, red * rh, 0, (red + 1) * rh);
        g.addColorStop(0, "rgba(255,255,255,0.16)");
        g.addColorStop(1, "rgba(40,26,12,0.2)");
        m.fillStyle = g;
        m.fillRect(xx + f, red * rh + f, w - 2 * f, rh - 2 * f);
        b.fillStyle = `rgb(${sivo},${sivo},${sivo})`;
        b.fillRect(xx + f, red * rh + f, w - 2 * f, rh - 2 * f);
      }
      x += w;
    }
  }
  prekriiShum(m, W, W, W / 4, 0.3, "overlay");
  prekriiShum(b, W, W, W / 8, 0.75, "overlay");
  prekriiShum(b, W, W, W / 2, 0.5, "overlay");
  return komplekt(mc, bc, razmer, true);
}

export function treva(): THREE.CanvasTexture {
  const W = 256;
  const r = rng(5);
  const [c, m] = kanava(W, W);
  m.fillStyle = "#6f8a52";
  m.fillRect(0, 0, W, W);
  for (let i = 0; i < 5000; i++) {
    m.fillStyle = sAlfa(r() < 0.5 ? "#89a565" : "#56703f", 0.25 + r() * 0.3);
    m.fillRect(r() * W, r() * W, 1 + r() * 2, 2 + r() * 4);
  }
  prekriiShum(m, W, W, W, 0.3, "overlay");
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.7, 0.7);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Панорамата зад прозорците: небе, далечни хълмове и жив плет с дървета.
export function fon(): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const r = rng(12);
  const [c, m] = kanava(W, H);
  const g = m.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#6f9fd4");
  g.addColorStop(0.3, "#a6c6e4");
  g.addColorStop(0.52, "#dbe7ee");
  g.addColorStop(0.62, "#efeee4");
  m.fillStyle = g;
  m.fillRect(0, 0, W, H);
  const sloi = (y0: number, amp: number, cv: string, alfa: number, br: number, rad: number) => {
    m.fillStyle = sAlfa(cv, alfa);
    for (let i = 0; i < br; i++) {
      const x = (i / br) * W + r() * 30;
      const y = y0 - r() * amp;
      const rr = rad * (0.6 + r() * 0.8);
      for (const xx of [x, x - W, x + W]) {
        m.beginPath();
        m.ellipse(xx, y, rr, rr * (0.8 + r() * 0.5), 0, 0, Math.PI * 2);
        m.fill();
      }
    }
    m.fillRect(0, y0, W, H - y0);
  };
  // въздушна перспектива: далечното е по-бледо, по-синкаво и по-размито
  m.filter = "blur(14px)";
  sloi(H * 0.6, 30, "#bccbc6", 0.9, 40, 70);
  m.filter = "blur(9px)";
  sloi(H * 0.66, 50, "#9bb09b", 0.95, 70, 46);
  m.filter = "blur(7px)";
  sloi(H * 0.74, 40, "#829c80", 0.95, 110, 30);
  m.filter = "blur(5px)";
  sloi(H * 0.82, 22, "#7f9b6e", 1, 160, 18);
  m.filter = "none";
  m.fillStyle = "#809c68";
  m.fillRect(0, H * 0.86, W, H);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Картина: пейзаж с маслени петна (небе, дървета, поляна или река).
export function kartina(seed: number): THREE.CanvasTexture {
  const W = 384;
  const H = 256;
  const r = rng(seed * 977 + 3);
  const [c, m] = kanava(W, H);
  const topla = seed % 2 === 0;
  const g = m.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, topla ? "#c9b48a" : "#8fb1cf");
  g.addColorStop(0.55, topla ? "#e9d9b4" : "#dfe6dc");
  g.addColorStop(0.56, topla ? "#8a7a4d" : "#6f8f4d");
  g.addColorStop(1, topla ? "#5c5334" : "#4d6e38");
  m.fillStyle = g;
  m.fillRect(0, 0, W, H);
  m.filter = "blur(1.2px)";
  for (let i = 0; i < 7; i++) {
    m.fillStyle = sAlfa("#ffffff", 0.25 + r() * 0.3);
    m.beginPath();
    m.ellipse(r() * W, H * (0.12 + r() * 0.25), 30 + r() * 50, 8 + r() * 12, 0, 0, Math.PI * 2);
    m.fill();
  }
  if (topla) {
    m.fillStyle = "rgba(214,205,170,0.9)";
    m.beginPath();
    m.moveTo(W * 0.55, H * 0.56);
    m.bezierCurveTo(W * 0.4, H * 0.7, W * 0.75, H * 0.8, W * 0.5, H);
    m.lineTo(W * 0.85, H);
    m.bezierCurveTo(W * 0.95, H * 0.8, W * 0.6, H * 0.7, W * 0.62, H * 0.56);
    m.fill();
  }
  for (let i = 0; i < 46; i++) {
    const x = r() < 0.5 ? r() * W * 0.42 : W * (0.62 + r() * 0.38);
    const y = H * (0.3 + r() * 0.32);
    m.fillStyle = sAlfa(topla ? (r() < 0.5 ? "#6b5a2c" : "#8a6f35") : r() < 0.5 ? "#2f5a2a" : "#4d7a3a", 0.55 + r() * 0.4);
    m.beginPath();
    m.ellipse(x, y, 10 + r() * 22, 12 + r() * 26, 0, 0, Math.PI * 2);
    m.fill();
  }
  m.filter = "none";
  prekriiShum(m, W, H, 128, 0.25, "overlay");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Меко сияние (за LED лентите): бяло в средата на едната страна, гасне навън.
export function siyanieTekstura(): THREE.CanvasTexture {
  const [c, m] = kanava(8, 128);
  const g = m.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.15, "#9a9a9a");
  g.addColorStop(0.45, "#2e2e2e");
  g.addColorStop(1, "#000000");
  m.fillStyle = g;
  m.fillRect(0, 0, 8, 128);
  return new THREE.CanvasTexture(c);
}

// Точката „ела тук“ на пода: пръстен с меко запълване.
export function tochkaTekstura(): THREE.CanvasTexture {
  const [c, m] = kanava(128, 128);
  m.clearRect(0, 0, 128, 128);
  m.fillStyle = "rgba(255,255,255,0.28)";
  m.beginPath();
  m.arc(64, 64, 50, 0, Math.PI * 2);
  m.fill();
  m.strokeStyle = "rgba(255,255,255,0.95)";
  m.lineWidth = 7;
  m.beginPath();
  m.arc(64, 64, 52, 0, Math.PI * 2);
  m.stroke();
  m.fillStyle = "rgba(255,255,255,0.9)";
  m.beginPath();
  m.arc(64, 64, 9, 0, Math.PI * 2);
  m.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
