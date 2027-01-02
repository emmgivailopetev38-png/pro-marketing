import type { ObektId } from "./danni";
import { MANEKEN, OPASHKA_X, SHIR, VIS, liniaOtsechka, type Figura, type Stan } from "./dvijenie";
import { lampichki, risuvaiFon } from "./fonove";

/* Кадърът: фон, фигури без лица, а отгоре това, което чертае AI (рамки, линия, зона). */

type C = CanvasRenderingContext2D;

export interface Risunka {
  obekt: ObektId;
  raft?: "pulen" | "prazen";
  rabotnik?: boolean;
  chekmedje?: boolean;
  bezVrazka?: boolean;
  maneken?: "sgreshen" | "popraven";
  prazno?: boolean;
  /** Без рамки и линии (за малките картинки). */
  mini?: boolean;
  /** Рамки без надписи: за кадър в тесен балон. */
  samoRamki?: boolean;
  shrift: string;
}

const PALTA = ["#c4473f", "#2f6f8f", "#d79a2b", "#5c4a86", "#3f7d5c", "#8c4a5e"];
const SHAPKI = ["#f3e3c3", "#23264a", "#c93c3c", "#e8e8f0", "#31435e", "#f0b43c"];
const KOZHA = "#e3b493";
const RAMKA = "#a8ecff";
const LAMPA = "#ffcf3a";
const ZONA = "#ff9b6a";

