/* Надписите в сцените: ценоразписът, етикетът с логото, табелките на картата. */

import * as THREE from "three";

/** Шрифтовете на страницата, за да говорят 3D-то и текстът на един глас. */
export function shriftove(el: HTMLElement) {
  const s = getComputedStyle(el);
  const v = (ime: string) => s.getPropertyValue(ime).trim();
  return { etiket: `${v("--m-etiket") || "system-ui"}, sans-serif`, tekst: `${s.fontFamily || "system-ui"}, sans-serif` };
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
  g.fillStyle = "#4a2160";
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

/** Етикетът върху опаковката: логото на хартия с тънък златен кант. */
export function etiket(logo: HTMLImageElement | null) {
  const { c, g } = platno(320, 232);
  g.fillStyle = "#f3ead8";
  g.fillRect(0, 0, 320, 232);
  g.strokeStyle = "#c29a52";
  g.lineWidth = 5;
  g.strokeRect(10, 10, 300, 212);
  if (logo) {
    const w = 250;
    const h = (logo.height / logo.width) * w;
    g.drawImage(logo, (320 - w) / 2, (232 - h) / 2, w, h);
  }
  return kato(c, true);
}

/** Табелка до място на картата: винаги с лице към човека. Нашите са в цвета на марката. */
export function tabela(ime: string, nash: boolean, sem: string) {
  const px = 52;
  const { g: m } = platno(8, 8);
  m.font = `600 ${px}px ${sem}`;
  const w = Math.ceil(m.measureText(ime).width) + (nash ? 56 : 26);
  const h = px + (nash ? 34 : 14);
  const { c, g } = platno(w, h);
  g.fillStyle = nash ? "#4a2160" : "rgba(250,240,222,0.86)";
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
