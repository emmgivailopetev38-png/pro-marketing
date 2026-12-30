// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ANALIZ, evro, MIN_CENA } from "@/lib/site/targovci";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import { BEZ_LINK, GOST, NACHALO, pomoshtnik, type Kontekst, type Otgovor } from "../index";
import { RAZGOVOR } from "./razgovor";
import { RAZGOVOR_CHAT } from "./razgovor-chat";
import { RAZGOVOR_KP } from "./razgovor-kp";
import { RAZGOVOR_NOVI } from "./razgovor-novi";
import { VAPROS_BRANSH } from "./razgovor-pomni";

const BEZ_CHISLA: Kontekst = {
  vlyazal: true,
  ime: "Мария",
  imeCyalo: "Мария Примерова",
  grad: "Пловдив",
  linkPrezentacia: "https://promarketing.pw/r/primer",
  linkNachalo: "https://promarketing.pw/r/primer2",
  chisla: null,
};
const S_CHISLA: Kontekst = {
  ...BEZ_CHISLA,
  chisla: { klienti: 3, vPregovori: 2, zatvoreni: 1, procent: 10, nachisleno: 250, izplateno: 0, zaIzplashtane: 250, posledni: [], linkove: 1, klikove: 4 },
};
const KONTEKSTI: [string, Kontekst][] = [["гост", GOST], ["влязъл без числа", BEZ_CHISLA], ["влязъл с числа", S_CHISLA]];

