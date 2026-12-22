/* Логистика: камион на рампата, склад, мотокар и карта на маршрута. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { karta, tabela } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { kamion, motokar } from "../detayli/koli";
import { paleKashoni, kashon } from "../detayli/stoka";
import { ekranStena } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";

export function konus(s: Stroitel, x: number, z: number) {
  s.v(x, 0, z, 0, () => { s.kutiya("mat", "#2a2d30", 0.36, 0.04, 0.36); s.strug("boya", "#e8682a", [[0.14, 0.04], [0.03, 0.66], [0.001, 0.66]]); s.strug("boya", "#f6f4ef", [[0.114, 0.2], [0.084, 0.36]]); });
}

export default function transport(s: Stroitel): Scena {
  const W = 14, D = 12.4, A = "#1f6fb5", z0 = -D / 2 + 2.6;
  postament(s, W, D, "asfalt", "#8d9296");
  s.v(-W / 2, 0, z0, 0, () => { // стената с двете рампи
    stena(s, W, 4.6, { t: 0.3, cv: "#e9e6df", perv: false, otvori: [1.4, 6.4].map((x) => ({ x, w: 3.0, y: 1.1, h: 2.9, vid: "otvor" as const })) });
    for (const x of [2.9, 7.9]) {
      for (const [dx, w, y, h] of [[-1.62, 0.34, 1.0, 3.1], [1.62, 0.34, 1.0, 3.1], [0, 3.58, 4.0, 0.42]]) s.kutiya("mat", "#24282b", w, h, 0.3, x + dx, y, 0.15, { b: 0.05 });
      for (const dx of [-1, 1]) s.kutiya("mat", "#e4b32c", 0.24, 0.5, 0.2, x + dx, 0.5, 0.1, { b: 0.04 });
    }
    s.kutiya("lak", A, W, 0.14, 0.05, W / 2, 4.44, 0.03);
    ["1", "2"].forEach((n, i) => s.risunka(tabela(n, A, "#fff", 192, 192), 0.6, 0.6, 5.35 + i * 4.95, 3.2, 0.012, {}, false));
  });
  s.kutiya("beton", "#c9c6bf", W, 1.1, 2.3, 0, 0, -D / 2 + 1.15, { b: 0.01 }); // подът на склада
  for (const [x, r] of [[-5.6, 3], [2.6, 4], [4.0, 3], [5.4, 3]]) s.v(x, 1.1, -D / 2 + 1.0, Math.PI / 2, () => paleKashoni(s, r));
  s.v(-1.6, 1.1, -D / 2 + 1.25, 0, () => { motokar(s, "#e9a92c", 0.16); s.v(1.0, 0.2, 0, 0, () => paleKashoni(s, 2)); });
  s.v(-4.1, 0, -0.55, -Math.PI / 2, () => kamion(s, A, { L: 5.4, tabela: tabela("ЛОГИСТИКА", "#f3f2ee", A) }));
  for (const x of [-6.0, -2.2, 0.0, 2.9]) s.kutiya("boya", "#f4f1e6", 0.12, 0.006, 5.2, x, 0, 0.9);
  const k = s.grupa(4.9, 0, 0.7, (q) => { q.v(0, 0, 0, -Math.PI / 2, () => kamion(q, "#e7e4dc", { L: 4.2, karos: A, tabela: tabela("НА ПЪТ", A) })); });
  s.dvizhi((t) => { k.position.z = Math.sin(t * 0.35) * 0.35; });
  s.v(0.95, 0, 3.4, 0.4, () => { s.v(0, 2.85, 0, 0, () => ekranStena(s, karta({ akc: A, naslov: "Маршрутът на живо" }), 2.7)); for (const x of [-1.1, 1.1]) { s.kutiya("boya", "#2a2e32", 0.09, 2.9, 0.07, x, 0, -0.02); s.kutiya("boya", "#2a2e32", 0.1, 0.06, 0.9, x, 0, 0); } });
  s.v(-1.0, 0, 3.9, 0.9, () => chovek(s, { poza: "raboti", cv: "#e98b1f", pan: "#2f4152" }));
  s.v(-1.05, 0, 0.3, 0.4, () => paleKashoni(s, 2)); kashon(s, 0.5, 0.4, 0.4, 0.35, 0, 0.3, 0.3);
  konus(s, 6.5, 5.6); konus(s, -6.5, 5.6); konus(s, -6.5, 4.6);
  return { etiketi: [{ t: "Рампа", p: [-4.1, 4.2, -3.4] }, { t: "Маршрут", p: [0.95, 2.95, 3.4] }, { t: "Камион на път", p: [4.9, 3.75, 0.7] }], fokus: [0.9, 1.8, 2.2], ygal: [36, 29] };
}
