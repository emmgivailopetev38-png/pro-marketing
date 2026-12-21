/* Данните на демото и всички сметки. ЕДИН източник: всички броячи, таблицата, листът за производството,
   плочките и съобщението в 8:00 се смятат от тук, от списъка с клиентите и от сценариите на обажданията.
   Всичко тук е ПРИМЕРНО: клиенти, артикули, цени, количества. */

import { AUDIO_SEK, REPLIKI } from "./razgovor";

export type Vid = "ohl" | "zamr";
export type FirmaN = 1 | 2;
export type Koi = "agent" | "klient";

/* ───────── каталогът ───────── */

export type ArtId =
  | "kayma"
  | "kebapcheta"
  | "kyufteta"
  | "karnacheta"
  | "file"
  | "vrat"
  | "butcheta"
  | "rebra";

export type Artikul = {
  id: ArtId;
  ime: string;
  /** как го казва агентът в изречение („замразени пилешки бутчета“) */
  vIzrechenie: string;
  vid: Vid;
  firma: FirmaN;
  /** корени за разпознаване на свободен текст от търговеца */
  koreni: string[];
  /** примерна цена €/кг, когато е на промоция */
  cena: string;
};

export const KATALOG: Artikul[] = [
  {
    id: "kayma",
    ime: "Кайма смес",
    vIzrechenie: "кайма смес",
    vid: "ohl",
    firma: 1,
    koreni: ["кайм"],
    cena: "7,20",
  },
  {
    id: "kebapcheta",
    ime: "Кебапчета",
    vIzrechenie: "кебапчета",
    vid: "ohl",
    firma: 1,
    koreni: ["кебап"],
    cena: "8,10",
  },
  {
    id: "kyufteta",
    ime: "Кюфтета",
    vIzrechenie: "кюфтета",
    vid: "ohl",
    firma: 1,
    koreni: ["кюфт"],
    cena: "8,10",
  },
  {
    id: "karnacheta",
    ime: "Карначета",
    vIzrechenie: "карначета",
    vid: "ohl",
    firma: 1,
    koreni: ["карнач"],
    cena: "9,40",
  },
  {
    id: "file",
    ime: "Пилешко филе",
    vIzrechenie: "пилешко филе",
    vid: "ohl",
    firma: 2,
    koreni: ["филе"],
    cena: "6,90",
  },
  {
    id: "vrat",
    ime: "Свински врат",
    vIzrechenie: "свински врат",
    vid: "ohl",
    firma: 2,
    koreni: ["врат"],
    cena: "7,60",
  },
  {
    id: "butcheta",
    ime: "Пилешки бутчета",
    vIzrechenie: "замразени пилешки бутчета",
    vid: "zamr",
    firma: 2,
    koreni: ["бутч", "бутче"],
    cena: "3,90",
  },
  {
    id: "rebra",
    ime: "Свински ребра",
    vIzrechenie: "замразени свински ребра",
    vid: "zamr",
    firma: 2,
    koreni: ["ребр"],
    cena: "6,20",
  },
];

export const ART = Object.fromEntries(KATALOG.map((a) => [a.id, a])) as Record<
  ArtId,
  Artikul
>;

export type PromoSast = Record<ArtId, { na: boolean; cena: string }>;

/** Промоциите тази седмица (както са в записа). */
export const PROMO_NACHALO: PromoSast = Object.fromEntries(
  KATALOG.map((a) => [
    a.id,
    {
      na: a.id === "karnacheta" || a.id === "butcheta" || a.id === "rebra",
      cena: a.cena,
    },
  ]),
) as PromoSast;

/* ───────── клиентите и сценариите на обажданията ───────── */

export type Ishod = "zayavka" | "malka" | "ne_vdigna" | "po_kasno";

export type RedSc = { art: ArtId; kg: number; etiket?: "podseteno" | "promo" };

export type Scenarii = {
  ishod: Ishod;
  redove: RedSc[];
  /** продължителност на разговора в секунди (за „не вдигна“: колко е звъняло) */
  sek: number;
  prepis: { koi: Koi; tekst: string }[];
  podseteno?: string;
  promo?: string;
  zadacha?: string;
  /** какво следва: ново обаждане и кога */
  sledva?: string;
  zapis?: boolean;
};