const POZNAVA: Record<string, string[]> = {
  "kak-se-predstavyam": ["Как да се представя?", "мога ли да кажа че съм от вашия екип", "kak da se predstavq", "кой съм аз като се обадя", "да казвам ли че съм ваш служител", "мога ли да кажа че съм ваш клиент и съм доволен", "представяне пред фирма", "кажи ми как да се представя по телефона", "партньор ли съм или търговец", "как да се предтавя"],
  "kak-zapochvam": ["Какво да кажа на собственика?", "как да започна разговора", "kakvo da mu kaja", "не знам как да му обясня", "какво да кажа първо", "как да заговоря собственика", "първото изречение какво е", "как да запчна разговора", "какво да кажа"],
  // всички изречения и съседните теми: skript-chat.test.ts
  "skript-chat": ["скрипт за чат", "какво да питам в чата", "въпроси към клиента в чата", "как да го запиша по чат", "skript za chat", "kakvo da go pitam v chata"],
  "kakvo-da-pitam": ["какво да го питам", "кви въпроси да задам", "как да разбера дали му трябва", "kakvi vaprosi da zadam", "какви въпроси към собственика", "как да открия нуждата", "какво да питам клиента", "какви вапроси да му задам"],
  "kakvo-ne-obeshtavam": ["какво не обещавам", "какво мога да обещая", "kakvo da ne obeshtavam", "мога ли да обещая резултат", "мога ли да гарантирам на клиента", "какво не трябва да казвам", "какво не обештавам"],
  vazrazhenia: ["клиентът възразява", "възражения", "vazrajeniq", "какво да му отговоря", "клиентът казва нещо странно", "klienta kaza che si ima chovek za tova", "не е убеден как да го убедя", "клиентът се дърпа", "вазражение"],
  "klient-pita-cena": ["клиентът пита колко струва", "клиентът пита за цена", "klienta pita kolko struva", "собственикът иска да знае цената", "ако ме пита за цената", "каква цена да му кажа", "пита ме колко пари е", "клиентът пита за цената какво да му кажа", "клинтът пита за цената", "а колко ще плати тя", "колко ще плати той"],
  "klient-iska-oferta": ["клиентът иска оферта", "klienta iska oferta", "кой прави офертата", "иска да му пратя оферта", "каза прати ми оферта", "аз ли пиша офертата", "клиентът иска офрета"],
  "klient-iska-demo": ["клиентът иска да види демо", "iska demo", "ще направите ли демо точно за моя клиент", "как да му покажа как изглежда", "кога се прави демото", "може ли демо преди консултацията", "клентът иска демо"],
  "kolko-obyasnyavam": ["колко да обяснявам", "kolko da obqsnqvam", "трябва ли да му обясня всичко", "колко да говоря с клиента", "пита ме неща които не знам", "иска подробности", "не мога да им обясня всичко", "колко да обеснявам"],
  napregnato: ["разговорът стана напрегнат", "клиентът се ядоса", "klienta se qdosa", "беше груб с мен", "нагруби ме", "затвори ми телефона", "да споря ли с него", "напрегнъто стана"],
  "klient-se-strahuva": ["страхува се от AI", "не вярва на AI", "ne vqrva na ai", "страх го е от изкуствен интелект", "клиентът се бави с отговора", "притеснява го AI", "клиентът не иска AI", "страхоа се от AI"],
  "mozhete-li-tova": ["можете ли да направите точно това", "mojete li da napravite tova", "клиентът иска нещо специално", "може ли да се направи такова нещо", "правили ли сте такова нещо", "клиентът иска система за паркинг", "можете ли да напрявите това"],
  otstapka: ["може ли отстъпка", "клиентът иска отстъпка", "ima li otstapka", "може ли за 1000 евро", "иска по-евтино", "пазари се", "може ли да дам част от моята комисионна", "има ли оттстъпка"],
  "az-kazvam-cena": ["мога ли сам да определя цената", "мога ли аз да кажа цена", "moga li da vdigna cenata", "кой определя цената", "да му кажа ли цената", "мога ли да сложа надценка", "мога ли да опредля цената сам", "а мога ли да му кажа 2000", "мога ли да му кажа 4000 евро", "може ли да кажа 2000"],
  "kazvam-li-procenta": ["да казвам ли че взимам процент", "da kaja li che vzimam procent", "пита ме какво печеля аз", "да крия ли комисионната", "казах на клиента че взимам процент", "клиентът знае ли за процента ми", "да казвам ли за комисионата"],
  "s-kakvo-po-dobri": ["с какво сте по-добри", "s kakvo ste po-dobri", "защо да избере вас", "с какво се различавате от другите", "има оферта от друга фирма", "какви са ви предимствата", "с какво сте подобри от другите"],
  "ai-act": ["европейският закон за AI", "пита за AI Act", "ai act", "законно ли е да ползва AI", "zakona za ai", "ще го глобят ли", "европеиския закон за аи"],
  "koi-prodava": ["кой продава", "аз ли трябва да го продавам AI", "koi prodava", "кой води срещата", "аз ли затварям сделката", "кой ще говори с клиента", "трябва ли аз да водя срещата", "кой прави консултацията", "кой прудава"],
};

const NE_E: [string, string[]][] = [
  ["klient-pita-cena", ["колко взимам", "колко получавам", "цените", "колко струва да участвам", "каква е цената"]],
  ["klient-iska-demo", ["имате ли демо за автосервиз", "демо за салон за красота", "искам линк към демо"]],
  ["klient-iska-oferta", ["дай пост за офертите"]],
  ["az-kazvam-cena", ["кой определя комисионната"]],
  ["koi-prodava", ["какво продавате", "кога му звъните", "трябва ли да звъня"]],
  ["kak-zapochvam", ["от къде да започна", "как да започна", "искам да говоря с човек", "клиентът каза че е скъпо какво да кажа на собственика"]],
  ["kakvo-da-pitam", ["какво да те питам", "кого да питам", "имам въпрос"]],
  ["kak-se-predstavyam", ["мога ли да ползвам логото ви"]],
  ["vazrazhenia", ["клиентката има хотел, пита за камери", "клиентът пита за чатбот", "клиентът се отказа", "клиентът вече е записан", "клиентът плати вчера кога идват моите"]],
  ["otstapka", ["клиентът каза че другаде е по-евтино"]],
  ["klient-se-strahuva", ["страх ме е да звънна", "притеснявам се да звъня"]],
  ["mozhete-li-tova", ["можете ли да ми смените името в профила", "правите ли сайтове"]],
];

