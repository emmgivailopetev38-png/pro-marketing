// @vitest-environment node
import { describe, expect, it } from "vitest";
import { napraviPomoshtnik } from "../dvigatel";
import { GOST, KLUCH_NERAZBRAN, KLUCH_NESIGUREN, NACHALO, type Kontekst } from "../tipove";
import { OBSHTI } from "./obshti";

const p = napraviPomoshtnik(OBSHTI);
const tema = (tekst: string) => p.otgovori({ tekst }, NACHALO, GOST).tema;

const VLYAZAL: Kontekst = {
  vlyazal: true,
  ime: "Мария",
  imeCyalo: "Мария Примерова",
  grad: "Пловдив",
  linkPrezentacia: "https://promarketing.pw/r/primer",
  linkNachalo: "https://promarketing.pw/r/primer2",
  chisla: { klienti: 2, vPregovori: 1, zatvoreni: 0, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 1, klikove: 3 },
};
const BEZ_CHISLA: Kontekst = { ...VLYAZAL, chisla: null };

const POZNAVA: Record<string, string[]> = {
  zdravei: ["Здравей", "здрасти", "zdrasti", "zdr", "добър ден", "Dobar den!", "здравейте", "привет", "ало"],
  "kak-si": ["как си", "kak si", "Здравей, как си?", "как сте", "kvo pravish", "как я караш", "здрасти как си"],
  blagodarya: ["благодаря", "мерси", "mersi mnogo", "супер мерси много", "blagodarq", "благодаря ти за помощта", "супер", "много ти благодаря"],
  dovizhdane: ["довиждане", "чао", "chao", "приятен ден", "лека вечер", "leka nosht", "хубав ден и от мен"],
  "ai-li-si": ["ти AI ли си", "бот ли си", "ti bot li si", "кой си ти", "с човек ли си пиша", "chatgpt ли си", "робот ли си ти", "с кого си пиша", "ти човек ли си"],
  "kakvo-mozhesh": ["какво можеш", "kakvo mojesh", "с какво можеш да ми помогнеш", "какво умееш", "помощ", "имам въпрос", "за какво мога да те питам", "меню"],
  chovek: [
    "Искам да говоря с Ивайло", "дай ми телефона на Ивайло", "има ли жив човек", "искам да говоря с човек", "kak da pisha na ivailo", "пиши на Ивайло във Viber", "може ли да ми се обадите",
    "имам проблем и никой не отговаря", "искам среща с Ивайло", "кой ми помага ако закъсам", "iskam da govorq s ivailo", "obadete mi se",
  ],
  poveritelnost: ["какво става с данните ми", "записваш ли какво пиша", "кой вижда какво пиша тук", "gdpr", "поверителност", "lichni danni", "записва ли се разговорът", "чете ли Ивайло каквото пиша"],
  oplakvane: ["имам проблем", "imam problem", "искам да се оплача", "не е честно", "вие сте измамници", "клиентът е недоволен", "никой не му се е обадил", "много съм разочарован"],
  "tehnicheski-problem": ["не работи", "ne raboti", "страницата не се отваря", "сайтът не зарежда", "копчето не работи", "бъг", "не мога да натисна бутона", "забива ми телефона от страницата"],
  "reshava-ivailo": ["може ли по-голям процент", "искам по-висока комисионна", "може ли аванс", "давате ли бонус", "ima li bonusi", "специални условия за мен", "ще ми вдигнете ли процента"],
  podpartnyori: ["може ли да имам подпартньори", "podpartnyori", "ако доведа партньор взимам ли нещо", "искам да доведа приятел в програмата", "мога ли да направя екип под мен", "може ли да доведа колега", "бонус за доведен партньор"],
  ekskluzivnost: ["може ли само аз в моя град", "давате ли ексклузивност", "ekskluzivnost za ruse", "искам да запазя града за мен", "има ли други партньори в Пловдив", "колко партньори имате", "моя територия"],
  "logo-materiali": ["мога ли да ползвам логото ви", "logoto vi", "искам да си направя визитки", "имате ли брошури", "да си направя собствена страница", "мога ли да ползвам снимките ви", "флаери да раздавам"],
  konkurenti: ["мога ли да работя и с конкуренти", "работя с друга агенция", "мога ли да предлагам и други услуги", "rabotq za druga firma", "участвам в друга афилиейт програма", "партньор съм и на друга фирма"],
  "otgovor-ot-ivailo": ["кога ще ми отговори ивайло", "ивайло отговори ли ми", "къде ще видя отговора", "пратих въпрос на ивайло", "kade shte vidq otgovora na ivailo", "отговорът на Ивайло къде идва", "чакам отговор от ивайло"],
  "ezik-angliiski": ["говориш ли английски", "do you speak english", "клиентът не говори български", "вашите текстове на английски имате ли ги", "консултацията на английски ли може", "клиентът е чужденец", "govorish li angliiski"],
  "pomnish-li-me": ["помниш ли ме", "помниш ли какво ти писах вчера", "как да изтрия чата", "нов разговор", "къде отиде разговорът ни", "изчисти чата", "pomnish li me"],
  da: ["да", "покажи ми", "da", "ок", "добре", "хайде", "Да!", "искам", "разбира се"],
  ne: ["не", "ne", "не, благодаря", "няма нужда", "не сега", "не е това"],
  drugo: ["Какво ще е времето утре?", "кой спечели мача", "напиши ми стихотворение", "дай ми рецепта за мусака", "купувам ли биткойн сега", "искам кредит", "направи ми CV", "kakvo mislish za politikata", "продавам къща интересува ли ви"],
};

