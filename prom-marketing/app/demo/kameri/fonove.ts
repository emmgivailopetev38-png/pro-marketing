import type { ObektId, VidKamera } from "./danni";
import { SHIR, VIS } from "./dvijenie";

/* Рисуваните фонове на камерите. Всичко е наша рисунка: няма истинско място, човек или марка. */

type C = CanvasRenderingContext2D;

export interface FonOpis {
  obekt: ObektId;
  vid: VidKamera;
  raft: "pulen" | "prazen";
}

const kutia = (c: C, x: number, y: number, w: number, h: number, cv: string, r = 0) => {
  c.fillStyle = cv;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};

const preliv = (c: C, y1: number, y2: number, gore: string, dolu: string) => {
  const g = c.createLinearGradient(0, y1, 0, y2);
  g.addColorStop(0, gore);
  g.addColorStop(1, dolu);
  c.fillStyle = g;
  c.fillRect(0, y1, SHIR, y2 - y1);
};

const STOKA = ["#e2574c", "#f0b43c", "#7fb069", "#d98cb3", "#f3e3c3", "#5b8fd6"];

function redStoka(c: C, x: number, y: number, n: number, otstap: number, seme = 0) {
  for (let i = 0; i < n; i++) {
    const h = 8 + ((i * 7 + seme) % 5);
    kutia(c, x + i * otstap, y - h, otstap - 3, h, STOKA[(i * 5 + seme) % STOKA.length], 2);
  }
}

function tenta(c: C, x: number, y: number, w: number, h: number, a: string, b: string) {
  const n = Math.round(w / 16);
  const s = w / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? b : a;
    c.beginPath();
    c.moveTo(x + i * s + (i < n / 2 ? 5 : -5) * (1 - i / n), y);
    c.lineTo(x + (i + 1) * s, y);
    c.lineTo(x + (i + 1) * s, y + h);
    c.arc(x + (i + 0.5) * s, y + h, s / 2, 0, Math.PI);
    c.closePath();
    c.fill();
  }
}

function kashti(c: C) {
  const k = [
    [0, 62, 46],
    [44, 48, 40],
    [82, 70, 34],
    [280, 56, 38],
    [316, 44, 50],
  ];
  for (const [x, y, w] of k) {
    c.fillStyle = "#2b3470";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w / 2, y - 16);
    c.lineTo(x + w, y);
    c.lineTo(x + w, 132);
    c.lineTo(x, 132);
    c.fill();
    for (let i = 0; i < 4; i++) kutia(c, x + 7 + (i % 2) * 15, y + 10 + Math.floor(i / 2) * 20, 7, 10, i === 1 ? "#454f92" : "#ffd987", 1);
  }
}

function elha(c: C, x: number, y: number) {
  kutia(c, x - 3, y - 8, 6, 12, "#4d3a34");
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ["#1f6b57", "#26806a", "#2f957c"][i];
    c.beginPath();
    c.moveTo(x, y - 74 + i * 17);
    c.lineTo(x + 13 + i * 6, y - 42 + i * 17);
    c.lineTo(x - 13 - i * 6, y - 42 + i * 17);
    c.fill();
  }
}

function bazar(c: C) {
  preliv(c, 0, 134, "#1a2558", "#5a5297");
  kashti(c);
  preliv(c, 132, VIS, "#b9c5e4", "#dfe7f6");
  elha(c, 62, 140);
  c.fillStyle = "rgba(255,214,120,.28)";
  c.beginPath();
  c.ellipse(218, 152, 130, 20, 0, 0, Math.PI * 2);
  c.fill();
  kutia(c, 126, 52, 206, 82, "#6d4430", 2);
  kutia(c, 134, 60, 190, 50, "#f6cf86", 2);
  redStoka(c, 238, 86, 7, 12, 2);
  kutia(c, 236, 86, 88, 3, "#8a5a3d");
  kutia(c, 120, 108, 218, 28, "#8a5a3d", 2);
  for (let i = 0; i < 9; i++) kutia(c, 124 + i * 24, 112, 21, 21, i % 2 ? "#7c4f35" : "#935f41", 1);
  kutia(c, 116, 104, 226, 6, "#a87350", 2);
  redStoka(c, 214, 104, 9, 13);
  tenta(c, 118, 34, 222, 20, "#c93c3c", "#fff4e4");
}