const tekstNa = (otg: Otgovor): string =>
  otg.blokove.map((b) => (b.vid === "tekst" || b.vid === "gotov" ? b.tekst : b.vid === "spisak" ? b.redove.join("\n") : "")).join("\n");

describe("какво да кажа", () => {
  it.each(Object.entries(POZNAVA).flatMap(([kluch, z]) => z.map((x) => [x, kluch])))("„%s“ → %s", (tekst, kluch) => {
    expect(pomoshtnik.otgovori({ tekst }, NACHALO, GOST).tema).toBe(kluch);
    expect(pomoshtnik.otgovori({ tekst }, NACHALO, S_CHISLA).tema).toBe(kluch);
  });

  it.each(NE_E.flatMap(([kluch, z]) => z.map((x) => [x, kluch])))("„%s“ не е %s", (tekst, kluch) => {
    expect(pomoshtnik.otgovori({ tekst }, NACHALO, GOST).tema).not.toBe(kluch);
  });

  it("всяка обща тема има поне 6 изречения", () => {
    // новите са в razgovor-novi.test.ts, първите отговори в чата са в kopirait.test.ts
    const drugade = new Set([...RAZGOVOR_KP, ...RAZGOVOR_NOVI, ...RAZGOVOR_CHAT].map((x) => x.kluch));
    for (const x of RAZGOVOR.filter((y) => !drugade.has(y.kluch))) expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
  });
});

