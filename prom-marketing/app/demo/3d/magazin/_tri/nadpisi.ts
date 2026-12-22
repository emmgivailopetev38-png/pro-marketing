/* Надписите в сцените: ценоразписът, етикетът с името, табелките на картата. */

import * as THREE from "three";
import { IME_MAGAZIN } from "../danni";

/** Шрифтовете на страницата, за да говорят 3D-то и текстът на един глас. */
export function shriftove(el: HTMLElement) {
  const sem = getComputedStyle(el).fontFamily || "system-ui, sans-serif";
  return { etiket: sem, tekst: sem };
}
export type Shriftove = ReturnType<typeof shriftove>;

export function platno(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}
export function kato(c: HTMLCanvasElement, povtor = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (povtor) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Смалява шрифта, докато текстът се събере на реда. */
function subiri(g: CanvasRenderingContext2D, tekst: string, teglo: number, px: number, semeistvo: string, shir: number) {
  do g.font = `${teglo} ${px}px ${semeistvo}`;
  while (g.measureText(tekst).width > shir && (px -= 2) > 18);
}

/** Картонче на рафта: името отляво, цената отдясно. */
export function cenorazpis(ime: string, cena: string, f: Shriftove, w = 512, h = 176) {
  const { c, g } = platno(w, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "#fbf3e0");
  gr.addColorStop(1, "#efe3c8");
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#6a1f2b";
  g.fillRect(0, 0, w, 14);
  g.fillStyle = "#c89b4e";
  g.fillRect(0, 14, w, 4);
  g.textBaseline = "alphabetic";
  g.fillStyle = "#2a171b";
  subiri(g, ime, 600, 54, f.etiket, w - 44);
  g.fillText(ime, 22, 80);
  g.fillStyle = "#a81f26";
  subiri(g, cena, 700, 72, f.etiket, w - 44);
  g.fillText(cena, 22, 154);
  return kato(c);
}

/** Името на магазина в рамка: общото лице на етикета и на капака. */
export function znak(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cvyat: string, zlato: string, sem: string) {
  g.save();
  g.translate(x, y);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const [a, b] = IME_MAGAZIN.split(" ");
  g.fillStyle = cvyat;
  subiri(g, a.toUpperCase(), 600, h * 0.24, sem, w);
  g.fillText(a.toUpperCase(), 0, -h * 0.27);
  subiri(g, b.toUpperCase(), 800, h * 0.36, sem, w);
  g.fillText(b.toUpperCase(), 0, h * 0.06);
  // тънка линия с кръстосани ножове вместо емблема
  g.strokeStyle = zlato;
  g.lineWidth = Math.max(2, h * 0.014);
  g.lineCap = "round";
  const yy = h * 0.36;
  g.beginPath();
  g.moveTo(-w * 0.44, yy);
  g.lineTo(-h * 0.14, yy);
  g.moveTo(h * 0.14, yy);
  g.lineTo(w * 0.44, yy);
  g.stroke();
  g.fillStyle = zlato;
  for (const s of [-1, 1]) {
    g.save();
    g.translate(0, yy);
    g.rotate(s * 0.72);
    g.fillRect(-h * 0.012, 0, h * 0.024, h * 0.1);
    g.beginPath();
    g.moveTo(-h * 0.02, 0);
    g.lineTo(-h * 0.02, -h * 0.1);
    g.quadraticCurveTo(h * 0.035, -h * 0.07, h * 0.03, 0);
    g.fill();
    g.restore();
  }
  g.restore();
}

/** Етикетът върху опаковката: името на хартия с тънък златен кант. */
export function etiket(sem: string) {
  const { c, g } = platno(320, 232);
  g.fillStyle = "#f3ead8";
  g.fillRect(0, 0, 320, 232);
  g.strokeStyle = "#c29a52";
  g.lineWidth = 5;
  g.strokeRect(10, 10, 300, 212);
  znak(g, 160, 116, 268, 190, "#6a1f2b", "#b98d45", sem);
  return kato(c, true);
}

/** Табелка до място на картата: винаги с лице към човека. Нашите са в бордото на магазина. */
export function tabela(ime: string, nash: boolean, sem: string) {
  const px = 52;
  const { g: m } = platno(8, 8);
  m.font = `600 ${px}px ${sem}`;
  const w = Math.ceil(m.measureText(ime).width) + (nash ? 56 : 26);
  const h = px + (nash ? 34 : 14);
  const { c, g } = platno(w, h);
  g.fillStyle = nash ? "#6a1f2b" : "rgba(250,240,222,0.86)";
  g.beginPath();
  g.roundRect(3, 3, w - 6, h - 6, nash ? 14 : 10);
  g.fill();
  if (nash) {
    g.strokeStyle = "#d9b06a";
    g.lineWidth = 4;
    g.stroke();
  }
  g.font = `600 ${px}px ${sem}`;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillStyle = nash ? "#fff6e4" : "#3a2418";
  g.fillText(ime, w / 2, h / 2 + 3);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: kato(c), depthTest: false, transparent: true }));
  s.renderOrder = nash ? 11 : 10;
  s.userData.bezAO = true;
  return { s, a: w / h, nash };
}
