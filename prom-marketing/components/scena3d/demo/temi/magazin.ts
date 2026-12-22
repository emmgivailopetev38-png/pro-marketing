/* Магазин за добавки: стени с рафтове, остров, каса и екран с каналите. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, tabela, telefon } from "../osnova/ekrani";
import { staya, spotove } from "../detayli/arhitektura";
import { tezgyah } from "../detayli/mebeli";
import { ekranStena, kasa, totem } from "../detayli/tehnika";
import { raftStoka } from "../detayli/targovia";
import { chovek } from "../detayli/hora";
import { burkan, kashon } from "../detayli/stoka";

export default function magazin(s: Stroitel): Scena {
  const A = "#d9482b", C = ["#d9482b", "#22282c", "#e8b23a", "#2f6fa8", "#f0ede6", "#3a8f6a"];
  staya(s, { W: 6.2, D: 4.6, H: 2.9, pod: "plochki", podCv: "#d9dbda",
    zad: { cv: "#2b3136", perv: "#1b1f22", fn: () => { for (let i = 0; i < 3; i++) s.v(0.8 + i * 1.32, 0, 0.2, 0, () => raftStoka(s, 1.26, 2.1, 5, C, i + 1, "#c39461")); s.risunka(tabela("ДОБАВКИ И СПОРТ", "#2b3136", "#f4efe6", 1024, 128), 2.9, 0.36, 2.1, 2.5, 0.02, {}, false); s.kutiya("svetlo", "#ffb18f", 3.9, 0.02, 0.03, 2.1, 2.24, 0.3); s.v(5.15, 1.95, 0, 0, () => ekranStena(s, tablo({ akc: A, tamno: true, naslov: "Каналите", koloni: [{ ime: "Нови", karti: ["Клиент"] }, { ime: "Поръчки", karti: ["Пакет"] }, { ime: "Пак", karti: ["Повторна"] }] }), 1.7)); s.v(3.0, 2.8, 1.3, 0, () => spotove(s, 4.4, 7)); } },
    lyava: { cv: "#e5e2db", perv: "#1b1f22", otvori: [{ x: 0.35, w: 1.25, h: 2.25, vid: "vrata", cv: "#30373c", otvorena: 1.0 }], fn: () => { for (let i = 0; i < 2; i++) s.v(2.55 + i * 1.32, 0, 0.2, 0, () => raftStoka(s, 1.26, 2.1, 5, C, i + 5, "#c39461")); } } });
  s.v(1.9, 0, -0.95, 0, () => { tezgyah(s, 1.9, 0.62, 1.02, { cv: "#a87848", plot: "#efece6", led: "#ffb18f" }); s.v(0.45, 1.02, 0, Math.PI, () => kasa(s, tablo({ akc: A, naslov: "Каса", koloni: [{ ime: "Сметка", karti: ["Протеин", "Шейкър"] }] }))); burkan(s, 0.07, 0.24, A, -0.6, 1.02, 0.05); burkan(s, 0.055, 0.19, "#e8b23a", -0.42, 1.02, 0.12); });
  s.v(1.75, 0, -1.6, 0, () => chovek(s, { poza: "raboti", cv: "#22282c", pan: "#3a4248", kosa: "#2a1d15" })); s.v(1.45, 0, -0.05, Math.PI, () => chovek(s, { cv: "#5f86a0", pan: "#2b3136", kosa: "#6b4126" }));
  // островът с пирамида
  s.v(-0.75, 0, 0.7, 0, () => { s.kutiya("darvo", "#a87848", 1.4, 0.55, 0.95, 0, 0, 0, { b: 0.01 }); s.kutiya("boya", "#f0ede6", 1.46, 0.035, 1.0, 0, 0.55, 0); for (let r = 0; r < 3; r++) { const n = 4 - r; for (let i = 0; i < n; i++) for (let k = 0; k < Math.max(1, 3 - r); k++) burkan(s, 0.105, 0.27, r === 1 ? "#22282c" : A, (i - (n - 1) / 2) * 0.23, 0.585 + r * 0.272, (k - (Math.max(1, 3 - r) - 1) / 2) * 0.23, "#17191b"); } });
  s.v(-0.75, 0, 1.85, Math.PI + 0.3, () => chovek(s, { poza: "raboti", cv: "#d8cdb8", pan: "#3f5a6b", kosa: "#5b3420", dalga: true }));
  kashon(s, 0.5, 0.35, 0.4, 2.75, 0, 0.35, 0.2); kashon(s, 0.42, 0.3, 0.36, 2.72, 0.352, 0.36, -0.1);
  s.v(2.1, 0, 1.4, 0.5, () => totem(s, telefon({ akc: A, naslov: "Онлайн", izvestie: ["Нова поръчка", "Дойде от реклама"], redove: ["Google", "Социални мрежи", "Имейл до клиентите"], buton: "Виж канала" })));
  return { etiketi: [{ t: "Магазинът", p: [-2.9, 2.35, 0.4] }, { t: "Топ продукт", p: [-0.75, 1.55, 0.7] }, { t: "Нова поръчка", p: [2.1, 1.82, 1.4] }], fokus: [0.2, 1.0, 0.1] };
}
