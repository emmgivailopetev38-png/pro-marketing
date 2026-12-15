// Каталогът: продуктите на марките от danni.ts (MARKI). Цените са примерни.
// Всеки ред е за класа Essential; „premium“ сочи по-скъпия артикул за Premium
// (друга марка, ако в категорията са две, или по-висока серия на същата марка).
// Кодове има само там, където са сигурни (Egger, Kronospan, Blum, артикулите от
// таблото STYLE 06). Без марка са редовете, за които няма назована марка:
// в системата марката я добавяш ти.

import type { Produkt, Vid } from "./danni";

const LIST = 5.796; // лист 2,80 × 2,07 м

const parket = (svetlo: string, osnova: string, tamno: string, grub = 0.62, daskaSh = 0.193, daskaD = 1.38): Vid => ({ tip: "parket", svetlo, osnova, tamno, daskaSh, daskaD, grub });
const plochka = (cvyat: string, cvyat2: string, fuga: string, sh: number, v: number, grub: number, zhilki?: string): Vid => ({ tip: "plochka", cvyat, cvyat2, fuga, sh, v, grub, zhilki });
const ploskost = (id: string, marka: "egger" | "kronospan", ime: string, kod: string | undefined, ot: number, d: number, vid: Vid, premium?: string): Produkt => ({ id, marka, ime, kod, edinica: "лист", cenaZa: "лист", ot, do: d, opakovka: LIST, vid, premium });
const plotP = (id: string, marka: "egger" | "kronospan" | undefined, ime: string, kod: string | undefined, ot: number, d: number, vid: Vid, premium?: string): Produkt => ({ id, marka, ime, kod, edinica: "л. м", cenaZa: "л. м", ot, do: d, vid, premium });
const lam = (id: string, ime: string, ot: number, d: number, vid: Vid, premium?: string, voda = false): Produkt => ({ id, marka: "kaindl", ime, edinica: "пакет", cenaZa: "кв. м", ot, do: d, opakovka: voda ? 2.16 : 2.22, vid, premium });
const boya = (id: string, marka: "leko" | "tikkurila", ime: string, ot: number, d: number, cvyat?: string, premium?: string, kod?: string): Produkt => ({ id, marka, ime, kod, edinica: "кутия 5 л", cenaZa: "л", ot, do: d, opakovka: 5, vid: cvyat ? { tip: "boya", cvyat } : undefined, premium });
const fayans = (id: string, ime: string, ot: number, d: number, razmer: { sh: number; v: number }, vid: Vid, premium?: string, kod?: string): Produkt => ({ id, marka: "keros", ime, kod, edinica: "кутия 1,44 кв. м", cenaZa: "кв. м", ot, do: d, opakovka: 1.44, razmer, vid, premium });
const bs = (id: string, ime: string, ot: number, d: number, premium?: string, vid?: Vid): Produkt => ({ id, marka: "banya-stil", ime, edinica: "бр.", cenaZa: "бр.", ot, do: d, premium, vid });
const vrata = (id: string, marka: "nov-stil" | "erkado", ime: string, ot: number, d: number, vid: Vid, premium?: string): Produkt => ({ id, marka, ime, edinica: "бр.", cenaZa: "бр.", ot, do: d, vid, premium });

const S30 = { sh: 0.3, v: 0.6 };
const S60 = { sh: 0.6, v: 0.6 };
const S120 = { sh: 0.6, v: 1.2 };

