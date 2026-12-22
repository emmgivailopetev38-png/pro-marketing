/* Контрол на достъпа: бариера, камера за номера, паркинг и сигнал до техника. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, tabela, telefon } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { ekranStena, totem } from "../detayli/tehnika";
import { lekaKola } from "../detayli/koli";
import { chovek } from "../detayli/hora";
import { hrast, darvo } from "../detayli/priroda";
import { bariera, lach } from "./ohrana";
import { ulichnaLampa } from "./obyavi";

export default function parking(s: Stroitel): Scena {
  const W = 14, D = 11, A = "#22758f";
  postament(s, W, D, "asfalt", "#8f9498"); s.kutiya("treva", "#8fb06b", W, 0.12, 0.9, 0, 0, -D / 2 + 0.45); s.kutiya("beton", "#d3cfc5", W, 0.14, 0.14, 0, 0, -D / 2 + 0.97);
  // места
  for (let i = 0; i < 6; i++) { const x = -5.9 + i * 2.55; s.kutiya("boya", "#f4f1e6", 0.1, 0.006, 4.4, x, 0, -2.25); } ["#dfe2e3", "#2f5d8f", null, "#b5443a", null].forEach((c, i) => { const x = -4.62 + i * 2.55; if (c) s.v(x, 0, -2.3, Math.PI / 2, () => lekaKola(s, c)); else { s.v(x, 0.004, -2.0, { rx: -Math.PI / 2 }, () => s.risunka(tabela("P", "#8f9498", "#f4f1e6", 192, 192), 1.3, 1.3, 0, 0, 0.002, {}, false)); } s.kutiya("svetlo", c ? "#e2574a" : "#3ecf86", 0.4, 0.05, 0.16, x, 0.14, -D / 2 + 0.95); s.kutiya("mat", "#e9b92c", 1.5, 0.1, 0.14, x, 0, -4.3); });
  // островът на входа
  s.v(1.6, 0, 2.7, 0, () => { s.kutiya("beton", "#d3cfc5", 0.95, 0.16, 4.2, 0, 0, 0, { b: 0.04 }); for (let i = 0; i < 6; i++) s.kutiya("boya", i % 2 ? "#e9b92c" : "#24282b", 0.97, 0.1, 0.18, 0, 0.03, 2.02 - i * 0.0 - i * 0.18);
    s.v(0, 0.16, 0.9, -Math.PI / 2, () => { s.kutiya("boya", A, 0.42, 1.35, 0.34, 0, 0, 0, { b: 0.05 }); s.kutiya("lak", "#14191c", 0.3, 0.24, 0.012, 0, 0.98, 0.172); s.kutiya("svetlo", "#9fe7ff", 0.26, 0.19, 0.004, 0, 1.005, 0.18); s.kutiya("mat", "#24282b", 0.2, 0.02, 0.01, 0, 0.82, 0.172); s.kutiya("mat", "#fbfaf6", 0.12, 0.008, 0.1, 0, 0.826, 0.2); s.cil("svetlo", "#3ecf86", 0.035, 0.035, 0.012, 0, 0.68, 0.17, { rx: Math.PI / 2 }); s.cil("mat", "#24282b", 0.05, 0.05, 0.01, 0, 0.5, 0.17, { rx: Math.PI / 2 }); });
    s.v(0, 0.16, -0.9, Math.PI, () => bariera(s, 3.5)); s.kutiya("boya", "#2a2e32", 0.1, 2.6, 0.1, 0, 0.16, -1.7); });
  lach(s, 1.6, 2.75, 1.05, -0.35, "#3fc6e8", 3.6); s.kutiya("boya", "#e9ebeb", 0.14, 0.92, 0.14, -2.0, 0, 1.55);
  s.v(-0.35, 0, 3.1, Math.PI / 2, () => { lekaKola(s, "#d9a23a"); }); s.risunka(tabela("P 0000", "#ffffff", "#1c2226", 512, 128), 0.62, 0.155, -0.35, 0.55, 0.98, { ry: Math.PI }, false);
  // пункт за плащане и екран
  s.v(4.9, 0, 1.4, -0.1, () => { s.kutiya("beton", "#d3cfc5", 2.9, 0.14, 2.2); s.kutiya("boya", "#e9ebeb", 2.3, 2.5, 0.1, 0, 0.14, -0.85); for (const x of [-1.1, 1.1]) s.kutiya("staklo", "#b9dbe4", 0.04, 2.2, 1.6, x, 0.24, -0.05); for (const x of [-1.1, 1.1]) s.kutiya("boya", "#2a2e32", 0.07, 2.5, 0.07, x, 0.14, 0.75); s.kutiya("boya", A, 2.7, 0.18, 2.1, 0, 2.64, -0.05, { b: 0.03 }); s.risunka(tabela("КАСА", A, "#fff", 512, 80), 1.0, 0.16, 0, 2.73, 1.002, {}, false); s.v(0, 1.75, -0.8, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Обекти", koloni: [{ ime: "Сигнал", karti: ["Бариера 2"] }, { ime: "Техник", karti: ["На път"] }, { ime: "Протокол", karti: ["Подписан"] }] }), 1.8)); s.kutiya("boya", "#4a5459", 0.6, 1.15, 0.4, -0.65, 0.14, -0.55, { b: 0.03 }); s.kutiya("svetlo", "#9fe7ff", 0.32, 0.22, 0.01, -0.65, 0.95, -0.345); s.v(0.5, 0.14, -0.1, Math.PI, () => chovek(s, { poza: "raboti", cv: A, pan: "#2c3338" })); });
  s.v(-4.7, 0, 3.0, 0.35, () => s.v(0, 0, 0, { s: 1.5 }, () => totem(s, telefon({ akc: A, naslov: "Сигнал", izvestie: ["При техника", "Обектът е отбелязан"], redove: ["Бариерата не вдига", "Снимка от мястото", "Протокол за подпис"], buton: "Приеми" })))); s.v(-3.2, 0, 3.6, 0.5, () => chovek(s, { poza: "telefon", cv: "#e98b1f", pan: "#33424e", kosa: "#2a1d15" }));
  s.v(-6.5, 0, 0.7, 0, () => ulichnaLampa(s, 4.2)); for (const x of [-6.0, -3.2, 0.6, 3.4, 6.2]) s.v(x, 0.12, -5.1, 0, () => (Math.round(x) % 2 ? hrast(s, 0.34, "#5f8757", Math.round(x + 12)) : darvo(s, 2.8, undefined, Math.round(x + 12))));
  return { etiketi: [{ t: "Разчетен номер", p: [-0.35, 1.75, 2.6] }, { t: "Свободни места", p: [0.5, 0.9, -2.2] }, { t: "Сигнал", p: [-4.7, 2.85, 3.0] }], fokus: [0.4, 1.0, 1.6], ygal: [27, 28] };
}
