// Измислените данни за публичното демо (/puls/demo). Нищо оттук не е истински
// човек, фирма или резултат. Часовете се смятат спрямо „сега“, само в будните
// часове (08–21 ч. по София), за да изглежда денят жив, когато и да го отвориш.
import { PULS_TEMI, type PulsChislo, type PulsDnes, type PulsOblast, type PulsSabitie, type PulsTema, type PulsVazhnost } from "./types";
import { sofia } from "@/components/puls/vreme";

export const DEMO_FIRMA = "Примерна фирма";

interface Red {
  /** преди колко будни минути; при „obzor“ — часът, в който идва обобщението */
  nazad: number | { chas: number; min: number };
  tema: PulsTema;
  zaglavie: string;
  tekst: string;
  v?: PulsVazhnost;
  url?: string;
  nov?: boolean;
}

// Историята на един ден във фирма за кухни по поръчка, най-новото първо.
const REDOVE: Red[] = [
  { nazad: 2, tema: "zapitvane", nov: true, zaglavie: "Ново запитване: Мария от Пловдив", tekst: "Дойде от рекламата във Facebook. Иска кухня за нов апартамент, около 4 метра, до края на февруари.", url: "/admin/new-leads" },
  { nazad: 6, tema: "sistema", v: "vazhno", nov: true, zaglavie: "Чака твоето решение: отстъпка за Петър", tekst: "Петър от Варна пита за 5 % отстъпка при плащане накуп. Отговори с „да“ или „не“ и офертата му се обновява сама.", url: "/admin/manual-review" },
  { nazad: 14, tema: "pari", v: "vazhno", nov: true, zaglavie: "Платено: 1 200 € от Елена", tekst: "Първата вноска за кухнята е в сметката. Фактурата е издадена и изпратена на имейла ѝ.", url: "/admin/pari" },
  { nazad: 21, tema: "prodazhba", nov: true, zaglavie: "Елена прие офертата", tekst: "Отвори я три пъти днес и натисна „Приемам“. Сделката е за 3 600 €, разделена на три вноски.", url: "/admin/offers" },
  { nazad: 33, tema: "ekip", nov: true, zaglavie: "Калина приключи 12 обаждания", tekst: "Говорила е със 7 души, 3 от тях си записаха час. На останалите ще звъни утре сутрин.", url: "/ekip/dashboard" },
  { nazad: 47, tema: "imeil", nov: true, zaglavie: "Стоян отговори на писмото", tekst: "Пише: „Гледах снимките, харесва ми втората. Кога може да минете да вземете мерки?“", url: "/admin/email" },
  { nazad: 58, tema: "sreshta", nov: true, zaglavie: "Записана среща: Антон, Русе", tekst: "Избра час сам от страницата за записване. Поканата и напомнянето тръгнаха автоматично.", url: "/ekip/kalendar" },
  { nazad: 60, tema: "zapitvane", zaglavie: "AI агентът се обади на Антон", tekst: "Разговорът започна 1 минута и 40 секунди след запитването. Антон иска среща този следобед.", url: "/admin/new-leads" },
  { nazad: 62, tema: "zapitvane", zaglavie: "Ново запитване: Антон от Русе", tekst: "Попълни формата от рекламата с белите кухни.", url: "/admin/new-leads" },
  { nazad: 95, tema: "reklama", zaglavie: "Рекламата „Бели кухни“ води", tekst: "За последните 7 дни една среща от нея излиза 14,20 €. Другата активна реклама е на 19,60 €.", url: "/ekip/marketing" },
  { nazad: 118, tema: "seo", zaglavie: "„кухни по поръчка пловдив“ е на 6-о място", tekst: "Миналата седмица беше на 11-о. Новата страница с готови проекти се индексира преди четири дни.", url: "/admin" },
  { nazad: 140, tema: "sait", v: "tiho", zaglavie: "Сайтът и формите работят", tekst: "Проверени са началната страница, формата за запитване и записването на час. Всичко отговаря бързо.", url: "/admin" },
  { nazad: 163, tema: "prodazhba", zaglavie: "Елена отвори офертата", tekst: "Разгледа я 4 минути, най-дълго стоя на страницата с материалите.", url: "/admin/offers" },
  { nazad: 185, tema: "sreshta", zaglavie: "Срещата с Елена мина добре", tekst: "Записката е готова: иска дъбов плот, скрити дръжки и монтаж през януари. Офертата тръгна веднага след разговора.", url: "/ekip/kalendar" },
  { nazad: 214, tema: "ekip", zaglavie: "Борис взе мерки в Асеновград", tekst: "Качи 9 снимки и размерите в картона на клиента.", url: "/ekip/dashboard" },
  { nazad: 240, tema: "imeil", v: "tiho", zaglavie: "Две писма са отворени", tekst: "Надежда и Калоян отвориха писмото с готовите проекти.", url: "/admin/email" },
  { nazad: 268, tema: "zapitvane", zaglavie: "Ново запитване: Калоян от Стара Загора", tekst: "Писа в чата на сайта и пита колко време отнема изработката. Чатботът му отговори и взе телефон.", url: "/admin/new-leads" },
  { nazad: 300, tema: "reklama", v: "vazhno", nov: true, zaglavie: "Реклама е спряна от мрежата", tekst: "„Есенна серия“ чака нова снимка. Подготвена е замяна, трябва само да я одобриш.", url: "/ekip/marketing" },
  { nazad: 335, tema: "pari", zaglavie: "Платена фактура: 840 € от Димо", tekst: "Последната вноска за гардероба. Поръчката е изцяло платена.", url: "/admin/pari" },
  { nazad: 372, tema: "sreshta", zaglavie: "Надежда премести срещата", tekst: "Новият час е утре в 11:00. Календарът и напомнянето са обновени.", url: "/ekip/kalendar" },
  { nazad: 410, tema: "sistema", v: "tiho", zaglavie: "Напомнянията за утре са подредени", tekst: "Три съобщения за срещи и едно за изтичаща оферта.", url: "/admin/manual-review" },
  { nazad: 455, tema: "seo", v: "tiho", zaglavie: "Нова страница: „Кухни за малък апартамент“", tekst: "Публикувана е и е изпратена към Google.", url: "/admin" },
  { nazad: 500, tema: "zapitvane", zaglavie: "Ново запитване: Надежда от Хасково", tekst: "Обади се вечерта. Гласовият агент прие разговора и записа какво търси.", url: "/admin/new-leads" },
  { nazad: 545, tema: "ekip", zaglavie: "Дневният отчет на Калина е готов", tekst: "18 обаждания, 5 записани срещи, 1 приета оферта.", url: "/ekip/dashboard" },
  { nazad: 590, tema: "prodazhba", zaglavie: "Изпратена оферта: Петър, Варна", tekst: "Кухня с остров, 5 800 €. Ще получиш известие, щом я отвори.", url: "/admin/offers" },
  { nazad: 640, tema: "pari", v: "tiho", zaglavie: "Издадени са две фактури", tekst: "За Елена и за Димо. И двете са при счетоводителя.", url: "/admin/pari" },
  { nazad: { chas: 8, min: 0 }, tema: "obzor", zaglavie: "Добро утро! Ето деня ти", tekst: "Имаш 3 срещи и 2 оферти, които чакат отговор. Първо звънни на Петър от Варна.", url: "/admin" },
  { nazad: { chas: 20, min: 30 }, tema: "obzor", zaglavie: "Денят накратко", tekst: "5 запитвания, 3 записани срещи, 2 040 € постъпили. Сайтът работи без прекъсване.", url: "/admin" },
];