const NE_E: [string, string[]][] = [
  [
    "chovek",
    [
      "говорих с един човек от автосервиз", "искам да запиша човек", "обадете се на клиента", "обадихте ли му се", "кога ще му звъннете", "клиентът иска среща с Ивайло", "обади ми се клиент и пита за цена",
      "трябва ли да говоря с човека преди да го запиша", "изпратете му вие съобщение", "казва че си има човек за това", "дай съобщение за Viber", "Ивайло преглежда какво значи",
    ],
  ],
  [
    "ai-li-si",
    [
      "правите ли AI", "какво е AI агент", "може ли клиентът да си направи бот", "ще си купи ли AI агент", "не вярва на AI", "човекът записа ли се", "разбирам ли трябва от AI", "как работи AI агентът",
      "колко струва AI", "с фирма ли трябва да съм", "има ли жив човек", "трябва ли да говоря с човека",
    ],
  ],
];

/** Изречения за други теми: общите не бива да ги взимат сигурно, нито да ги предлагат. */
const CHUZHDI = [
  "колко получавам", "кога ми плащате", "къде ми е линкът", "кои фирми са подходящи", "ще ми дадете ли списък с фирми", "записа ли се клиентът", "как да сменя данните в профила", "изтрийте ми данните",
  "как да си направя профил", "клиентът мисли че е измама", "клиентът иска лого", "искам да спра", "работите ли в Пловдив", "дай ми пост за група", "колко струва на клиента", "каза че ще помисля", "имате ли отзиви", "клиентът иска 20 процента отстъпка", "колко получавам при 15 процента", "клиентът не отговаря на съобщенията",
];

const REDOVE = Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const));