function chovek(c: C, x: number, y: number, cv: number, hod: number, prozr = 1, visok = 1) {
  c.save();
  c.globalAlpha = Math.max(0, prozr);
  c.translate(x, y);
  c.scale(visok, visok);
  c.fillStyle = "rgba(25,30,60,.22)";
  c.beginPath();
  c.ellipse(0, 1, 10, 3, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#2a2f4a";
  c.lineWidth = 4;
  c.lineCap = "round";
  const k = Math.sin(hod) * 4.5;
  c.beginPath();
  c.moveTo(-2, -14);
  c.lineTo(-2 + k, -1);
  c.moveTo(2, -14);
  c.lineTo(2 - k, -1);
  c.stroke();
  c.fillStyle = PALTA[cv];
  c.beginPath();
  c.roundRect(-8, -36, 16, 25, [7, 7, 3, 3]);
  c.fill();
  c.fillStyle = KOZHA;
  c.beginPath();
  c.arc(0, -42, 6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = SHAPKI[cv];
  c.beginPath();
  c.arc(0, -43.5, 6.4, Math.PI, 0);
  c.fill();
  c.fillRect(-7, -44, 14, 2.6);
  c.restore();
}

function zadShtanda(c: C, x: number, y: number) {
  c.fillStyle = "#23486b";
  c.beginPath();
  c.roundRect(x - 9, y - 26, 18, 28, [7, 7, 0, 0]);
  c.fill();
  c.fillStyle = "#f4efe2";
  c.fillRect(x - 5, y - 18, 10, 20);
  c.fillStyle = KOZHA;
  c.beginPath();
  c.arc(x, y - 32, 6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#f4efe2";
  c.beginPath();
  c.arc(x, y - 33.5, 6.4, Math.PI, 0);
  c.fill();
}

function nadpis(c: C, t: string, x: number, y: number, fon: string, shrift: string, tekst = "#111a3d", r = 11) {
  c.font = `700 ${r}px ${shrift}`;
  const w = c.measureText(t).width + 7;
  const xx = Math.min(SHIR - w - 2, Math.max(2, x));
  c.fillStyle = fon;
  c.beginPath();
  c.roundRect(xx, y, w, r + 4, 2.5);
  c.fill();
  c.fillStyle = tekst;
  c.textBaseline = "middle";
  c.fillText(t, xx + 3.5, y + (r + 4) / 2 + 0.6);
}

function ramka(c: C, x: number, y: number, w: number, h: number, cv: string, deb = 1.4) {
  const g = 6;
  c.strokeStyle = cv;
  c.globalAlpha = 0.45;
  c.lineWidth = 0.8;
  c.strokeRect(x, y, w, h);
  c.globalAlpha = 1;
  c.lineWidth = deb + 0.8;
  c.beginPath();
  for (const [ax, ay, dx, dy] of [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ]) {
    c.moveTo(ax + dx * g, ay);
    c.lineTo(ax, ay);
    c.lineTo(ax, ay + dy * g);
  }
  c.stroke();
}

type Myasto = { x: number; y: number };

/** Етикетите не се застъпват: ако мястото е заето, остава само рамката. */
function ramkaChovek(c: C, f: Figura, shrift: string, zaeti: Myasto[] | null) {
  const sv = f.svetna > 0;
  const cv = sv ? LAMPA : RAMKA;
  ramka(c, f.x - 12, f.y - 52, 24, 55, cv, sv ? 2.2 : 1.2);
  if (sv) nadpis(c, "+1", f.x - 9, f.y - 69, LAMPA, shrift, "#111a3d", 12);
  else if (zaeti) {
    const m = { x: Math.min(SHIR - 60, Math.max(2, f.x - 14)), y: f.y - 68 };
    if (f.s === "chaka" || zaeti.some((z) => Math.abs(z.x - m.x) < 62 && Math.abs(z.y - m.y) < 16)) return;
    zaeti.push(m);
    nadpis(c, `човек ${f.pct} %`, m.x, m.y, cv, shrift);
  }
}

function maneken(c: C, r: Risunka) {
  const { x, y } = MANEKEN;
  c.fillStyle = "#8d95a6";
  c.fillRect(x - 1.5, y - 16, 3, 16);
  c.beginPath();
  c.ellipse(x, y, 11, 3, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#c93c3c";
  c.beginPath();
  c.roundRect(x - 9, y - 39, 18, 25, [7, 7, 2, 2]);
  c.fill();
  c.fillStyle = "#f7f4ee";
  c.beginPath();
  c.ellipse(x, y - 46, 5, 6.5, 0, 0, Math.PI * 2);
  c.fill();
  if (r.mini) return;
  if (r.maneken === "sgreshen") {
    ramka(c, x - 14, y - 56, 28, 60, "#ffb27d", 2);
    nadpis(c, "човек 61 %", x - 20, y - 70, "#ffb27d", r.shrift);
  } else {
    c.setLineDash([3, 3]);
    ramka(c, x - 14, y - 56, 28, 60, "#e6e9f5", 0.4);
    c.setLineDash([]);
    nadpis(c, "манекен, не се брои", x - 40, y - 70, "#e6e9f5", r.shrift);
  }
}

function linia(c: C, s: Stan, shrift: string) {
  const l = liniaOtsechka(s);
  c.strokeStyle = LAMPA;
  c.lineWidth = 3;
  c.setLineDash([7, 4]);
  c.beginPath();
  c.moveTo(l.x1, l.y1);
  c.lineTo(l.x2, l.y2);
  c.stroke();
  c.setLineDash([]);
  if (s.linia !== "prohod") {
    nadpis(c, "линия на броене", l.x2 - 74, l.y1 + 4, LAMPA, shrift);
    return;
  }
  /* Дръжката: личи, че линията се мести с пръст. */
  c.fillStyle = LAMPA;
  c.beginPath();
  c.arc(l.x1, 210, 11, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#111a3d";
  c.lineWidth = 2;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  for (const d of [-1, 1]) {
    c.moveTo(l.x1 + d * 3, 206);
    c.lineTo(l.x1 + d * 7, 210);
    c.lineTo(l.x1 + d * 3, 214);
  }
  c.stroke();
}

function kasaZona(c: C, s: Stan, r: Risunka) {
  const ima = s.figuri.some((f) => Math.abs(f.x - OPASHKA_X) < 22 && f.y <= 160);
  c.fillStyle = ima ? "rgba(255,155,106,.26)" : "rgba(255,155,106,.12)";
  c.strokeStyle = ZONA;
  c.lineWidth = 1.6;
  c.setLineDash([5, 3]);
  c.beginPath();
  c.roundRect(OPASHKA_X - 24, 84, 46, 66, 4);
  c.fill();
  c.stroke();
  c.setLineDash([]);
  nadpis(c, ima ? "зона каса: има клиент" : "зона каса: няма клиент", OPASHKA_X - 34, 152, ZONA, r.shrift);
}

/** Рисува целия кадър в координати 360 × 225. fon е готовият неподвижен слой, ако има такъв. */
export function risuvai(c: C, s: Stan, r: Risunka, fon?: CanvasImageSource) {
  const opis = { obekt: r.obekt, vid: s.vid, raft: r.raft ?? ("pulen" as const) };
  if (fon) c.drawImage(fon, 0, 0, SHIR, VIS);
  else risuvaiFon(c, opis);
  lampichki(c, opis, s.t);

  const ima = r.rabotnik ?? true;
  if (ima && s.vid === "prohod" && !r.prazno) zadShtanda(c, 148, r.obekt === "karavana" ? 100 : 104);
  if (ima && s.vid === "kasa" && !r.prazno) zadShtanda(c, 112, 98);
  if (s.vid === "kasa") {
    if (r.chekmedje || s.svetlina > 0.35) {
      c.fillStyle = "#3a4158";
      c.fillRect(143, 98, 44, 9);
      c.fillStyle = "#7fb069";
      for (let i = 0; i < 4; i++) c.fillRect(146 + i * 10, 100, 8, 4);
    }
    if (s.svetlina > 0) {
      c.fillStyle = "#fff";
      c.fillRect(190, 84 - s.svetlina * 14, 10, s.svetlina * 14);
    }
  }

  const red = [...s.figuri].sort((a, b) => a.y - b.y);
  const zala = s.vid === "zala";
  if (zala && !r.prazno) maneken(c, r);
  if (!r.mini && s.vid === "kasa") kasaZona(c, s, r);
  if (!r.mini && !r.samoRamki && (s.vid === "prohod" || s.vid === "vhod")) linia(c, s, r.shrift);
  for (const f of red) {
    const stoi = f.s === "chaka" || f.s === "obsluzhva";
    chovek(c, f.x, f.y, f.cvyat, stoi ? 0 : f.x * 0.22 + f.y * 0.2 + f.faza, f.prozr);
  }
  if (!r.mini) {
    const zaeti: Myasto[] = red.filter((f) => f.svetna > 0).map((f) => ({ x: f.x - 14, y: f.y - 68 }));
    for (const f of red) if (f.prozr === 1) ramkaChovek(c, f, r.shrift, r.samoRamki ? null : zaeti);
  }

  if (!r.mini && r.raft === "prazen") {
    ramka(c, 110, 70, 62, 31, "#ffb27d", 2);
    nadpis(c, "празен рафт", 112, 56, "#ffb27d", r.shrift);
  }
  if (!r.mini && r.rabotnik === false) {
    c.setLineDash([4, 3]);
    ramka(c, 130, 60, 46, 44, "#ffb27d", 1.4);
    c.setLineDash([]);
    nadpis(c, "зад щанда: няма никой", 104, 44, "#ffb27d", r.shrift);
  }
  if (!r.mini && r.chekmedje) nadpis(c, "отворено чекмедже", 60, 110, "#ffb27d", r.shrift);
  if (r.prazno || r.bezVrazka) {
    c.fillStyle = r.prazno ? "rgba(17,26,61,.5)" : "rgba(17,26,61,.66)";
    c.fillRect(0, 0, SHIR, VIS);
  }
  if (r.bezVrazka && !r.mini) {
    nadpis(c, "11:15 без интернет", 128, 88, "#e6e9f5", r.shrift, "#111a3d", 13);
    nadpis(c, "записът се пази в обекта", 104, 112, LAMPA, r.shrift, "#111a3d", 13);
  }
}
