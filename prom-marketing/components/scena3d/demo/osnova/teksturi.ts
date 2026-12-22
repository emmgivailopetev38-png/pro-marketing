/* Процедурните текстури на диорамите: без файлове, без заявки.
   Всяка е светла (носи само шарката); цветът идва от детайла. */
import * as THREE from "three";

export type VidTekstura =
  | "darvo" | "parket" | "plochki" | "metro" | "beton" | "asfalt" | "tukla"
  | "plat" | "treva" | "mramor" | "velpape" | "saten";

/** Повтаряемо псевдослучайно число: сцената е еднаква при всяко отваряне. */
export function sluchai(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    s ^= s >>> 13;
    return (s >>> 0) / 4294967296;
  };
}

type Risuvay = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;

const siv = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;

const zarna: (n: number, tamno: number, svetlo: number, max?: number) => Risuvay =
  (n, tamno, svetlo, max = 2) => (c, w, h, r) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = r() > 0.5 ? siv(20, tamno * r()) : siv(255, svetlo * r());
      const d = 0.5 + r() * max;
      c.fillRect(r() * w, r() * h, d, d);
    }
  };

function petna(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, a: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, d = w * (0.08 + r() * 0.2);
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, d);
      const v = r() > 0.5 ? 0 : 255;
      g.addColorStop(0, siv(v, a));
      g.addColorStop(1, siv(v, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
  }
}

/** Дървесна шарка по посока на u в правоъгълник. */
function shirka(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, gasto: number) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  const ton = 226 + r() * 26;
  c.fillStyle = siv(ton);
  c.fillRect(x, y, w, h);
  const faza = r() * 9;
  for (let i = 0; i < gasto; i++) {
    const yy = y + (i / gasto) * h + (r() - 0.5) * 2;
    c.strokeStyle = siv(70, 0.05 + r() * 0.16);
    c.lineWidth = 0.4 + r() * 1.3;
    c.beginPath();
    for (let k = 0; k <= 16; k++) {
      const xx = x + (k / 16) * w;
      const vv = yy + Math.sin((k / 16) * Math.PI * 2 + faza) * h * 0.035 + Math.sin(i * 0.7 + faza) * 1.2;
      if (k) c.lineTo(xx, vv);
      else c.moveTo(xx, vv);
    }
    c.stroke();
  }
  c.restore();
}

