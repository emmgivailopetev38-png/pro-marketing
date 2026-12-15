// Трите варианта. Всеки носи името на най-близкия стил от таблата, които прати
// Илиян (обзорът с 8 стила). Продуктите са за Essential; Premium идва от
// „premium“ в каталога. „Organic Modern“ е сглобен по таблото му STYLE 06.

export type VariantId = "A" | "B" | "C";

export type Variant = {
  id: VariantId;
  ime: string; // името на стила от таблата
  stil: string; // кратко: цветовете и материалите
  tablo?: string; // „STYLE 06“, ако е сглобен по негово табло
  podDarvo: string;
  podVinil: string; // водоустойчивият ламинат при куче
  boyaStena: string;
  akcent: string; // стената зад леглото: боя, тапет или ламперия
  frontDolen: string;
  frontGoren: string;
  korpus: string;
  dekor: string;
  plot: string;
  plochkiStena: string;
  plochkiPod: string;
  smesitelMivka: string;
  smesitelDush: string;
  smesitelKuhnya: string;
  ramkaWc: string;
  vrata: string;
  dograma: string; // само за таблото, без количества
  uredi: string; // само за таблото, без количества
  tekstil: { divan: string; zavivka: string; vazglavnici: string; kilim: string; zavesi: string };
  metalMebeli: string;
  zaDizainera: string[];
  mostra: string[]; // 4 цвята за малката мостра
  paleta: { ime: string; cvyat: string }[]; // 6 мостри, както на таблото
};

// Останалите 5 стила от обзора: влизат в системата, в демото са само списък.
export const DRUGI_STILOVE = ["Съвременен", "Модерен класически", "Джапанди", "Индустриален", "Warm Minimalism"];

export const VARIANTI: Variant[] = [
  {
    id: "A",
    ime: "Скандинавски",
    stil: "топло бяло, светъл дъб, бледо зелено",
    podDarvo: "kaindl-a",
    podVinil: "kaindl-a-v",
    boyaStena: "leko-a-stena",
    akcent: "leko-a-akcent",
    frontDolen: "kron-front-zeleno",
    frontGoren: "kron-front-byalo",
    korpus: "kron-0101",
    dekor: "kron-k001",
    plot: "kron-plot-bal",
    plochkiStena: "keros-a-stena",
    plochkiPod: "keros-a-pod",
    smesitelMivka: "bs-a-mivka",
    smesitelDush: "bs-a-dush",
    smesitelKuhnya: "kuhnya-a",
    ramkaWc: "bs-ramka",
    vrata: "ns-a",
    dograma: "Rehau · бял профил",
    uredi: "VETO · вградени, инокс",
    tekstil: { divan: "#cdc6ba", zavivka: "#f2efe9", vazglavnici: "#aebba5", kilim: "#e2dbcd", zavesi: "#f3efe6" },
    metalMebeli: "#2b2b2a",
    zaDizainera: ["Цветът на фугата в банята", "Дръжките на кухнята", "Осветлението над масата"],
    mostra: ["#d1b285", "#f1ede4", "#9fae9f", "#eceae6"],
    paleta: [
      { ime: "Топло бяло", cvyat: "#f1ede4" },
      { ime: "Светъл дъб", cvyat: "#d1b285" },
      { ime: "Бледо зелено", cvyat: "#a3b1a2" },
      { ime: "Мрамор бял", cvyat: "#eceae6" },
      { ime: "Светлосив", cvyat: "#cfcbc3" },
      { ime: "Черен метал", cvyat: "#2b2b2a" },
    ],
  },
  {
    id: "B",
    ime: "Quiet Luxury",
    stil: "тъмен орех, графит, матов месинг",
    podDarvo: "kaindl-b",
    podVinil: "kaindl-b-v",
    boyaStena: "leko-b-stena",
    akcent: "jaf-lamperia",
    frontDolen: "kron-front-grafit",
    frontGoren: "kron-oreh",
    korpus: "kron-0101",
    dekor: "kron-oreh",
    plot: "kron-plot-antracit",
    plochkiStena: "keros-b-stena",
    plochkiPod: "keros-b-pod",
    smesitelMivka: "bs-b-mivka",
    smesitelDush: "bs-b-dush",
    smesitelKuhnya: "kuhnya-b",
    ramkaWc: "bs-ramka-mesing",
    vrata: "ns-b",
    dograma: "Rehau · профил антрацит",
    uredi: "VETO · вградени, черно стъкло",
    tekstil: { divan: "#4b4f53", zavivka: "#e7e3dc", vazglavnici: "#b08a5a", kilim: "#77726b", zavesi: "#d8d3cb" },
    metalMebeli: "#b59a6b",
    zaDizainera: ["Месингът: мат или сатен", "Фугата при графитените плочки", "Осветлението над острова и масата"],
    mostra: ["#6f4d35", "#dcd7cf", "#3a3d40", "#c2a274"],
    paleta: [
      { ime: "Пясъчно сиво", cvyat: "#dcd7cf" },
      { ime: "Тъмен орех", cvyat: "#6f4d35" },
      { ime: "Графит", cvyat: "#3d4043" },
      { ime: "Антрацит", cvyat: "#3b3c3e" },
      { ime: "Мрамор бял", cvyat: "#e8e5df" },
      { ime: "Матов месинг", cvyat: "#c2a274" },
    ],
  },
  {
    id: "C",
    ime: "Organic Modern",
    stil: "пясък, кашмир, светъл дъб, травертин",
    tablo: "STYLE 06",
    podDarvo: "kaindl-c",
    podVinil: "kaindl-c-v",
    boyaStena: "leko-c-stena",
    akcent: "tapet-mazilka",
    frontDolen: "kron-k003",
    frontGoren: "kron-k003",
    korpus: "kron-0101",
    dekor: "kron-k001-c",
    plot: "kron-plot-travertin",
    plochkiStena: "keros-c-stena",
    plochkiPod: "keros-c-pod",
    smesitelMivka: "bs-c-mivka",
    smesitelDush: "bs-c-dush",
    smesitelKuhnya: "kuhnya-c",
    ramkaWc: "bs-ramka",
    vrata: "ns-c",
    dograma: "REHAU Synego · 7-камерен профил, антрацит",
    uredi: "VETO · Bosch Series 8, черно стъкло",
    tekstil: { divan: "#d8ccb6", zavivka: "#efe6d7", vazglavnici: "#8b8a5e", kilim: "#c8a47c", zavesi: "#eadfcd" },
    metalMebeli: "#3a2f27",
    zaDizainera: ["Тонът на тапета зад леглото", "Фугата при травертина", "Завесите в спалнята"],
    mostra: ["#e1d3bd", "#d6c9b7", "#c29c70", "#8b8a5e"],
    paleta: [
      { ime: "Пясък", cvyat: "#e6dac6" },
      { ime: "Топло бежово", cvyat: "#d9c6aa" },
      { ime: "Кашмир", cvyat: "#d6c9b7" },
      { ime: "Светъл дъб", cvyat: "#c29c70" },
      { ime: "Маслина", cvyat: "#8b8a5e" },
      { ime: "Травертин", cvyat: "#dccbb0" },
    ],
  },
];

export function variant(id: VariantId): Variant {
  const v = VARIANTI.find((x) => x.id === id);
  if (!v) throw new Error(`Няма вариант ${id}`);
  return v;
}
