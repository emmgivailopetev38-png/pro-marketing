/* Данните за конкурентите: от konkurenti.json (проверено на 16.12.2026).
   Google рейтингите на конкурентите не са намерени, затова такава колона няма.
   „Да“ / „Не“ / „Частично“ / „?“ (не е намерено) са по прегледа на сайтовете им. */

export type Da = "da" | "ne" | "chast" | "nn"; // nn = не намерихме на сайта

export type Konkurent = {
  slug: string;
  ime: string;
  url: string;
  kade: string;
  online: Da;
  dostavkaBg: Da;
  otzivi: Da;
  paketi: Da;
  promo: Da;
  abonament: Da;
  sek: number;
  silno: string;
};

export const MARKOV: Konkurent = {
  slug: "markov",
  ime: "Марков 1991 (сега)",
  url: "https://markov1991.com/bg",
  kade: "Студено буче, обл. Монтана",
  online: "da",
  dostavkaBg: "da",
  otzivi: "ne",
  paketi: "ne",
  promo: "ne",
  abonament: "ne",
  sek: 0.47,
  silno: "Онлайн магазин с Еконт и Спиди, ишлеме, каравани и пекарна.",
};

export const KONKURENTI: Konkurent[] = [
  { slug: "bozmov", ime: "Бозмов", url: "https://bozmov.com/", kade: "Русе, обекти и в Монтана и Враца", online: "da", dostavkaBg: "ne", otzivi: "ne", paketi: "nn", promo: "nn", abonament: "ne", sek: 1, silno: "Най-силната регионална марка, с обекти в Монтана и Враца. Онлайн доставя само в Русе." },
  { slug: "nekov", ime: "Неков", url: "https://shop.nekov.bg/", kade: "Видин, Арчар, Лом, Враца", online: "ne", dostavkaBg: "nn", otzivi: "ne", paketi: "nn", promo: "da", abonament: "ne", sek: 7.1, silno: "Най-близо по място и продукти. Каталогът е без цени и без количка, има карта за точки." },
  { slug: "kolbasa100", ime: "100 Колбаса", url: "https://www.100kolbasa.com/", kade: "Стара Загора, само онлайн", online: "da", dostavkaBg: "da", otzivi: "da", paketi: "da", promo: "da", abonament: "nn", sek: 0.76, silno: "Единствените от 10-те с постоянни пакети: „Вземи 6“ с подарък вино и кутии за 49, 59 и 89 €." },
  { slug: "dospat", ime: "ДоспатМес", url: "https://dospatmes.com/", kade: "Доспат, Родопите", online: "chast", dostavkaBg: "da", otzivi: "ne", paketi: "nn", promo: "nn", abonament: "ne", sek: 0.23, silno: "Най-бързият сайт. Пише цена на кг и колко дни зрее всеки продукт." },
  { slug: "gospodin", ime: "Господин Месар", url: "https://mesarnica.bg/", kade: "София, Пловдив, Асеновград", online: "da", dostavkaBg: "ne", otzivi: "da", paketi: "nn", promo: "da", abonament: "ne", sek: 1.8, silno: "Прости стимули: −10 % при вземане от магазина и безплатна доставка над праг." },
  { slug: "popov", ime: "Попов", url: "https://www.meskom-popov.bg/", kade: "Пловдив", online: "da", dostavkaBg: "nn", otzivi: "da", paketi: "nn", promo: "da", abonament: "ne", sek: 1.3, silno: "Над 150 продукта, история, блог и периодични промоции." },
  { slug: "vivenda", ime: "ViVenda", url: "https://vivenda.bg/", kade: "София", online: "da", dostavkaBg: "chast", otzivi: "da", paketi: "chast", promo: "da", abonament: "nn", sek: 1.3, silno: "Звезди и брой отзиви на всеки продукт, сезонни кутии за Коледа." },
  { slug: "ritz", ime: "РИЦ", url: "https://ritzbg.com/", kade: "Стара Загора", online: "da", dostavkaBg: "da", otzivi: "ne", paketi: "nn", promo: "nn", abonament: "nn", sek: 1.1, silno: "Доставка до цяла България с ясна цена по тегло." },
  { slug: "butcher", ime: "Butcher", url: "https://butcher.bg/", kade: "София", online: "ne", dostavkaBg: "ne", otzivi: "ne", paketi: "ne", promo: "nn", abonament: "ne", sek: 0.54, silno: "Ясни условия: 7 € доставка и минимум 20,45 €. Поръчка по телефона." },
  { slug: "vashata", ime: "Вашата месарница", url: "https://vashatamesarnica.com/", kade: "София", online: "ne", dostavkaBg: "ne", otzivi: "ne", paketi: "nn", promo: "nn", abonament: "da", sek: 23.4, silno: "Абонамент за доставки и готвена храна. Сайтът зарежда за около 23 секунди." },
];

/** Цени за ориентир: само там, където продуктът и единицата са ясни. */
export const CENI: { produkt: string; redove: { ime: string; cena: string; belezhka?: string }[] }[] = [
  {
    produkt: "Свински врат, прясно месо, за 1 кг",
    redove: [
      { ime: "Марков 1991", cena: "5,20 €" },
      { ime: "Господин Месар", cena: "11,99 €", belezhka: "преизчислено от 23,45 лв." },
    ],
  },
  {
    produkt: "Шпек, за 1 кг",
    redove: [
      { ime: "Марков 1991", cena: "20,00 €", belezhka: "свински, деликатесен" },
      { ime: "ДоспатМес", cena: "13,50 €", belezhka: "телешки" },
    ],
  },
  {
    produkt: "Сушено месо, за 1 кг",
    redove: [
      { ime: "Марков 1991", cena: "40,00 €", belezhka: "сушен свински врат" },
      { ime: "ДоспатМес", cena: "35,00 €", belezhka: "телешка пастърма, зрее 60 дни" },
    ],
  },
];

export const SVETOVNI: { ime: string; url: string; darzhava: string; vzimame: string; kade: string }[] = [
  { ime: "ButcherBox", url: "https://www.butcherbox.com/", darzhava: "САЩ", vzimame: "Кутия всеки месец, която спираш, когато поискаш.", kade: "#kutii" },
  { ime: "Porter Road", url: "https://porterroad.com/", darzhava: "САЩ", vzimame: "„Направи си кутия сам“ и промо на седмицата.", kade: "#kutii" },
  { ime: "Snake River Farms", url: "https://snakeriverfarms.com/", darzhava: "САЩ", vzimame: "Кутии по цени и по повод: за скара, за подарък.", kade: "#kutii" },
  { ime: "Olympia Provisions", url: "https://www.olympiaprovisions.com/", darzhava: "САЩ", vzimame: "Малка кутия за проба, с която новият клиент опитва всичко.", kade: "#kutii" },
  { ime: "Crowd Cow", url: "https://www.crowdcow.com/", darzhava: "САЩ", vzimame: "Историята на мястото и хората зад месото.", kade: "#istoriya" },
  { ime: "The Ginger Pig", url: "https://thegingerpig.co.uk/", darzhava: "Великобритания", vzimame: "Подаръчни карти и кутиите на най-видното място.", kade: "#kutii" },
  { ime: "Edenmoor (Pipers Farm)", url: "https://www.edenmoor.com/", darzhava: "Великобритания", vzimame: "Тематични кутии за Коледа и барбекю.", kade: "#kutii" },
  { ime: "Joselito", url: "https://joselito.com/", darzhava: "Испания", vzimame: "Чат за въпроси направо на сайта.", kade: "#vitrina" },
];