function karavana(c: C) {
  preliv(c, 0, 134, "#27407a", "#c58aa0");
  kashti(c);
  preliv(c, 132, VIS, "#a7a9bd", "#cfd0dc");
  kutia(c, 112, 34, 226, 100, "#1f8a83", 12);
  kutia(c, 112, 100, 226, 14, "#f4efe2");
  kutia(c, 132, 56, 150, 46, "#ffe2a0", 3);
  redStoka(c, 226, 78, 4, 13, 1);
  kutia(c, 224, 78, 56, 3, "#8a5a3d");
  kutia(c, 126, 100, 162, 6, "#e9dfc7", 2);
  tenta(c, 126, 40, 162, 14, "#f0b43c", "#fff4e4");
  kutia(c, 296, 54, 32, 48, "#176c67", 4);
  for (const x of [150, 304]) {
    c.fillStyle = "#23262f";
    c.beginPath();
    c.arc(x, 134, 13, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#9aa0b0";
    c.beginPath();
    c.arc(x, 134, 5, 0, Math.PI * 2);
    c.fill();
  }
}

function vhod(c: C) {
  preliv(c, 0, 142, "#d9c9b4", "#c9b59c");
  for (let y = 0; y < 142; y += 14) kutia(c, 0, y, SHIR, 1, "rgba(120,92,66,.18)");
  kutia(c, 0, 22, SHIR, 18, "#23486b");
  for (const x of [22, 226]) {
    kutia(c, x, 48, 112, 84, "#23486b", 3);
    kutia(c, x + 5, 53, 102, 74, "#ffe9bd", 2);
    redStoka(c, x + 12, 100, 7, 13, x);
    kutia(c, x + 8, 100, 96, 3, "#a87350");
    redStoka(c, x + 12, 126, 7, 13, x + 3);
  }
  kutia(c, 150, 46, 60, 96, "#1b3a57", 2);
  kutia(c, 155, 51, 50, 91, "#fff1cf", 1);
  kutia(c, 179, 51, 2, 91, "#1b3a57");
  preliv(c, 142, VIS, "#a9adb8", "#c9ccd5");
  for (let x = -20; x < SHIR; x += 46) {
    c.strokeStyle = "rgba(70,76,96,.18)";
    c.beginPath();
    c.moveTo(x + 24, 142);
    c.lineTo(x, VIS);
    c.stroke();
  }
}

function pod(c: C, stena: string, gore: string, dolu: string) {
  c.fillStyle = stena;
  c.fillRect(0, 0, SHIR, 136);
  preliv(c, 134, VIS, gore, dolu);
  kutia(c, 0, 132, SHIR, 4, "rgba(40,40,60,.25)");
}

function zala(c: C, raft: "pulen" | "prazen") {
  pod(c, "#dfe6ea", "#b9a48c", "#d2c0a9");
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 74;
    kutia(c, x, 34, 66, 102, "#6f5240", 2);
    for (let r = 0; r < 3; r++) {
      kutia(c, x + 4, 40 + r * 32, 58, 27, "#8a6a53");
      if (!(i === 1 && r === 1 && raft === "prazen")) redStoka(c, x + 6, 67 + r * 32, 5, 11, i * 3 + r);
    }
  }
  kutia(c, 262, 40, 84, 60, "#c9d4da", 3);
  kutia(c, 268, 46, 72, 48, "#eef4f6", 2);
}

function kasa(c: C, obekt: ObektId) {
  if (obekt === "magazin") pod(c, "#d3dfe3", "#b9a48c", "#d2c0a9");
  else if (obekt === "karavana") pod(c, "#1f8a83", "#a7a9bd", "#cfd0dc");
  else pod(c, "#7c4f35", "#b9c5e4", "#dfe7f6");
  kutia(c, 20, 30, 120, 60, obekt === "magazin" ? "#8a6a53" : "#f6cf86", 3);
  redStoka(c, 26, 58, 9, 12, 4);
  kutia(c, 22, 58, 116, 3, "#6f5240");
  redStoka(c, 26, 88, 9, 12, 1);
  kutia(c, 206, 26, 130, 72, obekt === "magazin" ? "#eef4f6" : "#ffe2a0", 4);
  redStoka(c, 216, 92, 9, 12, 2);
  /* Тезгяхът и касовият апарат */
  kutia(c, 30, 104, 178, 38, "#5a3f31", 3);
  kutia(c, 24, 98, 190, 8, "#a87350", 2);
  kutia(c, 146, 74, 38, 24, "#262b3d", 3);
  kutia(c, 150, 78, 22, 11, "#9fe3ff", 1);
  kutia(c, 188, 84, 14, 14, "#eceff6", 2);
}

export function risuvaiFon(c: C, f: FonOpis) {
  if (f.vid === "vhod") vhod(c);
  else if (f.vid === "zala") zala(c, f.raft);
  else if (f.vid === "kasa") kasa(c, f.obekt);
  else if (f.obekt === "karavana") karavana(c);
  else bazar(c);
}

/** Лампичките премигват бавно; при „Намали движението“ t стои на 0. */
export function lampichki(c: C, f: FonOpis, t: number) {
  if (f.vid !== "prohod") return;
  const [ot, doX, y] = f.obekt === "karavana" ? [118, 332, 30] : [6, 354, 24];
  c.strokeStyle = "rgba(20,24,52,.7)";
  c.lineWidth = 1;
  c.beginPath();
  for (let x = ot; x <= doX; x += 6) {
    const yy = y + Math.sin(((x - ot) / 58) * Math.PI) ** 2 * 9;
    if (x === ot) c.moveTo(x, yy);
    else c.lineTo(x, yy);
  }
  c.stroke();
  for (let i = 0, x = ot + 6; x < doX; x += 17, i++) {
    const yy = y + Math.sin(((x - ot) / 58) * Math.PI) ** 2 * 9 + 3;
    const sila = 0.62 + 0.38 * Math.sin(t * 1.3 + i * 1.9);
    c.fillStyle = `rgba(255,214,110,${0.2 * sila})`;
    c.beginPath();
    c.arc(x, yy, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = `rgba(255,232,160,${0.55 + 0.45 * sila})`;
    c.beginPath();
    c.arc(x, yy, 2.2, 0, Math.PI * 2);
    c.fill();
  }
}