export type Klient = {
  id: string;
  ime: string;
  den: string;
  agent: boolean;
  vZapisa?: boolean;
  targovec: 1 | 2;
  /** кг по седмици, последните 5 седмици (примерни) */
  istoria: number[];
  /** кг, поръчани по-рано тази седмица (примерни) */
  ranoSedmicata: number;
  sc: Scenarii;
};

// Грил „Центъра“: това е обаждането със записа. Редовете са същите като в razgovor.ts.
const GRIL: Scenarii = {
  ishod: "zayavka",
  redove: [
    { art: "kayma", kg: 20 },
    { art: "kebapcheta", kg: 10 },
    { art: "file", kg: 15 },
    { art: "vrat", kg: 8, etiket: "podseteno" },
    { art: "karnacheta", kg: 5, etiket: "promo" },
  ],
  sek: Math.round(AUDIO_SEK),
  prepis: REPLIKI.map((r) => ({ koi: r.koi, tekst: r.tekst })),
  podseteno:
    "Свински врат, 8 кг. Миналия вторник го е взел, клиентът го добави.",
  promo: "Карначета, 5 кг",
  zadacha: "Пита за телешки шол. Търговецът да му се обади днес.",
  zapis: true,
};

export const KLIENTI: Klient[] = [
  {
    id: "gril",
    ime: "Грил „Центъра“",
    den: "вторник",
    agent: true,
    vZapisa: true,
    targovec: 1,
    istoria: [88, 96, 92, 90, 94],
    ranoSedmicata: 48,
    sc: GRIL,
  },
  {
    id: "mehana",
    ime: "Механа „Старата круша“",
    den: "понеделник",
    agent: false,
    targovec: 1,
    istoria: [52, 48, 55, 50, 47],
    ranoSedmicata: 0,
    sc: {
      ishod: "zayavka",
      redove: [
        { art: "kayma", kg: 15 },
        { art: "vrat", kg: 10 },
        { art: "butcheta", kg: 20, etiket: "promo" },
      ],
      sek: 64,
      prepis: [
        {
          koi: "agent",
          tekst:
            "Добър ден, обажда се Ели, AI асистентът на Натур Алимент. Ще имате ли заявка за утре?",
        },
        {
          koi: "klient",
          tekst: "Ще имаме. 15 кила кайма и 10 кила свински врат.",
        },
        {
          koi: "agent",
          tekst:
            "Записах. Тази седмица пилешките бутчета са на промоция, замразени. Да сложа ли от тях?",
        },
        { koi: "klient", tekst: "Сложете 20 кила. Това е за утре." },
        {
          koi: "agent",
          tekst:
            "Повтарям: кайма 15, свински врат 10 и пилешки бутчета 20 кг. Потвърждавате ли?",
        },
        { koi: "klient", tekst: "Да, потвърждавам." },
      ],
      promo: "Пилешки бутчета, 20 кг",
    },
  },
  {
    id: "tih",
    ime: "Ресторант „Тихият кът“",
    den: "вторник",
    agent: true,
    targovec: 2,
    istoria: [38, 42, 40, 41, 39],
    ranoSedmicata: 20,
    sc: {
      ishod: "zayavka",
      redove: [
        { art: "kayma", kg: 12 },
        { art: "rebra", kg: 10, etiket: "promo" },
      ],
      sek: 58,
      prepis: [
        {
          koi: "agent",
          tekst:
            "Добър ден, обажда се Ели, AI асистентът на Натур Алимент. Какво да ви запиша за утре?",
        },
        {
          koi: "klient",
          tekst: "Здравейте. Дайте 12 кила кайма, както обикновено.",
        },
        {
          koi: "agent",
          tekst:
            "Записах кайма, 12 кг. Тази седмица свинските ребра са на промоция, замразени. Да сложа ли и от тях?",
        },
        { koi: "klient", tekst: "Добре, сложете 10 кила ребра. Това е." },
        {
          koi: "agent",
          tekst:
            "Повтарям: кайма 12 кг и свински ребра 10 кг, замразени. Потвърждавате ли?",
        },
        { koi: "klient", tekst: "Да. Благодаря ви." },
      ],
      promo: "Свински ребра, 10 кг",
    },
  },
  {
    id: "panorama",
    ime: "Хотел „Панорама“",
    den: "понеделник",
    agent: false,
    targovec: 2,
    istoria: [60, 64, 58, 62, 66],
    ranoSedmicata: 30,
    sc: {
      ishod: "zayavka",
      redove: [
        { art: "file", kg: 20 },
        { art: "vrat", kg: 12 },
      ],
      sek: 51,
      prepis: [
        {
          koi: "agent",
          tekst:
            "Добър ден, обажда се Ели, AI асистентът на Натур Алимент. Ще имате ли заявка за утре?",
        },
        {
          koi: "klient",
          tekst: "Да. 20 кила пилешко филе и 12 кила свински врат.",
        },
        {
          koi: "agent",
          tekst:
            "Записах пилешко филе 20 и свински врат 12 кг. Потвърждавате ли?",
        },
        { koi: "klient", tekst: "Потвърждавам. Хубав ден." },
      ],
    },
  },
  {
    id: "agal",
    ime: "Бистро „Ъгъла“",
    den: "вторник",
    agent: true,
    targovec: 1,
    istoria: [22, 18, 20, 21, 19],
    ranoSedmicata: 16,
    sc: {
      ishod: "ne_vdigna",
      redove: [],
      sek: 30,
      prepis: [],
      sledva: "Ново обаждане в 09:15",
    },
  },
  {
    id: "kvartal",
    ime: "Магазин „Кварталът“",
    den: "петък",
    agent: true,
    targovec: 2,
    istoria: [44, 46, 43, 47, 45],
    ranoSedmicata: 0,
    sc: {
      ishod: "malka",
      redove: [
        { art: "kebapcheta", kg: 6 },
        { art: "file", kg: 8 },
      ],
      sek: 72,
      prepis: [
        {
          koi: "agent",
          tekst:
            "Добър ден, Ели съм, AI асистентът на Натур Алимент. Ще имате ли заявка за утре?",
        },
        {
          koi: "klient",
          tekst:
            "Да, ама по-малко този път. 6 кила кебапчета и 8 кила пилешко филе.",
        },
        {
          koi: "agent",
          tekst:
            "Записах кебапчета 6 и пилешко филе 8 кг. Обикновено взимате и кайма. Да сложа ли?",
        },
        { koi: "klient", tekst: "Не, каймата още стои. Другата седмица." },
        {
          koi: "agent",
          tekst:
            "Добре. Повтарям: кебапчета 6 кг и пилешко филе 8 кг. Потвърждавате ли?",
        },
        { koi: "klient", tekst: "Да, потвърждавам." },
      ],
      podseteno: "Кайма смес. Клиентът каза, че още има.",
      zadacha: "Поръча по-малко от обичайното. Търговецът да мине при него.",
    },
  },
  {
    id: "zavodska",
    ime: "Столова „Заводска“",
    den: "вторник",
    agent: true,
    targovec: 1,
    istoria: [30, 28, 32, 29, 31],
    ranoSedmicata: 0,
    sc: {
      ishod: "po_kasno",
      redove: [],
      sek: 34,
      prepis: [
        {
          koi: "agent",
          tekst:
            "Добър ден, обажда се Ели, AI асистентът на Натур Алимент. Ще имате ли заявка за утре?",
        },
        {
          koi: "klient",
          tekst: "Днес нищо не ни трябва. Звъннете ни в четвъртък.",
        },
        {
          koi: "agent",
          tekst:
            "Добре, записах си. Ще ви звънна в четвъртък сутринта. Хубав ден!",
        },
      ],
      sledva: "Обаждане в четвъртък сутринта",
    },
  },
  {
    id: "gara",
    ime: "Бърза закуска „При гарата“",
    den: "петък",
    agent: true,
    targovec: 2,
    istoria: [28, 30, 27, 31, 29],
    ranoSedmicata: 12,
    sc: {
      ishod: "zayavka",
      redove: [
        { art: "kyufteta", kg: 10 },
        { art: "butcheta", kg: 15, etiket: "promo" },
      ],
      sek: 81,
      prepis: [
        {
          koi: "agent",
          tekst:
            "Добър ден, Ели съм, AI асистентът на Натур Алимент. Какво да ви запиша за утре?",
        },
        { koi: "klient", tekst: "10 кила кюфтета, както винаги." },
        {
          koi: "agent",
          tekst:
            "Записах кюфтета, 10 кг. Тази седмица пилешките бутчета са на промоция, замразени. Да сложа ли?",
        },
        {
          koi: "klient",
          tekst: "Сложете 15. И чух, че имате нов шиш кебап. Какъв е?",
        },
        {
          koi: "agent",
          tekst:
            "За новите продукти ще ви разкаже вашият търговец. Оставих му задача да ви се обади днес.",
        },
        { koi: "klient", tekst: "Добре, ще го чакам." },
      ],
      promo: "Пилешки бутчета, 15 кг",
      zadacha: "Пита за новия шиш кебап. Търговецът да му се обади днес.",
    },
  },
];

