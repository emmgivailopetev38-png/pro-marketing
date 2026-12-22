/* Рисунките по екраните, документите и табелите. Без числа за резултати:
   само думи и знаци, за да не се чете като обещание. */

const SHR = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

export type Cvetove = { akc: string; tamno?: boolean };

function platno(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const k = document.createElement("canvas");
  k.width = w;
  k.height = h;
  return [k, k.getContext("2d")!];
}

function kr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, f: string) {
  c.fillStyle = f;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

/** Текст, който се свива, докато се събере в max. */
function txt(c: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, f: string, o: { max?: number; t?: number; ali?: CanvasTextAlign } = {}) {
  let p = px;
  c.textAlign = o.ali ?? "left";
  c.textBaseline = "middle";
  c.fillStyle = f;
  do c.font = `${o.t ?? 600} ${p}px ${SHR}`;
  while (o.max && c.measureText(t).width > o.max && (p -= 1) > 8);
  c.fillText(t, x, y);
}

function otmetka(c: CanvasRenderingContext2D, x: number, y: number, r: number, fon: string, znak = "#fff") {
  c.fillStyle = fon;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.strokeStyle = znak;
  c.lineWidth = r * 0.24;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  c.moveTo(x - r * 0.42, y + r * 0.02);
  c.lineTo(x - r * 0.1, y + r * 0.34);
  c.lineTo(x + r * 0.46, y - r * 0.32);
  c.stroke();
}

/** Телефон или тотем: заглавие, известие и редове с отметка. */
export function telefon(o: Cvetove & { naslov: string; izvestie: [string, string]; redove: string[]; buton?: string }) {
  const [k, c] = platno(512, 1024);
  const fon = o.tamno ? "#10161c" : "#f4f6f8", karta = o.tamno ? "#1c252e" : "#ffffff";
  const ink = o.tamno ? "#f2f6fa" : "#17202a", dim = o.tamno ? "#93a3b3" : "#64717f";
  c.fillStyle = fon;
  c.fillRect(0, 0, 512, 1024);
  kr(c, 176, 22, 160, 34, 17, "#05070a");
  kr(c, 0, 84, 512, 116, 0, o.akc);
  txt(c, o.naslov, 256, 143, 46, "#fff", { ali: "center", max: 450, t: 750 });
  kr(c, 28, 232, 456, 236, 30, karta);
  otmetka(c, 256, 298, 38, o.akc);
  txt(c, o.izvestie[0], 256, 374, 46, ink, { ali: "center", max: 420, t: 780 });
  txt(c, o.izvestie[1], 256, 426, 34, dim, { ali: "center", max: 420, t: 560 });
  o.redove.slice(0, 4).forEach((r, i) => {
    const y = 494 + i * 100;
    kr(c, 28, y, 456, 84, 22, karta);
    otmetka(c, 78, y + 42, 22, i < o.redove.length - 1 || o.redove.length > 3 ? o.akc : "#aeb8c2");
    txt(c, r, 118, y + 43, 36, ink, { max: 344, t: 620 });
  });
  if (o.buton) {
    kr(c, 28, 906, 456, 88, 44, o.akc);
    txt(c, o.buton, 256, 951, 38, "#fff", { ali: "center", max: 400, t: 740 });
  }
  return k;
}

/** Широк екран: колони с карти („табло на заявките“). */
export function tablo(o: Cvetove & { naslov: string; koloni: { ime: string; karti: string[] }[] }) {
  const [k, c] = platno(1024, 576);
  const fon = o.tamno ? "#0f151b" : "#eef1f4", pole = o.tamno ? "#19222b" : "#ffffff";
  const ink = o.tamno ? "#eef4f9" : "#18222c";
  c.fillStyle = fon;
  c.fillRect(0, 0, 1024, 576);
  kr(c, 0, 0, 1024, 84, 0, o.akc);
  txt(c, o.naslov, 34, 44, 42, "#fff", { max: 800, t: 760 });
  for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(255,255,255,${0.9 - i * 0.25})`; c.beginPath(); c.arc(982 - i * 30, 42, 9, 0, 7); c.fill(); }
  const n = o.koloni.length, w = (1024 - 24 * (n + 1)) / n;
  o.koloni.forEach((kol, i) => {
    const x = 24 + i * (w + 24);
    txt(c, kol.ime, x + 6, 118, 30, ink, { max: w - 10, t: 700 });
    kol.karti.forEach((t, j) => {
      const y = 146 + j * 102;
      kr(c, x, y, w, 88, 16, pole);
      kr(c, x, y, 10, 88, 5, i === n - 1 ? "#22a565" : o.akc);
      txt(c, t, x + 28, y + 32, 29, ink, { max: w - 40, t: 640 });
      kr(c, x + 28, y + 58, w * 0.5, 9, 5, o.tamno ? "#33424f" : "#d5dce3");
    });
  });
  return k;
}

/** Широк екран: крива и стълбчета без числа. */
export function grafika(o: Cvetove & { naslov: string; redove: string[] }) {
  const [k, c] = platno(1024, 576);
  const fon = o.tamno ? "#0f151b" : "#f5f7f9", ink = o.tamno ? "#eef4f9" : "#18222c";
  c.fillStyle = fon;
  c.fillRect(0, 0, 1024, 576);
  txt(c, o.naslov, 40, 58, 46, ink, { max: 900, t: 780 });
  const X = 40, Y = 500, W = 560, v = [0.22, 0.34, 0.3, 0.48, 0.56, 0.7, 0.86];
  c.strokeStyle = o.tamno ? "#27333e" : "#dde3e9";
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(X, Y - i * 92); c.lineTo(X + W, Y - i * 92); c.stroke(); }
  v.forEach((q, i) => { c.globalAlpha = 0.34 + i * 0.09; kr(c, X + 10 + i * 79, Y - q * 370, 52, q * 370, 9, o.akc); c.globalAlpha = 1; });
  c.strokeStyle = ink;
  c.lineWidth = 6;
  c.lineJoin = "round";
  c.beginPath();
  v.forEach((q, i) => c[i ? "lineTo" : "moveTo"](X + 36 + i * 79, Y - q * 370 - 26));
  c.stroke();
  o.redove.forEach((r, i) => {
    const y = 122 + i * 96;
    kr(c, 640, y, 350, 80, 18, o.tamno ? "#19222b" : "#fff");
    otmetka(c, 684, y + 40, 20, o.akc);
    txt(c, r, 720, y + 41, 30, ink, { max: 256, t: 640 });
  });
  return k;
}

/** Документ А4 с печат, редове и по избор подпис. */
export function dokument(o: { naslov: string; akc: string; podpis?: boolean; tablica?: boolean }) {
  const [k, c] = platno(420, 594);
  c.fillStyle = "#fdfdfb";
  c.fillRect(0, 0, 420, 594);
  kr(c, 34, 34, 64, 64, 12, o.akc);
  txt(c, o.naslov, 116, 66, 38, "#1c242c", { max: 280, t: 780 });
  c.fillStyle = "#c3cbd3";
  for (let i = 0; i < 5; i++) c.fillRect(34, 134 + i * 24, i % 3 === 2 ? 220 : 350, 8);
  if (o.tablica !== false) for (let i = 0; i < 6; i++) {
    c.strokeStyle = "#aab4be"; c.lineWidth = 2; c.strokeRect(34, 272 + i * 32, 352, 32);
    c.fillStyle = "#b7c0c9"; c.fillRect(46, 284 + i * 32, 130 + ((i * 47) % 80), 8); c.fillRect(312, 284 + i * 32, 56, 8);
  }
  if (o.podpis) {
    c.strokeStyle = "#1d4fa8"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(230, 540);
    c.bezierCurveTo(250, 470, 268, 560, 284, 520); c.bezierCurveTo(300, 480, 310, 566, 334, 516); c.bezierCurveTo(344, 500, 356, 540, 384, 520); c.stroke();
  } else otmetka(c, 350, 534, 26, "#22a565");
  return k;
}

/** Четири кадъра от камери. */
export function kameri(imena: string[], akc: string) {
  const [k, c] = platno(1024, 576);
  c.fillStyle = "#070b0f";
  c.fillRect(0, 0, 1024, 576);
  imena.slice(0, 4).forEach((ime, i) => {
    const x = 8 + (i % 2) * 508, y = 8 + Math.floor(i / 2) * 284, g = c.createLinearGradient(x, y, x, y + 276);
    g.addColorStop(0, "#33434f"); g.addColorStop(0.52, "#5b6d79"); g.addColorStop(0.53, "#39464f"); g.addColorStop(1, "#222b32");
    c.fillStyle = g;
    c.fillRect(x, y, 500, 276);
    c.fillStyle = "#1a2228"; c.fillRect(x + 40 + i * 34, y + 66, 170, 84);
    c.fillStyle = "#8fa3b0"; for (let j = 0; j < 4; j++) c.fillRect(x + 54 + i * 34 + j * 38, y + 82, 24, 22);
    c.fillStyle = "#cfd9e0"; c.fillRect(x + 330 - i * 30, y + 122, 22, 66); c.beginPath(); c.arc(x + 341 - i * 30, y + 112, 12, 0, 7); c.fill();
    c.strokeStyle = i === 1 ? "#ff5a4d" : akc; c.lineWidth = 5; c.strokeRect(x + 312 - i * 30, y + 90, 58, 108);
    kr(c, x + 12, y + 226, 210, 40, 8, "rgba(0,0,0,.62)");
    txt(c, ime, x + 24, y + 247, 27, "#fff", { max: 190, t: 650 });
    c.fillStyle = "#ff4438"; c.beginPath(); c.arc(x + 474, y + 26, 9, 0, 7); c.fill();
  });
  return k;
}

/** Карта с маршрут и спирки. */
export function karta(o: Cvetove & { naslov: string }) {
  const [k, c] = platno(1024, 576);
  c.fillStyle = "#e8ece6"; c.fillRect(0, 0, 1024, 576);
  c.fillStyle = "#cfe0c8"; c.fillRect(90, 330, 250, 170); c.fillRect(690, 120, 230, 150);
  c.strokeStyle = "#9cc6dd"; c.lineWidth = 34; c.beginPath(); c.moveTo(0, 210); c.bezierCurveTo(320, 120, 420, 420, 1024, 380); c.stroke();
  c.strokeStyle = "#fff"; c.lineWidth = 18;
  for (const [a, b, d, e] of [[0, 470, 1024, 300], [180, 0, 330, 576], [540, 0, 480, 576], [820, 0, 880, 576], [0, 100, 1024, 160]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
  const t: [number, number][] = [[150, 440], [298, 420], [330, 250], [520, 200], [505, 380], [850, 330]];
  c.strokeStyle = o.akc; c.lineWidth = 13; c.lineJoin = c.lineCap = "round"; c.beginPath();
  t.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0], p[1])); c.stroke();
  t.forEach((p, i) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(p[0], p[1], 21, 0, 7); c.fill(); if (i < 5) otmetka(c, p[0], p[1], 16, o.akc); else { c.fillStyle = "#e0453a"; c.beginPath(); c.arc(p[0], p[1], 14, 0, 7); c.fill(); } });
  kr(c, 24, 24, 470, 78, 18, "#fff");
  txt(c, o.naslov, 50, 64, 40, "#17202a", { max: 420, t: 760 });
  return k;
}

/** Табела с надпис. */
export function tabela(t: string, fon: string, ink = "#fff", w = 1024, h = 192) {
  const [k, c] = platno(w, h);
  c.fillStyle = fon;
  c.fillRect(0, 0, w, h);
  txt(c, t, w / 2, h / 2 + 4, h * 0.56, ink, { ali: "center", max: w * 0.88, t: 800 });
  return k;
}

/** Огледало: спокойно отражение вместо черно петно. */
export function ogledalo() {
  const [k, c] = platno(256, 384), g = c.createLinearGradient(0, 0, 256, 384);
  g.addColorStop(0, "#dfe7ea"); g.addColorStop(0.5, "#b4c0c6"); g.addColorStop(1, "#8e9aa0");
  c.fillStyle = g; c.fillRect(0, 0, 256, 384);
  c.fillStyle = "rgba(255,255,255,.3)"; c.beginPath(); c.moveTo(40, 0); c.lineTo(120, 0); c.lineTo(20, 384); c.lineTo(-60, 384); c.fill();
  c.beginPath(); c.moveTo(160, 0); c.lineTo(184, 0); c.lineTo(84, 384); c.lineTo(60, 384); c.fill();
  return k;
}

/** Картина за стена: спокойна композиция от цветни полета. */
export function kartina(a: string, b: string, d: string) {
  const [k, c] = platno(256, 320);
  c.fillStyle = "#f3efe6"; c.fillRect(0, 0, 256, 320);
  c.fillStyle = a; c.beginPath(); c.arc(104, 124, 66, 0, 7); c.fill();
  c.fillStyle = b; c.fillRect(108, 104, 96, 150);
  c.strokeStyle = d; c.lineWidth = 7; c.beginPath(); c.moveTo(40, 262); c.bezierCurveTo(90, 170, 150, 300, 220, 190); c.stroke();
  return k;
}

/** Кадър за социална мрежа: снимка, име и редове. */
export function publikacia(o: Cvetove & { ime: string; red: string; igray?: boolean }) {
  const [k, c] = platno(512, 640);
  c.fillStyle = "#fff"; c.fillRect(0, 0, 512, 640);
  c.fillStyle = o.akc; c.beginPath(); c.arc(56, 54, 30, 0, 7); c.fill();
  txt(c, o.ime, 102, 54, 34, "#17202a", { max: 380, t: 740 });
  const g = c.createLinearGradient(0, 100, 512, 480); g.addColorStop(0, o.akc); g.addColorStop(1, "#20303c"); c.fillStyle = g; c.fillRect(0, 104, 512, 380);
  c.fillStyle = "rgba(255,255,255,.22)"; c.beginPath(); c.moveTo(0, 484); c.lineTo(170, 270); c.lineTo(290, 400); c.lineTo(390, 300); c.lineTo(512, 440); c.lineTo(512, 484); c.fill();
  if (o.igray) { c.fillStyle = "rgba(255,255,255,.94)"; c.beginPath(); c.arc(256, 294, 62, 0, 7); c.fill(); c.fillStyle = "#17202a"; c.beginPath(); c.moveTo(238, 260); c.lineTo(238, 328); c.lineTo(292, 294); c.fill(); }
  otmetka(c, 48, 536, 22, o.akc);
  txt(c, o.red, 86, 537, 32, "#17202a", { max: 400, t: 640 });
  kr(c, 28, 580, 300, 14, 7, "#d8dee4");
  return k;
}

let gledkaK: HTMLCanvasElement | null = null;
/** Гледката през прозореца: небе, далечни дървета и покриви, леко избеляла. */
export function gledka() {
  if (gledkaK) return gledkaK;
  const [k, c] = platno(256, 256), g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#a9c9da"); g.addColorStop(0.62, "#dfeaec"); g.addColorStop(1, "#cfdccb");
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.fillStyle = "#c3cdcc"; for (const [x, w, h] of [[10, 46, 58], [70, 34, 84], [168, 52, 66], [226, 30, 48]]) c.fillRect(x, 206 - h, w, h);
  for (let i = 0; i < 26; i++) { c.fillStyle = ["#9fb795", "#8aa683", "#b1c4a4"][i % 3]; c.beginPath(); c.arc(i * 10.4, 214 + (i * 7) % 13, 17 + ((i * 5) % 9), 0, 7); c.fill(); }
  return (gledkaK = k);
}