describe("общите теми се познават", () => {
  it.each(REDOVE)("„%s“ → %s", (x, kluch) => expect(tema(x)).toBe(kluch));
  it.each(OBSHTI.filter((x) => x.grupa !== null).map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до %s", (x, kluch) => expect(tema(x)).toBe(kluch));
  it("всяка тема има поне 6 изречения", () => {
    for (const x of OBSHTI) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
});

describe("близко звучащото не ги бърка", () => {
  it.each(NE_E.flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const)))("„%s“ не е %s", (x, kluch) => {
    const r = p.otgovori({ tekst: x }, NACHALO, GOST);
    expect(r.tema).not.toBe(kluch);
    if (r.tema === KLUCH_NESIGUREN) expect(r.butoni.map((b) => b.kam)).not.toContain(kluch);
  });
  it.each(CHUZHDI)("„%s“ не е обща тема", (x) => expect(tema(x)).toBe(KLUCH_NERAZBRAN));
});

describe("отговорите", () => {
  const vsichki = OBSHTI.flatMap((x) =>
    [GOST, VLYAZAL, BEZ_CHISLA].flatMap((k) =>
      [NACHALO, { ...NACHALO, posledno: KLUCH_NESIGUREN }].map((s) => ({ x, k, otg: x.otgovor(k, s, "") })),
    ),
  );
  const tekstNa = (otg: (typeof vsichki)[number]["otg"]) => otg.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

  it("ключовете са уникални, етикетите до 30 знака", () => {
    expect(new Set(OBSHTI.map((x) => x.kluch)).size).toBe(OBSHTI.length);
    for (const x of OBSHTI) expect(x.etiket.length, x.kluch).toBeLessThanOrEqual(30);
  });
  it("има поне един блок, до 6 бутона и най-много един главен", () => {
    for (const { x, otg } of vsichki) {
      expect(otg.blokove.length, x.kluch).toBeGreaterThan(0);
      expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
      expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
      for (const b of otg.butoni) {
        expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
        expect(!!b.kam !== !!b.deistvie, b.tekst).toBe(true);
      }
    }
  });
  it("текстът е кратък и без забраненото", () => {
    for (const { x, otg } of vsichki) {
      const tekst = tekstNa(otg);
      expect(tekst.split(/\s+/).length, x.kluch).toBeLessThanOrEqual(x.kluch === "poveritelnost" ? 90 : 75);
      expect(tekst, x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|да се чуем ли|undefined|null/i);
    }
  });
  it("за данните казва какво става и с пратеното до Ивайло", () => {
    const tekst = (k: Kontekst) => tekstNa(p.temaPoKluch("poveritelnost")!.otgovor(k, NACHALO, ""));
    for (const k of [GOST, VLYAZAL]) expect(tekst(k)).toContain("6 месеца");
    expect(tekst(VLYAZAL)).toContain("с името, града и телефона от профила ти");
    expect(tekst(VLYAZAL)).toContain("банкови сметки и ЕГН");
    for (const k of [GOST, VLYAZAL]) expect(tekst(k)).toContain("въпросът остава в помощника без личните ти данни");
    expect(tekst(GOST)).not.toContain("профила ти");
  });
  it("фирмен имейл и пари за реклама: разходите са на партньора", () => {
    for (const x of ["ще ми дадете ли фирмен имейл", "поемате ли ми рекламата", "връщате ли ми парите за рекламата"]) {
      const r = p.otgovori({ tekst: x }, NACHALO, VLYAZAL);
      expect(r.tema, x).toBe("reshava-ivailo");
      expect(tekstNa(r), x).toContain("Разходите са твои");
    }
  });
  it("„не се вижда при мен“ след въпрос за клиент говори за клиента, иначе за страницата", () => {
    const x = p.temaPoKluch("tehnicheski-problem")!;
    const sled = (posledno: string | null) => tekstNa(x.otgovor(VLYAZAL, { ...NACHALO, posledno }, "а защо не се вижда при мен"));
    for (const x of ["statusi", "sa-napomnyane"]) expect(sled(x), x).toContain("Статусът се сменя");
    expect(sled(null)).not.toContain("Статусът се сменя");
  });
  it("„не разбрах“ не е жалба", () => {
    for (const x of ["не разбрах", "нищо не разбрах"]) expect(tema(x), x).not.toBe("oplakvane");
    expect(tema("не ме разбра")).toBe("oplakvane");
  });
  it("само материалите и връзката с него пращат при Ивайло с главен бутон", () => {
    for (const kluch of ["logo-materiali", "chovek"]) {
      const glaven = p.temaPoKluch(kluch)!.otgovor(VLYAZAL, NACHALO, "").butoni.find((b) => b.glaven);
      expect(glaven?.deistvie, kluch).toEqual({ vid: "ivailo" });
    }
    for (const kluch of ["reshava-ivailo", "podpartnyori", "ekskluzivnost", "konkurenti", "ezik-angliiski"]) {
      expect(p.temaPoKluch(kluch)!.otgovor(VLYAZAL, NACHALO, "").butoni.map((b) => b.tekst), kluch).not.toContain("Питай Ивайло");
    }
  });
});