export const KLIENT = Object.fromEntries(
  KLIENTI.map((k) => [k.id, k]),
) as Record<string, Klient>;

/* ───────── редовете в общата таблица ───────── */

export type Red = {
  id: string;
  klientId: string;
  art: ArtId;
  kg: number;
  vid: Vid;
  ot: "agent" | "targovec";
  etiket?: "podseteno" | "promo";
};

export function redoveOtObazhdane(k: Klient): Red[] {
  return k.sc.redove.map((r, i) => ({
    id: `${k.id}-a${i}`,
    klientId: k.id,
    art: r.art,
    kg: r.kg,
    vid: ART[r.art].vid,
    ot: "agent" as const,
    etiket: r.etiket,
  }));
}

/* ───────── графикът на сутринта (таблото на живо) ───────── */

/** Часът, в който агентът започва (секунди от полунощ). */
export const NACHALO_DEN = 7 * 3600 + 30 * 60;
const ZVANENE_SEK = 15;
const PAUZA_SEK = 45;

export type Faza = "chaka" | "zvani" | "govori" | "gotovo";

export type Slot = {
  k: Klient;
  nomer: number;
  /** реално време на екрана, ms от „Пусни“ */
  start: number;
  kraiZvanene: number;
  krai: number;
  /** часът на деня, секунди */
  denStart: number;
  denKraiZvanene: number;
  denKrai: number;
};