/** Влизат едно по едно, докато гледаш демото. */
const OSHTE: Omit<Red, "nazad">[] = [
  { tema: "zapitvane", zaglavie: "Ново запитване: Радост от Бургас", tekst: "Дойде от рекламата в Instagram. Търси кухня с бар плот.", url: "/admin/new-leads" },
  { tema: "zapitvane", zaglavie: "AI агентът говори с Радост", tekst: "Обади се след 55 секунди. Иска да види мостри на материалите.", url: "/admin/new-leads" },
  { tema: "sreshta", zaglavie: "Записана среща: Радост, Бургас", tekst: "Утре в 14:30, онлайн. Напомнянето тръгва един час по-рано.", url: "/ekip/kalendar" },
  { tema: "prodazhba", zaglavie: "Петър отвори офертата", tekst: "Гледа я в момента. Добър момент за обаждане.", url: "/admin/offers" },
  { tema: "ekip", zaglavie: "Борис завърши монтаж в Пловдив", tekst: "Снимките са в картона. Клиентът е доволен и ще напише отзив.", url: "/ekip/dashboard" },
  { tema: "imeil", zaglavie: "Калоян отвори демото от писмото", tekst: "Разгледа три проекта и се върна на втория.", url: "/admin/email" },
  { tema: "pari", v: "vazhno", zaglavie: "Платено: 1 450 € от Стоян", tekst: "Авансът е в сметката, поръчката може да тръгне.", url: "/admin/pari" },
  { tema: "reklama", zaglavie: "Новата реклама е одобрена", tekst: "„Кухня за 3 седмици“ вече се показва в Пловдив и Стара Загора.", url: "/ekip/marketing" },
  { tema: "seo", zaglavie: "„гардероби по поръчка“ влезе в топ 10", tekst: "От 13-о на 9-о място за една седмица.", url: "/admin" },
  { tema: "sait", zaglavie: "Формата за запитване е проверена", tekst: "Пробното запитване пристигна за 2 секунди.", url: "/admin" },
  { tema: "sistema", zaglavie: "Напомнянето до Антон е изпратено", tekst: "Срещата му започва след един час.", url: "/admin/manual-review" },
  { tema: "ekip", zaglavie: "Калина записа нова среща", tekst: "Говорила е с Калоян, срещата е в сряда в 10:00.", url: "/ekip/dashboard" },
];