export const PRODUKTI: Produkt[] = [
  // ── плоскости: Kronospan (Essential) → Egger (Premium)
  ploskost("kron-0101", "kronospan", "ПДЧ 18 мм · Бяло", "0101 PE", 52.7, 65.88, { tip: "plosko", cvyat: "#efede6", grub: 0.6 }, "egger-w1000"),
  ploskost("egger-w1000", "egger", "ПДЧ 18 мм · Премиум бяло", "W1000 ST9", 58.4, 71.9, { tip: "plosko", cvyat: "#f1efe9", grub: 0.55 }),
  ploskost("kron-front-byalo", "kronospan", "Фронт 18 мм · Бяло мат", undefined, 61.2, 75.4, { tip: "plosko", cvyat: "#f0eee8", grub: 0.58 }, "egger-w1000"),
  ploskost("kron-front-zeleno", "kronospan", "Фронт 18 мм · Бледо зелено", undefined, 69.8, 85.9, { tip: "plosko", cvyat: "#a3b1a2", grub: 0.62 }, "egger-u636"),
  ploskost("egger-u636", "egger", "МДФ фронт · Фиордово зелено", "U636 ST9", 84.2, 103.6, { tip: "plosko", cvyat: "#9fae9f", grub: 0.62 }),
  ploskost("kron-front-grafit", "kronospan", "Фронт 18 мм · Графит мат", undefined, 96.4, 118.6, { tip: "plosko", cvyat: "#3d4043", grub: 0.6 }, "egger-u961"),
  ploskost("egger-u961", "egger", "МДФ фронт · Графит черен", "U961 ST2", 168.6, 207.38, { tip: "plosko", cvyat: "#3a3d40", grub: 0.58 }),
  ploskost("kron-oreh", "kronospan", "Декор · Орех тъмен", undefined, 92.5, 113.8, { tip: "dekor", osnova: "#71503a", tamno: "#4d3324", grub: 0.58 }, "egger-h3734"),
  ploskost("egger-h3734", "egger", "Декор · Орех Дижон натурален", "H3734 ST9", 148.6, 185.75, { tip: "dekor", osnova: "#6e4a31", tamno: "#4a2f1f", grub: 0.55 }),
  ploskost("kron-k001", "kronospan", "Декор · Дъб Крафт светъл", undefined, 79.8, 98.6, { tip: "dekor", osnova: "#d3b48b", tamno: "#ab8b63", grub: 0.62 }, "egger-h3303"),
  ploskost("egger-h3303", "egger", "Декор · Дъб Хамилтън натурален", "H3303 ST10", 86.9, 107.3, { tip: "dekor", osnova: "#cfae84", tamno: "#a8855e", grub: 0.6 }),
  ploskost("kron-k001-c", "kronospan", "Декор · Дъб Крафт светъл", undefined, 79.8, 98.6, { tip: "dekor", osnova: "#d3b48b", tamno: "#ab8b63", grub: 0.62 }, "egger-h1334"),
  ploskost("egger-h1334", "egger", "Декор · Дъб Сорано натур", "H1334 ST9", 118.4, 145.2, { tip: "dekor", osnova: "#c29c70", tamno: "#9a764f", grub: 0.6 }),
  ploskost("kron-k003", "kronospan", "Фронт · Silk Beige", "K003 PH", 74.6, 91.8, { tip: "plosko", cvyat: "#ddd0bd", grub: 0.6 }, "egger-u113"),
  ploskost("egger-u113", "egger", "Фронт · Cotton Beige", "U113 ST9", 96.3, 118.4, { tip: "plosko", cvyat: "#d9cbb6", grub: 0.58 }),
  // ── плотове 38 мм
  plotP("kron-plot-bal", "kronospan", "Плот 38 мм · Мрамор бял", undefined, 34.8, 43.5, { tip: "kamak", osnova: "#ebe9e5", zhilki: "#bdbcb9", grub: 0.38 }, "egger-f204"),
  plotP("egger-f204", "egger", "Плот 38 мм · Мрамор Карара бял", "F204 ST75", 43.6, 54.5, { tip: "kamak", osnova: "#eceae6", zhilki: "#b9b8b5", grub: 0.35 }),
  plotP("kron-plot-antracit", "kronospan", "Плот 38 мм · Камък антрацит", undefined, 52.4, 64.9, { tip: "kamak", osnova: "#3d3e40", zhilki: "#717174", grub: 0.32 }, "egger-f244"),
  plotP("egger-f244", "egger", "Плот 38 мм · Мрамор Кандела антрацит", "F244 ST76", 88.7, 106.44, { tip: "kamak", osnova: "#3b3c3e", zhilki: "#77777a", grub: 0.3 }),
  plotP("kron-plot-travertin", "kronospan", "Плот 38 мм · Травертин бежов", undefined, 47.2, 58.6, { tip: "kamak", osnova: "#dcccb4", zhilki: "#c3b096", grub: 0.4 }, "plot-kamak-travertin"),
  plotP("plot-kamak-travertin", undefined, "Плот технически камък · Travertino Beige мат", undefined, 214, 268, { tip: "kamak", osnova: "#d9c8ae", zhilki: "#bfa98c", grub: 0.42 }),
  // ── под: Kaindl, по-висока серия за Premium; „водоустойчив“ е за дом с куче
  lam("kaindl-a", "Ламинат 8 мм AC4 · Дъб светъл", 15.8, 19.2, parket("#e2c9a2", "#d1b285", "#b8966a"), "kaindl-a-p"),
  lam("kaindl-a-p", "Ламинат 10 мм AC5 · Дъб светъл", 24.6, 29.9, parket("#e4cca6", "#d3b489", "#b9986c", 0.6, 0.243, 1.38)),
  lam("kaindl-a-v", "Ламинат водоустойчив 8 мм AC5 · Дъб светъл", 22.9, 27.8, parket("#dfc7a3", "#cdb08a", "#b3956f", 0.7, 0.228, 1.22), "kaindl-a-vp", true),
  lam("kaindl-a-vp", "Ламинат водоустойчив 12 мм AC6 · Дъб светъл", 33.4, 40.6, parket("#e0c8a4", "#ceb18b", "#b49670", 0.68, 0.243, 1.38), undefined, true),
  lam("kaindl-b", "Ламинат 8 мм AC4 · Орех тъмен", 18.9, 22.9, parket("#8a6447", "#6f4d35", "#553826", 0.58), "kaindl-b-p"),
  lam("kaindl-b-p", "Ламинат 10 мм AC5 · Орех тъмен", 29.8, 36.2, parket("#8c6649", "#714f37", "#573a28", 0.56, 0.243, 1.38)),
  lam("kaindl-b-v", "Ламинат водоустойчив 8 мм AC5 · Орех тъмен", 25.7, 31.2, parket("#856148", "#6a4b35", "#503627", 0.66, 0.228, 1.22), "kaindl-b-vp", true),
  lam("kaindl-b-vp", "Ламинат водоустойчив 12 мм AC6 · Орех тъмен", 37.9, 46.1, parket("#87634a", "#6c4d37", "#523829", 0.64, 0.243, 1.38), undefined, true),
  lam("kaindl-c", "Ламинат 8 мм AC4 · Дъб натурален", 17.2, 20.9, parket("#d4ab79", "#bd915f", "#9b7148", 0.6), "kaindl-c-p"),
  lam("kaindl-c-p", "Ламинат 10 мм AC5 · Дъб натурален", 27.1, 32.9, parket("#d6ad7b", "#bf9361", "#9d734a", 0.58, 0.243, 1.38)),
  lam("kaindl-c-v", "Ламинат водоустойчив 8 мм AC5 · Дъб натурален", 24.3, 29.5, parket("#d0a877", "#b98f60", "#977049", 0.68, 0.228, 1.22), "kaindl-c-vp", true),
  lam("kaindl-c-vp", "Ламинат водоустойчив 12 мм AC6 · Дъб натурален", 35.6, 43.2, parket("#d2aa79", "#bb9162", "#99724b", 0.66, 0.243, 1.38), undefined, true),
  { id: "podlozhka", ime: "Подложка 2 мм", edinica: "ролка 15 кв. м", cenaZa: "кв. м", ot: 2.35, do: 2.89, opakovka: 15 },
  { id: "pervaz", ime: "Перваз МДФ бял 58 мм · лайсна 2,40 м", edinica: "лайсна 2,40 м", cenaZa: "л. м", ot: 3.85, do: 4.58, opakovka: 2.4 },
  // ── бои: Леко (Essential) → Tikkurila (Premium)
  boya("leko-grund", "leko", "Грунд дълбокопроникващ", 2.18, 2.69, undefined, "tik-grund"),
  boya("tik-grund", "tikkurila", "Грунд дълбокопроникващ", 3.46, 4.24),
  boya("leko-tavan", "leko", "Латекс за таван · Бяло", 3.12, 3.84, "#f6f5f1", "tik-tavan"),
  boya("tik-tavan", "tikkurila", "Латекс за таван · Бяло мат", 5.24, 6.38, "#f7f6f2"),
  boya("leko-a-stena", "leko", "Латекс мат · Топло бяло", 3.86, 4.68, "#f1ede4", "tik-a-stena"),
  boya("tik-a-stena", "tikkurila", "Латекс мат · Топло бяло", 6.42, 7.84, "#f2eee5"),
  boya("leko-a-akcent", "leko", "Латекс мат · Бледо зелено", 4.95, 6.02, "#b7c2ae", "tik-a-akcent"),
  boya("tik-a-akcent", "tikkurila", "Латекс мат · Бледо зелено", 8.18, 9.96, "#b5c1ad"),
  boya("leko-b-stena", "leko", "Латекс мат · Пясъчно сиво", 4.12, 5.02, "#dcd7cf", "tik-b-stena"),
  boya("tik-b-stena", "tikkurila", "Латекс мат · Пясъчно сиво", 7.06, 8.62, "#dbd6ce"),
  boya("leko-c-stena", "leko", "Латекс мат · Пясъчен", 4.08, 4.96, "#e7dccb", "tik-y487"),
  boya("tik-y487", "tikkurila", "Латекс мат · Пясъчен бряг (Symphony)", 7.12, 8.7, "#e5d8c4", undefined, "Y487"),
  // ── стената зад леглото: тапет Toni Bart, ламперия JAF Bulgaria
  { id: "tapet-mazilka", marka: "toni-bart", ime: "Тапет · Ефект мазилка, бежов", edinica: "ролка 0,53 × 10,05 м", cenaZa: "ролка", ot: 23.6, do: 28.9, vid: { tip: "boya", cvyat: "#ddd0bc" }, premium: "tapet-tb3907" },
  { id: "tapet-tb3907", marka: "toni-bart", ime: "Тапет Natural Plaster", kod: "TB3907-02", edinica: "ролка 0,53 × 10,05 м", cenaZa: "ролка", ot: 46.8, do: 57.4, vid: { tip: "boya", cvyat: "#d9cbb4" } },
  { id: "jaf-lamperia", marka: "jaf", ime: "Ламперия масив · Тониран орех, 12 × 260 см", edinica: "бр.", cenaZa: "бр.", ot: 8.9, do: 10.9, vid: { tip: "lamperia", osnova: "#7a5a40", tamno: "#553c29", sh: 0.12 }, premium: "jaf-lamperia-dab" },
  { id: "jaf-lamperia-dab", marka: "jaf", ime: "Ламперия дъб масив · Тъмен орех, 12 × 260 см", edinica: "бр.", cenaZa: "бр.", ot: 18.6, do: 22.8, vid: { tip: "lamperia", osnova: "#6f4e36", tamno: "#4b3223", sh: 0.12 } },
  // ── плочки: Keros, по-голям формат за Premium
  fayans("keros-a-stena", "Фаянс 30 × 60 · Бял мат", 15.9, 19.4, S30, plochka("#f2f0eb", "#e9e6df", "#d9d5cc", 0.3, 0.6, 0.42), "keros-a-stena-p"),
  fayans("keros-a-stena-p", "Гранитогрес 60 × 120 · Бял мат", 34.2, 41.6, S120, plochka("#f1efea", "#e8e5de", "#d8d4cb", 0.6, 1.2, 0.4)),
  fayans("keros-a-pod", "Гранитогрес 60 × 60 · Светлосив", 19.8, 24.2, S60, plochka("#cfcbc3", "#c4bfb6", "#b5b0a7", 0.6, 0.6, 0.6), "keros-a-pod-p"),
  fayans("keros-a-pod-p", "Гранитогрес 60 × 120 · Светлосив", 36.4, 44.3, S120, plochka("#d0ccc4", "#c5c0b7", "#b6b1a8", 0.6, 1.2, 0.58)),
  fayans("keros-b-stena", "Фаянс 30 × 60 · Графит мат", 27.6, 33.5, S30, plochka("#4b4e52", "#43464a", "#5c5f62", 0.3, 0.6, 0.55), "keros-b-stena-p"),
  fayans("keros-b-stena-p", "Гранитогрес 60 × 120 · Графит", 44.8, 54.6, S120, plochka("#4d5054", "#45484c", "#5e6164", 0.6, 1.2, 0.52)),
  fayans("keros-b-pod", "Гранитогрес 60 × 60 · Мрамор бял мат", 29.4, 35.8, S60, plochka("#e8e5df", "#dfdbd3", "#c9c4bb", 0.6, 0.6, 0.45, "#b8b2a6"), "keros-b-pod-p"),
  fayans("keros-b-pod-p", "Гранитогрес 60 × 120 · Мрамор бял мат", 48.6, 59.2, S120, plochka("#ebe8e2", "#e2ded6", "#ccc7be", 0.6, 1.2, 0.4, "#bcb6aa")),
  fayans("keros-c-stena", "Фаянс 30 × 60 · Травертин крем", 21.4, 26.1, S30, plochka("#e6dccb", "#ddd1bd", "#cdbfa8", 0.3, 0.6, 0.5), "keros-c-stena-p"),
  fayans("keros-c-stena-p", "Гранитогрес 60 × 120 · Nature Travertino Cream", 46.2, 56.4, S120, plochka("#e4d8c4", "#dacdb6", "#cbbca4", 0.6, 1.2, 0.48), undefined),
  fayans("keros-c-pod", "Гранитогрес 60 × 60 · Пясъчен", 22.8, 27.9, S60, plochka("#d8c8b0", "#cfbea5", "#c0ae94", 0.6, 0.6, 0.62), "keros-c-pod-p"),
  fayans("keros-c-pod-p", "Гранитогрес 60 × 60 · Eterna Sand Matte", 34.9, 42.6, S60, plochka("#d6c5ab", "#ccbaa0", "#bdab90", 0.6, 0.6, 0.6)),
  // ── лепило, фуга, хидроизолация (без марка)
  { id: "lepilo", ime: "Лепило за плочки C2TE · 25 кг", edinica: "чувал 25 кг", cenaZa: "кг", ot: 0.61, do: 0.74, opakovka: 25 },
  { id: "fuga", ime: "Фуга за плочки · 2 кг", edinica: "торба 2 кг", cenaZa: "кг", ot: 3.86, do: 4.71, opakovka: 2 },
  { id: "hidro", ime: "Хидроизолация еластична · 14 кг", edinica: "кофа 14 кг", cenaZa: "кг", ot: 2.94, do: 3.58, opakovka: 14 },
  // ── баня: Баня Стил, по-висока серия за Premium
  bs("bs-wc", "Стенна тоалетна без ринг · 36 × 54 см", 142.6, 176.8, "bs-wc-p", { tip: "keramika", cvyat: "#f7f7f4" }),
  bs("bs-wc-p", "Конзолна тоалетна без ринг, скрито закрепване · 36 × 54 см", 248.4, 306.2, undefined, { tip: "keramika", cvyat: "#f8f8f5" }),
  bs("bs-ramka", "Структура за вграждане с бутон, хром", 164.8, 204.3, "bs-ramka-p"),
  bs("bs-ramka-p", "Структура за вграждане с плосък бутон, хром мат", 248.6, 309.4),
  bs("bs-ramka-mesing", "Структура за вграждане с бутон, месинг мат", 198.5, 246.9, "bs-ramka-mesing-p"),
  bs("bs-ramka-mesing-p", "Структура за вграждане с плосък бутон, месинг четкан", 286.7, 356.2),
  bs("bs-mivka-80", "Мивка 80 × 46 см с шкаф", 256.4, 318.7, "bs-mivka-80-p"),
  bs("bs-mivka-80-p", "Мивка 80 × 46 см с окачен шкаф, фурнир", 468.2, 579.6),
  bs("bs-mivka-60", "Мивка 60 × 46 см с шкаф", 189.6, 234.2, "bs-mivka-60-p"),
  bs("bs-mivka-60-p", "Мивка 60 × 46 см с окачен шкаф, фурнир", 362.8, 448.6),
  bs("bs-mivka-50", "Мивка 50 × 40 см с шкаф", 142.3, 176.4, "bs-mivka-50-p"),
  bs("bs-mivka-50-p", "Мивка 50 × 40 см с окачен шкаф, фурнир", 274.6, 339.8),
  bs("bs-mivka-40", "Мивка за ръце 40 × 30 см", 96.4, 119.2, "bs-mivka-40-p"),
  bs("bs-mivka-40-p", "Мивка за ръце 40 × 30 см, технически камък", 168.2, 208.4),
  bs("bs-ogledalo-60", "Огледало с LED 60 × 80 см", 84.6, 104.2, "bs-ogledalo-60-p"),
  bs("bs-ogledalo-60-p", "Огледало с топъл LED и отопление 60 × 80 см", 164.2, 202.8),
  bs("bs-ogledalo-50", "Огледало с LED 50 × 70 см", 71.8, 88.6, "bs-ogledalo-50-p"),
  bs("bs-ogledalo-50-p", "Огледало с топъл LED и отопление 50 × 70 см", 142.6, 176.4),
  bs("bs-korito-120", "Ниско корито 120 × 90 см", 152.4, 188.6, "bs-korito-120-p"),
  bs("bs-korito-120-p", "Корито от минерален камък 120 × 90 см", 312.8, 386.4),
  bs("bs-korito-90", "Ниско корито 90 × 90 см", 104.6, 129.4, "bs-korito-90-p"),
  bs("bs-korito-90-p", "Корито от минерален камък 90 × 90 см", 238.4, 294.6),
  bs("bs-staklo-90", "Стъклен параван 8 мм · 90 см", 214.6, 265.8, "bs-staklo-90-p"),
  bs("bs-staklo-90-p", "Стъклен параван 8 мм, прозрачно стъкло без зеленина · 90 см", 342.8, 424.6),
  bs("bs-staklo-70", "Стъклен параван 8 мм · 70 см", 172.4, 213.6, "bs-staklo-70-p"),
  bs("bs-staklo-70-p", "Стъклен параван 8 мм, прозрачно стъкло без зеленина · 70 см", 276.4, 342.2),
  bs("bs-a-mivka", "Смесител за мивка · хром", 72.6, 89.8, "bs-a-mivka-p", { tip: "metal", cvyat: "#d6d8da", grub: 0.12 }),
  bs("bs-a-mivka-p", "Смесител за мивка, висок · хром", 168.4, 208.2, undefined, { tip: "metal", cvyat: "#d8dadc", grub: 0.1 }),
  bs("bs-a-dush", "Душ система с дъждовна глава · хром", 248.6, 307.4, "bs-a-dush-p"),
  bs("bs-a-dush-p", "Душ система за вграждане, термостат · хром", 486.2, 601.4),
  bs("bs-b-mivka", "Смесител за мивка · месинг мат", 148.2, 183.4, "bs-b-mivka-p", { tip: "metal", cvyat: "#c2a274", grub: 0.38 }),
  bs("bs-b-mivka-p", "Смесител за мивка, стенен · месинг мат", 286.4, 354.2, undefined, { tip: "metal", cvyat: "#c4a476", grub: 0.36 }),
  bs("bs-b-dush", "Душ система с дъждовна глава · месинг мат", 412.6, 510.4, "bs-b-dush-p"),
  bs("bs-b-dush-p", "Душ система за вграждане, термостат · месинг мат", 712.8, 881.6),
  bs("bs-c-mivka", "Смесител за мивка · топъл месинг четкан", 142.8, 176.6, "bs-c-mivka-p", { tip: "metal", cvyat: "#bf946c", grub: 0.4 }),
  bs("bs-c-mivka-p", "Смесител за мивка, висок · топъл месинг четкан", 274.2, 339.2, undefined, { tip: "metal", cvyat: "#c0966e", grub: 0.38 }),
  bs("bs-c-dush", "Душ система с дъждовна глава · топъл месинг четкан", 398.4, 492.8, "bs-c-dush-p"),
  bs("bs-c-dush-p", "Душ система за вграждане, термостат · топъл месинг четкан", 694.6, 859.2),
  // ── кухненска мивка и смесител (без марка)
  { id: "kuhnya-mivka", ime: "Кухненска мивка · гранит", edinica: "бр.", cenaZa: "бр.", ot: 148.6, do: 184.2, premium: "kuhnya-mivka-p" },
  { id: "kuhnya-mivka-p", ime: "Кухненска мивка · гранит, под плота", edinica: "бр.", cenaZa: "бр.", ot: 246.8, do: 305.4 },
  { id: "kuhnya-a", ime: "Кухненски смесител · хром", edinica: "бр.", cenaZa: "бр.", ot: 96.4, do: 119.2, premium: "kuhnya-a-p" },
  { id: "kuhnya-a-p", ime: "Кухненски смесител с изтеглящ душ · хром", edinica: "бр.", cenaZa: "бр.", ot: 182.6, do: 225.8 },
  { id: "kuhnya-b", ime: "Кухненски смесител · месинг мат", edinica: "бр.", cenaZa: "бр.", ot: 168.2, do: 208.4, premium: "kuhnya-b-p" },
  { id: "kuhnya-b-p", ime: "Кухненски смесител с изтеглящ душ · месинг мат", edinica: "бр.", cenaZa: "бр.", ot: 298.6, do: 369.4 },
  { id: "kuhnya-c", ime: "Кухненски смесител · топъл месинг четкан", edinica: "бр.", cenaZa: "бр.", ot: 164.8, do: 203.6, premium: "kuhnya-c-p" },
  { id: "kuhnya-c-p", ime: "Кухненски смесител с изтеглящ душ · топъл месинг четкан", edinica: "бр.", cenaZa: "бр.", ot: 292.4, do: 361.8 },
  // ── механизми: Балкан Юг (Essential) → Blum (Premium)
  { id: "by-panta", marka: "balkan-yug", ime: "Панта с плавно затваряне", edinica: "бр.", cenaZa: "бр.", ot: 2.4, do: 2.98, premium: "blum-panta" },
  { id: "blum-panta", marka: "blum", ime: "Панта Clip top Blumotion", kod: "71B3590", edinica: "бр.", cenaZa: "бр.", ot: 6.85, do: 8.56 },
  { id: "by-chekmedzhe", marka: "balkan-yug", ime: "Чекмедже с плавно затваряне, комплект", edinica: "комплект", cenaZa: "комплект", ot: 24.6, do: 30.4, premium: "blum-legrabox" },
  { id: "blum-legrabox", marka: "blum", ime: "Чекмедже Legrabox Pure, комплект", edinica: "комплект", cenaZa: "комплект", ot: 58.4, do: 70.66 },
  // ── интериорни врати: Нов Стил (Essential) → Erkado (Premium)
  vrata("ns-a", "nov-stil", "Врата с каса · Бяло", 164.2, 203.4, { tip: "plosko", cvyat: "#f2f0ea", grub: 0.5 }, "erk-a"),
  vrata("erk-a", "erkado", "Врата с каса и скрити панти · Бяло мат", 286.4, 354.2, { tip: "plosko", cvyat: "#f3f1eb", grub: 0.48 }),
  vrata("ns-b", "nov-stil", "Врата с каса · Орех", 212.6, 263.4, { tip: "dekor", osnova: "#6e4a31", tamno: "#4a2f1f", grub: 0.5 }, "erk-b"),
  vrata("erk-b", "erkado", "Врата с каса и скрити панти · Орех", 368.4, 455.6, { tip: "dekor", osnova: "#6a472f", tamno: "#462d1d", grub: 0.48 }),
  vrata("ns-c", "nov-stil", "Врата с каса · Кашмир", 186.4, 230.8, { tip: "plosko", cvyat: "#d8ccbb", grub: 0.5 }, "erk-linea"),
  vrata("erk-linea", "erkado", "Врата Linea 1 с каса · Кашмир", 324.6, 401.8, { tip: "plosko", cvyat: "#d6c9b7", grub: 0.48 }),
];