export function napraviGrafik(obazhdania: Klient[]): {
  slotove: Slot[];
  obshto: number;
  denKrai: number;
} {
  let t = 0;
  let den = NACHALO_DEN;
  const slotove = obazhdania.map((k, i) => {
    const vdigna = k.sc.ishod !== "ne_vdigna";
    const zvMs = vdigna ? 1100 : 2400;
    const gMs = vdigna ? 700 + k.sc.sek * 24 : 0;
    const zvSek = vdigna ? ZVANENE_SEK : k.sc.sek;
    const gSek = vdigna ? k.sc.sek : 0;
    const s: Slot = {
      k,
      nomer: i + 1,
      start: t,
      kraiZvanene: t + zvMs,
      krai: t + zvMs + gMs,
      denStart: den,
      denKraiZvanene: den + zvSek,
      denKrai: den + zvSek + gSek,
    };
    t = s.krai + 450;
    den = s.denKrai + PAUZA_SEK;
    return s;
  });
  const posleden = slotove[slotove.length - 1];
  return {
    slotove,
    obshto: posleden ? posleden.krai : 0,
    denKrai: posleden ? posleden.denKrai : NACHALO_DEN,
  };
}

export function faza(s: Slot, ms: number): Faza {
  if (ms >= s.krai) return "gotovo";
  if (ms >= s.kraiZvanene) return "govori";
  if (ms >= s.start) return "zvani";
  return "chaka";
}

/** Колко от разговора е минало (0..1) и колко секунди „говорят“. */
export function napredak(s: Slot, ms: number): { f: number; sek: number } {
  const d = s.krai - s.kraiZvanene;
  if (d <= 0) return { f: ms >= s.krai ? 1 : 0, sek: 0 };
  const f = Math.max(0, Math.min(1, (ms - s.kraiZvanene) / d));
  return { f, sek: Math.round(f * s.k.sc.sek) };
}

