/* Онлайн магазин: поръчка на екрана, опаковане и куриерът на вратата. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, tabela, telefon } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { ekranStena, laptop, totem, printer } from "../detayli/tehnika";
import { pakMasa, pratki, raftStoka } from "../detayli/targovia";
import { chovek } from "../detayli/hora";
import { kashon } from "../detayli/stoka";
import { van } from "../detayli/koli";

export default function shop(s: Stroitel): Scena {
  const W = 9.6, D = 6.0, H = 2.8, A = "#6a4fb3", C = ["#6a4fb3", "#e3a23b", "#e8e4da", "#3f8f7a", "#d46a4a", "#4d6f94"];
  postament(s, W, D, "asfalt", "#9ea2a4"); s.kutiya("parket", "#d2ab7d", 6.0, 0.05, D, -1.8, 0, 0, { b: 0.004 });
  s.v(-W / 2, 0.05, -D / 2, 0, () => { stena(s, 6.0, H, { cv: "#eeebf3" }); for (let i = 0; i < 2; i++) s.v(0.85 + i * 1.4, 0, 0.2, 0, () => raftStoka(s, 1.32, 2.15, 5, C, i + 2)); s.v(4.4, 1.85, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Поръчки", koloni: [{ ime: "Нови", karti: ["Поръчка 1", "Поръчка 2"] }, { ime: "Опаковани", karti: ["Поръчка 3"] }, { ime: "На път", karti: ["Поръчка 4"] }] }), 2.3)); });
  s.v(-W / 2, 0.05, D / 2, Math.PI / 2, () => { stena(s, D, H, { cv: "#e2deea" }); for (let i = 0; i < 2; i++) s.v(3.1 + i * 1.4, 0, 0.2, 0, () => raftStoka(s, 1.32, 2.15, 5, C, i + 6)); s.v(1.2, 0, 0, 0, () => s.risunka(tabela("ОНЛАЙН МАГАЗИН", A, "#fff"), 1.7, 0.32, 0.1, 1.9, 0.012, {}, false)); });
  s.v(-1.1, 0.05, -0.5, 0, () => { pakMasa(s, 2.2); s.v(-0.1, 0.92, 0, 0, () => { kashon(s, 0.42, 0.24, 0.32, 0, 0, 0, 0.1); for (const q of [-1, 1]) s.v(0, 0.24, q * 0.16, { ry: 0.1, rx: q * 0.7 }, () => s.kutiya("mat", "#d2a672", 0.42, 0.008, 0.15, 0, 0, q * 0.075)); }); s.v(-0.8, 0.92, 0.05, 0.25, () => laptop(s, tablo({ akc: A, naslov: "Поръчка", koloni: [{ ime: "Адрес", karti: ["Готов"] }, { ime: "Етикет", karti: ["Печат"] }] }), 0.38)); s.v(0.78, 0.92, 0.05, 0, () => s.v(0, 0, 0, { s: 0.7 }, () => printer(s))); });
  s.v(-1.1, 0.05, -1.3, 0, () => chovek(s, { poza: "raboti", cv: A, pan: "#363d44", kosa: "#5b3420", dalga: true }));
  s.v(-3.5, 0.05, 1.6, 0, () => pratki(s, 0, 0, 6)); pratki(s, 1.95, 0.1, 3);
  s.v(3.35, 0, 0.0, -Math.PI / 2, () => van(s, "#f4f2ec", { ivica: "#e3a23b", tabela: tabela("КУРИЕР", "#f4f2ec", "#c57f1c") }));
  s.v(1.1, 0.05, 1.05, 1.1, () => { chovek(s, { poza: "nosi", cv: "#e3a23b", pan: "#2f353b", kosa: "#2a1d15" }); kashon(s, 0.4, 0.28, 0.3, 0, 0.98, 0.36); });
  s.v(-0.8, 0.05, 2.0, 0.4, () => totem(s, telefon({ akc: A, naslov: "Магазинът", izvestie: ["Поръчката е приета", "Клиентът получи имейл"], redove: ["Наличността е обновена", "Етикетът е готов", "Куриерът е извикан"], buton: "Проследи" })));
  return { etiketi: [{ t: "Нова поръчка", p: [-0.8, 1.9, 2.0] }, { t: "Опаковане", p: [-1.1, 1.75, -0.6] }, { t: "Куриер", p: [3.35, 2.5, -0.4] }], fokus: [-0.6, 1.0, 0.5], ygal: [30, 28] };
}