const OT = 8 * 60;
const DO = 21 * 60;
const MIN = 60_000;

/** Връща часа „преди n будни минути“ — нощта се прескача. */
export function budniNazad(sega: Date, minuti: number): Date {
  let t = sega.getTime();
  let ostava = minuti;
  for (;;) {
    const s = sofia(new Date(t));
    const vDenia = s.chas * 60 + s.min;
    if (vDenia > DO) t -= (vDenia - DO) * MIN;
    else if (vDenia < OT) { t -= (vDenia + 24 * 60 - DO) * MIN; continue; }
    const nalichni = Math.min(vDenia, DO) - OT;
    if (ostava <= nalichni) return new Date(t - ostava * MIN);
    ostava -= nalichni;
    t -= (nalichni + OT + 24 * 60 - DO) * MIN;
  }
}

function posledenChas(sega: Date, chas: number, min: number): Date {
  const s = sofia(sega);
  let razlika = s.chas * 60 + s.min - (chas * 60 + min);
  if (razlika < 0) razlika += 24 * 60;
  return new Date(sega.getTime() - razlika * MIN);
}

export function demoSabitia(sega: Date = new Date()): PulsSabitie[] {
  return REDOVE.map((r, i): PulsSabitie => {
    const koga = typeof r.nazad === "number" ? budniNazad(sega, r.nazad) : posledenChas(sega, r.nazad.chas, r.nazad.min);
    return {
      id: `demo-${i + 1}`,
      created_at: koga.toISOString(),
      tema: r.tema,
      vazhnost: r.v ?? "normalno",
      zaglavie: r.zaglavie,
      tekst: r.tekst,
      url: r.url ?? null,
      izvor: "demo",
      procheteno_at: r.nov ? null : koga.toISOString(),
    };
  }).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export const DEMO_BROI_NOVI = OSHTE.length;

/** N-тото ново събитие; след края започва отначало със същото id, за да няма повторения в лентата. */
export function demoNovo(n: number, sega: Date = new Date()): PulsSabitie {
  const i = n % OSHTE.length;
  const r = OSHTE[i];
  return { id: `demo-novo-${i + 1}`, created_at: sega.toISOString(), tema: r.tema, vazhnost: r.v ?? "normalno", zaglavie: r.zaglavie, tekst: r.tekst, url: r.url ?? null, izvor: "demo", procheteno_at: null };
}

const CHISLA: PulsChislo[] = [
  { key: "zapitvania", etiket: "Запитвания", stoinost: "23", pod: "7 дни, преди 18", promiana: "nagore", nagoreEDobre: true },
  { key: "sreshti", etiket: "Срещи", stoinost: "9", pod: "7 дни, преди 7", promiana: "nagore", nagoreEDobre: true },
  { key: "plateno", etiket: "Платено", stoinost: "6 480 €", pod: "месец, преди 5 200 €", promiana: "nagore", nagoreEDobre: true },
  { key: "cena", etiket: "Цена на среща", stoinost: "14,20 €", pod: "7 дни, преди 17,80 €", promiana: "nadolu", nagoreEDobre: false },
  { key: "oferti", etiket: "Чакащи оферти", stoinost: "5", pod: "за 18 300 €", promiana: null },
  { key: "google", etiket: "В топ 10 на Google", stoinost: "12", pod: "думи, преди месец 14", promiana: "nadolu", nagoreEDobre: true },
];

const OBLASTI: Record<PulsTema, [PulsOblast["sastoyanie"], string]> = {
  zapitvane: ["ok", "23 нови за 7 дни"],
  sreshta: ["ok", "9 срещи тази седмица"],
  prodazhba: ["ok", "5 оферти чакат отговор"],
  pari: ["ok", "6 480 € за 4 седмици"],
  ekip: ["ok", "30 обаждания за 2 дни"],
  reklama: ["vnimanie", "1 реклама чака снимка"],
  imeil: ["ok", "4 от 10 писма се отварят"],
  seo: ["ok", "12 думи в топ 10"],
  sait: ["ok", "Работи, отваря за 0,9 с"],
  sistema: ["vnimanie", "1 решение чака теб"],
  obzor: ["ok", "Идва в 08:00 и 20:30"],
};

export function demoDnes(sabitia: PulsSabitie[], sega: Date = new Date()): PulsDnes {
  return {
    smetnatoV: sega.toISOString(),
    chisla: CHISLA,
    neprocheteni: sabitia.filter((s) => !s.procheteno_at).length,
    oblasti: PULS_TEMI.map((tema) => {
      const svoi = sabitia.filter((s) => s.tema === tema);
      const [sastoyanie, red] = OBLASTI[tema];
      return { tema, sastoyanie, red, neprocheteni: svoi.filter((s) => !s.procheteno_at).length, posledno: svoi[0] ?? null };
    }),
  };
}
