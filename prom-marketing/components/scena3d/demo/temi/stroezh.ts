/* Строеж: етажи, скеле, кран, багер и график на обекта. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo } from "../osnova/ekrani";
import { sluchai } from "../osnova/teksturi";
import { postament } from "../detayli/arhitektura";
import { ekranStena } from "../detayli/tehnika";
import { kamion } from "../detayli/koli";
import { chovek } from "../detayli/hora";
import { konus } from "./transport";

function ferma(s: Stroitel, L: number, w: number, cv: string) { for (const x of [-w / 2, w / 2]) for (const z of [-w / 2, w / 2]) s.kutiya("boya", cv, 0.1, L, 0.1, x, 0, z); const n = Math.round(L / w); for (let i = 0; i < n; i++) for (const q of [0, 1, 2, 3]) s.v(0, (i * L) / n, 0, (q * Math.PI) / 2, () => { s.kutiya("boya", cv, w, 0.05, 0.05, 0, 0, w / 2); s.v(-w / 2, 0, w / 2, { rz: -Math.atan2(w, L / n) }, () => s.kutiya("boya", cv, 0.045, Math.hypot(w, L / n), 0.045)); }); }

export default function stroezh(s: Stroitel): Scena {
  const W = 16, D = 13, A = "#d9822b", ZH = "#e9ad2a", r = sluchai(6), H = 2.8;
  postament(s, W, D, "beton", "#c9b99c");
  s.v(-0.6, 0, -1.8, 0, () => {
    const w = 8.4, d = 5.6; s.kutiya("beton", "#b9b6ad", w + 0.6, 0.3, d + 0.6);
    for (let e = 0; e < 4; e++) { const y = 0.3 + e * H; if (e < 3) s.kutiya("beton", "#cbc8bf", w + 0.3, 0.24, d + 0.3, 0, y + H - 0.24, 0, { b: 0.01 });
      for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const x = -w / 2 + 0.2 + (i * (w - 0.4)) / 3, z = -d / 2 + 0.2 + (k * (d - 0.4)) / 2, h = e < 3 ? H - 0.24 : 0.5 + r() * 0.5; if (e < 3) s.kutiya("beton", "#c1beb5", 0.36, h, 0.36, x, y, z); else for (const a of [-0.1, 0.1]) for (const b of [-0.1, 0.1]) s.cil("metal", "#8a5a42", 0.014, 0.014, h + 0.3, x + a, y, z + b, { seg: 6 }); }
      if (e < 2) { for (let i = 0; i < 3; i++) { if (e === 1 && i === 2) continue; const x = -w / 2 + 0.2 + ((i + 0.5) * (w - 0.4)) / 3; s.kutiya("tukla", "#c06a4c", 2.3, H - 0.24, 0.24, x, y, -d / 2 + 0.2); s.kutiya("tukla", "#c06a4c", 2.3, 0.85, 0.24, x, y, d / 2 - 0.2); s.kutiya("tukla", "#c06a4c", 0.45, H - 0.24, 0.24, x - 0.95, y, d / 2 - 0.2); s.kutiya("tukla", "#c06a4c", 0.45, H - 0.24, 0.24, x + 0.95, y, d / 2 - 0.2); if (e === 0) { s.kutiya("boya", "#fbfaf6", 1.46, 1.72, 0.08, x, y + 0.84, d / 2 - 0.2); s.kutiya("lak", "#4b6470", 1.3, 1.56, 0.1, x, y + 0.92, d / 2 - 0.2); s.kutiya("boya", "#fbfaf6", 0.07, 1.56, 0.12, x, y + 0.92, d / 2 - 0.2); } } s.kutiya("tukla", "#c06a4c", 0.24, H - 0.24, d - 0.7, w / 2 - 0.2, y, 0); } }
    // скелето отпред
    for (let i = 0; i <= 4; i++) for (const z of [0, 0.9]) s.cil("metal", "#a9b0b4", 0.035, 0.035, 8.6, -w / 2 + (i * w) / 4, 0, d / 2 + 0.45 + z, { seg: 10 });
    for (let e = 1; e < 4; e++) { const y = e * H - 0.3; for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) s.kutiya("darvo", ["#c79d68", "#bb8f59", "#d0a872"][(i + k) % 3], w / 4 - 0.04, 0.05, 0.27, -w / 2 + ((i + 0.5) * w) / 4, y, d / 2 + 0.6 + k * 0.29); for (const h of [0.55, 1.05]) s.cil("metal", ZH, 0.024, 0.024, w, 0, y + h - w / 2, d / 2 + 1.35, { rz: Math.PI / 2, seg: 8 }); }
    for (let i = 0; i < 4; i++) for (let e = 0; e < 3; e++) if ((i + e) % 2) s.v(-w / 2 + ((i + 0.5) * w) / 4, e * H, d / 2 + 1.36, { rz: Math.atan2(w / 4, H) * (i % 2 ? 1 : -1) }, () => s.cil("metal", "#a9b0b4", 0.022, 0.022, Math.hypot(w / 4, H), 0, 0, 0, { seg: 8 }));
    s.v(1.6, H - 0.25, d / 2 + 0.9, Math.PI, () => chovek(s, { poza: "raboti", cv: A, pan: "#33424e", kosa: ZH })); s.v(-2.4, 2 * H - 0.25, d / 2 + 0.9, Math.PI + 0.3, () => chovek(s, { poza: "raboti", cv: A, pan: "#33424e", kosa: "#f4f4f0" })); s.v(0.5, 3 * H + 0.3, -0.4, 0.8, () => chovek(s, { cv: A, pan: "#33424e", kosa: ZH }));
  });
  // кулокранът
  s.v(-6.6, 0, -4.9, 0, () => { s.kutiya("beton", "#b9b6ad", 2.0, 0.5, 2.0); s.v(0, 0.5, 0, 0, () => ferma(s, 14.6, 0.9, ZH)); });
  const g = s.grupa(-6.6, 15.1, -4.9, (q) => { q.cil("boya", "#40474d", 0.6, 0.6, 0.3); q.kutiya("boya", "#f2f1ec", 0.95, 1.1, 1.0, 0.75, -0.15, 0.6, { b: 0.05 }); q.kutiya("lak", "#38505d", 0.04, 0.6, 0.85, 1.22, 0.25, 0.6); q.v(0, 0.3, 0, 0, () => ferma(q, 2.2, 0.7, ZH)); q.v(0.3, 0.55, 0, { rz: -Math.PI / 2 }, () => ferma(q, 10.2, 0.65, ZH)); q.v(-0.3, 0.55, 0, { rz: Math.PI / 2 }, () => ferma(q, 3.4, 0.65, ZH)); q.kutiya("beton", "#aeaaa0", 1.0, 1.3, 0.9, -3.2, -0.5, 0); q.traba("metal", "#50585d", [[0, 2.4, 0], [7.5, 0.95, 0]], 0.03); q.traba("metal", "#50585d", [[0, 2.4, 0], [-3.3, 0.95, 0]], 0.03); q.kutiya("boya", "#40474d", 0.6, 0.18, 0.7, 7.2, 0.05, 0); for (const z of [-0.12, 0.12]) q.cil("metal", "#40474d", 0.014, 0.014, 2.6, 7.2, -2.5, z, { seg: 6 }); q.kutiya("boya", A, 0.3, 0.3, 0.3, 7.2, -2.75, 0); for (let i = 0; i < 3; i++) q.kutiya("tukla", "#c06a4c", 1.3, 0.24, 0.8, 7.2, -3.75 + i * 0.25, 0); q.traba("metal", "#50585d", [[6.6, -3.0, 0], [7.2, -2.7, 0], [7.8, -3.0, 0]], 0.02); });
  s.dvizhi((t) => { g.rotation.y = -0.42 + Math.sin(t * 0.22) * 0.22; });
  s.v(5.4, 0, 2.6, Math.PI / 2 + 0.5, () => { s.v(0, 0, 0, 0, () => kamion(s, A, { L: 3.6, vid: "samosval", karos: "#b9612a" })); });
  s.v(-4.9, 0, 4.4, 0.25, () => { s.v(0, 3.3, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "График на обекта", koloni: [{ ime: "Днес", karti: ["Зидария", "Доставка"] }, { ime: "Протоколи", karti: ["Акт", "Снимки"] }, { ime: "Срокове", karti: ["Проверка"] }] }), 4.0)); for (const x of [-1.5, 1.5]) { s.kutiya("boya", "#2a2e32", 0.12, 3.4, 0.09, x, 0, -0.05); s.kutiya("boya", "#2a2e32", 0.14, 0.06, 1.2, x, 0, 0); } });
  s.v(-1.9, 0, 4.7, 0.3, () => { s.v(0, 0, 0, 0, () => chovek(s, { poza: "telefon", cv: "#3c5a72", pan: "#2a3036", kosa: "#f4f4f0" })); }); s.v(-1.1, 0, 4.9, -0.8, () => chovek(s, { poza: "raboti", cv: A, pan: "#33424e", kosa: ZH }));
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) s.kutiya("tukla", "#c06a4c", 1.1, 0.24, 0.8, 0.9 + i * 1.3, k * 0.25, 4.9, { ry: 0.03 * i }); s.sfera("mat", "#d3bd8f", 1.1, 6.6, 0, -4.4, 0.6, 14);
  for (const [x, z] of [[-7.3, 5.8], [-2.8, 5.9], [2.0, 6.0], [7.4, 5.8]]) konus(s, x, z);
  return { etiketi: [{ t: "Обектът", p: [-0.6, 9.4, 0.8] }, { t: "График", p: [-4.9, 3.6, 4.4] }, { t: "Доставка", p: [5.4, 3.7, 2.6] }], fokus: [-3.0, 2.4, 3.0], ygal: [30, 22] };
}