const RISUNKI: Record<VidTekstura, { px: [number, number]; m: [number, number]; r: Risuvay }> = {
  darvo: { px: [512, 256], m: [1.4, 0.7], r: (c, w, h, r) => shirka(c, 0, 0, w, h, r, 54) },
  parket: {
    px: [1024, 512], m: [2.4, 1.12],
    r: (c, w, h, r) => {
      const red = h / 8;
      for (let i = 0; i < 8; i++) {
        const izmest = ((i * 0.37) % 1) * w;
        for (const x0 of [izmest - w, izmest - w / 2, izmest, izmest + w / 2]) {
          shirka(c, x0, i * red, w / 2, red, r, 9);
          c.fillStyle = siv(40, 0.55);
          c.fillRect(x0, i * red, 1.6, red);
        }
        c.fillStyle = siv(40, 0.5);
        c.fillRect(0, i * red, w, 1.6);
      }
    },
  },
  plochki: {
    px: [512, 512], m: [1.2, 1.2],
    r: (c, w, h, r) => {
      for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
        c.fillStyle = siv(236 + r() * 16);
        c.fillRect((i * w) / 2, (k * h) / 2, w / 2, h / 2);
      }
      petna(c, w, h, r, 10, 0.03);
      zarna(1600, 0.07, 0.1)(c, w, h, r);
      c.fillStyle = siv(120, 0.75);
      for (const t of [0, 0.5]) { c.fillRect(t * w, 0, 3, h); c.fillRect(0, t * h, w, 3); }
    },
  },
  metro: {
    px: [512, 512], m: [0.8, 0.8],
    r: (c, w, h, r) => {
      const rh = h / 8, tw = w / 4;
      for (let i = 0; i < 8; i++) for (let k = -1; k < 5; k++) {
        const x = k * tw + (i % 2 ? tw / 2 : 0);
        c.fillStyle = siv(238 + r() * 14);
        c.fillRect(x, i * rh, tw, rh);
        c.strokeStyle = siv(140, 0.8);
        c.lineWidth = 3;
        c.strokeRect(x, i * rh, tw, rh);
      }
    },
  },
  beton: {
    px: [512, 512], m: [2.6, 2.6],
    r: (c, w, h, r) => { c.fillStyle = siv(238); c.fillRect(0, 0, w, h); petna(c, w, h, r, 26, 0.045); zarna(5200, 0.12, 0.12)(c, w, h, r); },
  },
  asfalt: {
    px: [512, 512], m: [1.8, 1.8],
    r: (c, w, h, r) => { c.fillStyle = siv(214); c.fillRect(0, 0, w, h); petna(c, w, h, r, 14, 0.05); zarna(15000, 0.35, 0.5, 2.4)(c, w, h, r); },
  },
  tukla: {
    px: [512, 512], m: [1.04, 1.04],
    r: (c, w, h, r) => {
      c.fillStyle = siv(250); c.fillRect(0, 0, w, h);
      const rh = h / 14, tw = w / 4;
      for (let i = 0; i < 14; i++) for (let k = -1; k < 5; k++) {
        c.fillStyle = siv(170 + r() * 60);
        c.fillRect(k * tw + (i % 2 ? tw / 2 : 0) + 3, i * rh + 3, tw - 6, rh - 6);
      }
      zarna(5000, 0.16, 0.12)(c, w, h, r);
    },
  },
  plat: {
    px: [256, 256], m: [0.22, 0.22],
    r: (c, w, h, r) => {
      c.fillStyle = siv(228); c.fillRect(0, 0, w, h);
      for (let i = 0; i < 32; i++) for (let k = 0; k < 32; k++) {
        c.fillStyle = siv((i + k) % 2 ? 250 : 198, 0.4 + r() * 0.3);
        c.fillRect(i * 8 + 1, k * 8 + 1, 6, 6);
      }
    },
  },
  treva: {
    px: [512, 512], m: [1.6, 1.6],
    r: (c, w, h, r) => {
      c.fillStyle = siv(214); c.fillRect(0, 0, w, h); petna(c, w, h, r, 26, 0.09);
      for (let i = 0; i < 9000; i++) {
        c.strokeStyle = r() > 0.45 ? siv(60, 0.22) : siv(255, 0.35);
        const x = r() * w, y = r() * h;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 5, y - 3 - r() * 6); c.stroke();
      }
    },
  },
  mramor: {
    px: [512, 512], m: [1.6, 1.6],
    r: (c, w, h, r) => {
      c.fillStyle = siv(250); c.fillRect(0, 0, w, h); petna(c, w, h, r, 14, 0.04);
      for (let i = 0; i < 11; i++) {
        let x = r() * w, y = r() * h;
        c.strokeStyle = siv(110, 0.08 + r() * 0.24); c.lineWidth = 0.6 + r() * 2.2; c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 12; k++) { x += 14 + r() * 34; y += (r() - 0.38) * 44; c.lineTo(x, y); }
        c.stroke();
      }
    },
  },
  velpape: {
    px: [256, 256], m: [0.5, 0.5],
    r: (c, w, h) => { c.fillStyle = siv(246); c.fillRect(0, 0, w, h); c.fillStyle = siv(214, 0.8); for (let i = 0; i < 4; i++) c.fillRect(i * 64, 0, 26, h); },
  },
  saten: {
    px: [256, 256], m: [0.6, 0.6],
    r: (c, w, h, r) => { c.fillStyle = siv(236); c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = siv(r() > 0.5 ? 255 : 150, 0.08); c.fillRect(0, r() * h, w, 1); } },
  },
};

export function napraviTekstura(vid: VidTekstura, aniz: number): THREE.CanvasTexture {
  const o = RISUNKI[vid];
  const k = document.createElement("canvas");
  [k.width, k.height] = o.px;
  const c = k.getContext("2d")!;
  o.r(c, o.px[0], o.px[1], sluchai(vid.length * 7919 + vid.charCodeAt(0)));
  const t = new THREE.CanvasTexture(k);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / o.m[0], 1 / o.m[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniz;
  return t;
}
