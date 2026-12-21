import {
  BEZ_DOKUMENTI,
  BEZ_DOKUMENTI_KAKVO,
  FAKTURI_KANTORA,
  IMEILI,
  ZADALZHENIA,
  evro,
  firma,
  obobshtiNap,
  papki,
  prebroi,
  vsichkiDok,
  type Reshenie,
} from "./danni";

/* Сутрешният отчет и отговорите на „Кажи му задача“. Всичко се смята от danni.ts. */

export type OtchetVhod = {
  samSi: boolean;
  reshenie: Reshenie;
  snimani: string[];
  pismaOdobreni: boolean;
  fakturiOdobreni: boolean;
};

export function otchet(v: OtchetVhod): string[] {
  const b = prebroi(vsichkiDok(v.snimani), v.samSi, v.reshenie);
  const n = obobshtiNap();
  const bez = BEZ_DOKUMENTI.map((id) => firma(id).kratko).join(", ");
  const pisma = ZADALZHENIA.length * 2;
  const chernovi = IMEILI.filter((m) => m.chernova).length;
  return [
    "Добро утро, Ина ☕ Ето деня ти.",
    v.samSi
      ? `📥 Документи от вчера: ${b.vavedeni} въведени ✓, ${b.zaTeb} чакат теб.`
      : `📥 Документи от вчера: ${b.chakat} подготвени за твоето ✓, ${b.zaTeb} с въпрос към теб.`,
    `📭 Още не са пратили документи за ноември: ${bez}. Писмата до тях са в черновите.`,
    `🏛 След ДДС-то: ${n.plashtane} фирми имат за плащане до 14.12, ${n.vazst} за възстановяване, ${n.nula} на нула.`,
    v.pismaOdobreni ? `✉️ ${pisma} писма до клиентите са изпратени ✓` : `✉️ ${pisma} писма до клиентите са готови. Чакат твоето ✓`,
    `📨 Пощата: ${IMEILI.length} писма, подредени по фирми. ${chernovi} отговора те чакат в черновите.`,
    v.fakturiOdobreni
      ? `🧾 Фактурите на кантората: ${FAKTURI_KANTORA.length} издадени ✓`
      : `🧾 Фактурите на кантората: ${FAKTURI_KANTORA.length} готови за 1-во число.`,
    "📰 Бюлетинът ти: 2 промени в нормативната уредба днес, с връзка към източника.",
    "Готово за деня ✓",
  ];
}

export type Zadacha = { id: "dokumenti" | "nap" | "poshta"; chip: string; klyuchovi: string[] };

export const ZADACHI: Zadacha[] = [
  {
    id: "dokumenti",
    chip: "Кои фирми не са пратили документи за ноември? Напиши им.",
    klyuchovi: ["документ", "пратил", "пратили", "ноември", "липсва", "чака"],
  },
  {
    id: "nap",
    chip: "Провери задълженията след ДДС-то и кажи на клиентите",
    klyuchovi: ["нап", "задълж", "ддс", "плат", "данък", "осигур"],
  },
  {
    id: "poshta",
    chip: "Подреди пощата по фирми",
    klyuchovi: ["поща", "имейл", "мейл", "подреди", "папк", "inbox"],
  },
];

export function razpoznai(tekst: string): Zadacha | null {
  const t = tekst.toLowerCase();
  let nai: Zadacha | null = null;
  let tochki = 0;
  for (const z of ZADACHI) {
    const n = z.klyuchovi.filter((k) => t.includes(k)).length;
    if (n > tochki) {
      tochki = n;
      nai = z;
    }
  }
  return nai;
}

export function stapki(id: Zadacha["id"]): string[] {
  if (id === "dokumenti")
    return ["Гледам документите на всяка фирма за ноември", `Липсват документи от ${BEZ_DOKUMENTI.length} фирми`, "Пиша на всяка какво точно липсва, в твоя стил"];
  if (id === "nap")
    return ["Чакам те да влезеш в НАП с твоя КЕП ✓", `Минавам ${ZADALZHENIA.length} фирми една по една`, "Пиша на всяка какво и до кога да плати"];
  return ["Чета новите писма от сутринта", "Познавам фирмата по подателя и по ЕИК в писмото", "Слагам всяко в папката на фирмата"];
}

export function rezultat(id: Zadacha["id"]): string[] {
  if (id === "dokumenti")
    return [
      ...BEZ_DOKUMENTI.map((f) => `${firma(f).kratko}: ${BEZ_DOKUMENTI_KAKVO[f]}`),
      `✓ ${BEZ_DOKUMENTI.length} писма са в черновите. Пращаш ги ти.`,
    ];
  if (id === "nap")
    return [
      ...ZADALZHENIA.filter((z) => z.dds === "plashtane").map((z) => `${firma(z.firma).kratko}: ${evro(z.suma)} до ${z.srok}`),
      `✓ ${ZADALZHENIA.length} писма чакат твоето ✓`,
    ];
  return [...papki().map((p) => `📁 ${p.ime}: ${p.broi}`), "✓ Пощата е подредена"];
}

export const NE_ZNAM = "В демото знам само тези 3 задачи. В истинската система казваш каквото поискаш.";