describe("отговорите", () => {
  it.each(RAZGOVOR.map((x) => [x.kluch, x] as const))("%s работи за гост и за влязъл", (_kluch, x) => {
    expect(x.etiket.length).toBeLessThanOrEqual(30);
    for (const [koi, k] of KONTEKSTI) {
      for (const f of [x.otgovor, x.otgovorPak]) {
        if (!f) continue;
        for (const bransh of [null, "avtoservizi", "hoteli", "nyama-takav"]) {
          const otg = f(k, { ...NACHALO, bransh }, "");
          const tekst = tekstNa(otg);
          expect(otg.blokove.some((b) => b.vid === "tekst" && b.tekst.length > 0), koi).toBe(true);
          expect(otg.butoni.length, koi).toBeGreaterThanOrEqual(2);
          expect(otg.butoni.length, koi).toBeLessThanOrEqual(6);
          expect(otg.butoni.filter((b) => b.glaven).length, koi).toBeLessThanOrEqual(1);
          expect(new Set(otg.butoni.map((b) => b.kam ?? b.tekst)).size, koi).toBe(otg.butoni.length);
          for (const b of otg.butoni) {
            expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
            expect(b.kam, "бутон към самата тема").not.toBe(x.kluch);
            if (b.kam) expect(pomoshtnik.temaPoKluch(b.kam), `липсва тема ${b.kam}`).toBeDefined();
          }
          expect(tekst).not.toMatch(/[—–]|\{LINK\}|Petev\.ai|чуем ли|30 дни|доволен клиент/u);
          for (const b of otg.blokove) if (b.vid === "gotov") expect(b.gotovZaPrashtane).toBe(!b.tekst.includes(BEZ_LINK));
        }
      }
    }
  });

  it("за всеки бранш има първи въпрос и той влиза в отговора", () => {
    expect(Object.keys(VAPROS_BRANSH).sort()).toEqual(KLIENTI_BRANSHOVE.map((b) => b.id).sort());
    for (const kluch of ["kak-zapochvam", "kakvo-da-pitam"]) {
      const otg = pomoshtnik.otgovori({ kam: kluch }, { ...NACHALO, bransh: "avtoservizi" }, BEZ_CHISLA);
      expect(tekstNa(otg)).toContain(VAPROS_BRANSH.avtoservizi);
    }
  });

  it("демото е за бранша, за който говорим", () => {
    const otg = pomoshtnik.otgovori({ kam: "klient-iska-demo" }, { ...NACHALO, bransh: "hoteli" }, BEZ_CHISLA);
    expect(otg.blokove).toContainEqual(expect.objectContaining({ vid: "vzemi-link", cel: "/demo/hotel" }));
  });

  it("влезлият вижда колко негови клиенти са в разговор", () => {
    expect(tekstNa(pomoshtnik.otgovori({ kam: "koi-prodava" }, NACHALO, S_CHISLA))).toContain("2 твои клиенти имат оферта от нас");
    expect(tekstNa(pomoshtnik.otgovori({ kam: "koi-prodava" }, NACHALO, GOST))).not.toContain("твои клиенти");
  });

  it("за „Маркетинг с AI“ първо се пита за рекламите", () => {
    const vaprosi = (bransh: string, k: Kontekst) => tekstNa(pomoshtnik.otgovori({ kam: "kakvo-da-pitam" }, { ...NACHALO, bransh }, k));
    expect(vaprosi("fitnes", BEZ_CHISLA)).toContain(ANALIZ[1].pitai.replace("ви клиенти", "Ви клиенти"));
    expect(vaprosi("avtoservizi", BEZ_CHISLA)).not.toContain("Пускате ли реклами");
    expect(vaprosi("fitnes", BEZ_CHISLA)).toContain("Какво да питаш");
    expect(vaprosi("fitnes", GOST)).not.toContain("„Материали“");
  });

  it("помни ресторанта, макар да го няма в общия списък", () => {
    const otg = pomoshtnik.otgovori({ kam: "kak-zapochvam" }, { ...NACHALO, branshTema: "bransh-restoranti" }, BEZ_CHISLA);
    expect(tekstNa(otg)).toContain("докато залата е пълна");
  });

  it("под минимума казва „не“, над него цената я дава екипът", () => {
    const cena = (tekst: string) => tekstNa(pomoshtnik.otgovori({ tekst }, NACHALO, BEZ_CHISLA));
    expect(cena("мога ли да му кажа 2000")).toMatch(new RegExp(`^Не\\. Под ${evro(MIN_CENA)}`, "u"));
    expect(cena("мога ли да му кажа 4000 евро")).toContain("Точната цена я дава екипът в офертата");
  });

  const tema = (kluch: string) => RAZGOVOR.find((x) => x.kluch === kluch)!;
  it("„какво да му отговоря“ след възражение дава неговия текст", () => {
    for (const [kluch, vapros] of [["vazrazhenia", "и какво да му отговоря"], ["kak-zapochvam", "какво да му кажа"]]) {
      const otg = tema(kluch).otgovor(BEZ_CHISLA, { ...NACHALO, posledno: "kp-skapo" }, vapros);
      expect(tekstNa(otg)).toContain("сумата е сериозна");
      expect(tekstNa(tema(kluch).otgovor(BEZ_CHISLA, { ...NACHALO, posledno: "kp-skapo" }, ""))).not.toContain("сумата е сериозна");
    }
  });

  it("след „каза да“ идва поканата за среща", () => {
    expect(tekstNa(tema("kak-zapochvam").otgovor(BEZ_CHISLA, { ...NACHALO, posledno: "klient-kaza-da" }, "какво да му кажа"))).toMatch(/прати му поканата[\s\S]*https:/u);
  });

  it("на чакащ и на отказал не се пише като на непознат", () => {
    const sled = (posledno: string) => tekstNa(tema("kak-zapochvam").otgovor(BEZ_CHISLA, { ...NACHALO, posledno }, "какво да му кажа"));
    expect(sled("klient-ne-vdiga")).toMatch(/Докато чака[\s\S]*https:/u);
    expect(sled("klient-otkaza")).toContain("не му пиши пак");
  });

  it("„по-просто“ след цената е цената с едно изречение", () => {
    for (const kluch of ["kak-zapochvam", "prosto-obyasnenie"]) {
      const otg = tema(kluch).otgovor(BEZ_CHISLA, { ...NACHALO, posledno: "kp-kolko-struva" }, "а на него как да му го кажа по-просто");
      expect(tekstNa(otg), kluch).toBe(`Кажи му: „От ${evro(MIN_CENA)} без ДДС, на 2 части. Точната цена е в офертата, след безплатната консултация.“`);
    }
  });
});