/** Часът на деня (секунди) в даден момент от таблото. */
export function chasNaDena(slotove: Slot[], ms: number): number {
  if (slotove.length === 0) return NACHALO_DEN;
  for (let i = 0; i < slotove.length; i++) {
    const s = slotove[i];
    if (ms < s.start) {
      const predi = slotove[i - 1];
      return predi ? predi.denKrai : NACHALO_DEN;
    }
    if (ms < s.kraiZvanene)
      return (
        s.denStart +
        ((ms - s.start) / (s.kraiZvanene - s.start)) *
          (s.denKraiZvanene - s.denStart)
      );
    if (ms < s.krai)
      return (
        s.denKraiZvanene +
        ((ms - s.kraiZvanene) / (s.krai - s.kraiZvanene)) *
          (s.denKrai - s.denKraiZvanene)
      );
  }
  return slotove[slotove.length - 1].denKrai;
}

export function hhmm(sekDen: number): string {
  const m = Math.floor(sekDen / 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function mmss(sek: number): string {
  const s = Math.max(0, Math.floor(sek));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ───────── лентата „Какво стана“ ───────── */

export type Sabitie = {
  id: string;
  chas: string;
  koi: "ai" | "chovek";
  tekst: string;
};

export function sabitiaOtObazhdane(s: Slot): Sabitie[] {
  const { k } = s;
  const chas = hhmm(s.denKrai);
  const n = k.sc.redove.length;
  const out: Sabitie[] = [];
  if (k.sc.ishod === "zayavka" || k.sc.ishod === "malka") {
    out.push({
      id: `${k.id}-z`,
      chas,
      koi: "ai",
      tekst: `Взе заявка от ${k.ime} · ${n} ${redoveDuma(n)}`,
    });
  }
  if (k.sc.ishod === "ne_vdigna") {
    out.push({
      id: `${k.id}-n`,
      chas,
      koi: "ai",
      tekst: `${k.ime} не вдигна · ново обаждане в 09:15`,
    });
  }
  if (k.sc.ishod === "po_kasno") {
    out.push({
      id: `${k.id}-p`,
      chas,
      koi: "ai",
      tekst: `${k.ime} каза „днес нищо“ · агентът ще звънне в четвъртък`,
    });
  }
  if (k.sc.ishod === "malka") {
    out.push({
      id: `${k.id}-m`,
      chas,
      koi: "ai",
      tekst: `За търговеца: ${k.ime} поръча по-малко от обичайното`,
    });
  } else if (k.sc.zadacha) {
    out.push({
      id: `${k.id}-t`,
      chas,
      koi: "ai",
      tekst: `Задача за търговеца: ${k.ime} ${zadachaKratko(k)}`,
    });
  }
  return out;
}

function zadachaKratko(k: Klient): string {
  if (k.id === "gril") return "пита за телешки шол";
  if (k.id === "gara") return "пита за нов продукт";
  return "има въпрос";
}

/* ───────── сборовете ───────── */

export type Obobshtenie = {
  obazhdania: number;
  zayavki: number;
  neVdignaha: number;
  poKasno: number;
  redoveAgent: number;
  kgAgent: number;
  podseteni: number;
  promoRedove: number;
  zadachi: number;
  malki: Klient[];
  kgFirma: Record<FirmaN, number>;
  redoveVsichki: number;
  kgVsichki: number;
};

export function obobshti(obazhdania: Klient[], redove: Red[]): Obobshtenie {
  const agentRedove = obazhdania.flatMap((k) => k.sc.redove);
  const kgFirma: Record<FirmaN, number> = { 1: 0, 2: 0 };
  for (const r of redove) kgFirma[ART[r.art].firma] += r.kg;
  return {
    obazhdania: obazhdania.length,
    zayavki: obazhdania.filter(
      (k) => k.sc.ishod === "zayavka" || k.sc.ishod === "malka",
    ).length,
    neVdignaha: obazhdania.filter((k) => k.sc.ishod === "ne_vdigna").length,
    poKasno: obazhdania.filter((k) => k.sc.ishod === "po_kasno").length,
    redoveAgent: agentRedove.length,
    kgAgent: agentRedove.reduce((s, r) => s + r.kg, 0),
    podseteni: agentRedove.filter((r) => r.etiket === "podseteno").length,
    promoRedove: agentRedove.filter((r) => r.etiket === "promo").length,
    zadachi: obazhdania.filter((k) => Boolean(k.sc.zadacha)).length,
    malki: obazhdania.filter((k) => k.sc.ishod === "malka"),
    kgFirma,
    redoveVsichki: redove.length,
    kgVsichki: redove.reduce((s, r) => s + r.kg, 0),
  };
}

/** Листът за производството: сбор по артикули, отделно за двете фирми. */
export function listProizvodstvo(
  redove: Red[],
): Record<FirmaN, { art: Artikul; vid: Vid; kg: number }[]> {
  const sbor = new Map<string, { art: Artikul; vid: Vid; kg: number }>();
  for (const r of redove) {
    const kl = `${r.art}-${r.vid}`;
    const x = sbor.get(kl);
    if (x) x.kg += r.kg;
    else sbor.set(kl, { art: ART[r.art], vid: r.vid, kg: r.kg });
  }
  const vsichki = [...sbor.values()].sort((a, b) => b.kg - a.kg);
  return {
    1: vsichki.filter((x) => x.art.firma === 1),
    2: vsichki.filter((x) => x.art.firma === 2),
  };
}

/* ───────── досието на клиента (кой намалява, кой увеличава) ───────── */

export type Dosie = {
  k: Klient;
  sedmici: number[];
  obichayno: number;
  tazi: number;
  posoka: "nadolu" | "nagore" | "ravno";
};

export function dosieta(redove: Red[]): Dosie[] {
  return KLIENTI.map((k) => {
    const dnes = redove
      .filter((r) => r.klientId === k.id)
      .reduce((s, r) => s + r.kg, 0);
    const tazi = k.ranoSedmicata + dnes;
    const obichayno = Math.round(
      k.istoria.reduce((s, x) => s + x, 0) / k.istoria.length,
    );
    const posoka: Dosie["posoka"] =
      tazi < obichayno * 0.75
        ? "nadolu"
        : tazi > obichayno * 1.08
          ? "nagore"
          : "ravno";
    return { k, sedmici: [...k.istoria, tazi], obichayno, tazi, posoka };
  });
}

/* ───────── разборът на свободния текст от търговеца ───────── */

export type Razpoznat =
  | { tip: "red"; art: Artikul; kg: number; vid: Vid; izvor: string }
  | { tip: "nepoznat"; izvor: string }
  | { tip: "bez_kg"; art: Artikul; izvor: string };

export function razberi(tekst: string): Razpoznat[] {
  const parcheta = tekst
    .toLowerCase()
    .split(/[,;\n]+|\s+и\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parcheta.map((p): Razpoznat => {
    const art = KATALOG.find((a) => a.koreni.some((k) => p.includes(k)));
    const ch = p.match(/\d+(?:[.,]\d+)?/);
    const kg = ch ? Number(ch[0].replace(",", ".")) : NaN;
    if (!art) return { tip: "nepoznat", izvor: p };
    if (!Number.isFinite(kg) || kg <= 0)
      return { tip: "bez_kg", art, izvor: p };
    const vid: Vid = /замраз/.test(p)
      ? "zamr"
      : /охлад/.test(p)
        ? "ohl"
        : art.vid;
    return { tip: "red", art, kg, vid, izvor: p };
  });
}

/* ───────── думи ───────── */

export function redoveDuma(n: number): string {
  return n === 1 ? "ред" : "реда";
}

export function zayavkiDuma(n: number): string {
  return n === 1 ? "заявка" : "заявки";
}

export function kg(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ",");
}

/** „а, б и в“ */
export function izbroi(x: string[]): string {
  if (x.length <= 1) return x.join("");
  return `${x.slice(0, -1).join(", ")} и ${x[x.length - 1]}`;
}

export function cenaOk(c: string): boolean {
  return /^\d{1,3}([.,]\d{1,2})?$/.test(c.trim());
}

export function cenaVid(c: string): string {
  return c.trim().replace(".", ",");
}
