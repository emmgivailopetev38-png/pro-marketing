// @vitest-environment node
import { describe, expect, it } from "vitest";
import { GOST, NACHALO, pomoshtnik, type Blok, type Kontekst } from "../index";
import { PRODUKT } from "./produkt";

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
  "pr-ai-agent": ["как работи AI агентът", "kak raboti ai agenta", "какво може агентът", "имате ли AI агенти", "как да му обясня какво е AI агент с прости думи", "за какво е агнетът", "AI агент"],
  "pr-glasov-agent": ["имате ли гласов агент", "glasov agent", "гласовия агент какво прави", "AI вдига телефона", "кой отговаря на обажданията", "глсов агент", "рецепционист"],
  "glasov-agent-chuy": ["къде да чуе гласовия агент", "искам да чуя гласовия агент", "има ли номер на който да звънне и да пробва", "как звучи агентът", "може ли да пробва гласовия агент", "пусни му агента да го чуе", "запис на гласовия агент имате ли"],
  "pr-ne-znae": ["ако не знае отговора", "ако агентът не знае отговора", "ako ne znae otgovora", "ами ако ботът не знае", "какво става ако AI не знае отговора", "ако не може да отговори на клиента"],
  "pr-zapis-razgovori": ["записва ли разговорите", "записват ли се обажданията", "законно ли е AI да вдига телефона", "знаят ли хората че говорят с AI", "агентът записва ли разговора", "какво остава след обаждането", "zapisvat li se obajdaniqta"],
  "pr-chatbot": ["чатбот", "chatbot", "правите ли чат бот", "бот за Messenger", "отговаря ли на съобщенията сам", "бот за месинджърр", "бот за вайбър"],
  "pr-crm": ["имате ли CRM", "CRM системата", "crm sistema", "система за клиентите", "каква система правите", "CRM ситемата", "за какво служи CRM"],
  "pr-avtomatizacia": ["какво може да се автоматизира", "kakvo moje da se avtomatizira", "каква е ползата", "какво поема AI", "примери за автоматизация", "какво се автомтизира", "кои процеси"],
  "pr-kak-raboti": ["как работи системата", "kak raboti sistemata", "как го правите", "какво трябва от клиента", "обучавате ли екипа му", "какъв е процесът", "как работи ситемата"],
  "pr-konsultacia": ["какво става на консултацията", "kolko trae konsultaciqta", "колко трае срещата", "безплатна ли е консултацията", "какво да подготви за срещата", "как протича конслтацията", "как минава срещата", "консултация", "консултацията"],
  "pr-reklami": ["правите ли реклами", "pravite li reklami", "рекламен бюджет", "реклама в google", "реклама във Facebook правите ли", "рекламн бюджет", "клиентът иска реклама"],
  "pr-kameri": ["AI на камерите", "ai kameri", "камерите в магазина", "кражби в магазина", "камери с AI", "AI на камрите", "следи ли касата", "камери за магазин", "имате ли камери за магазин"],
  "pr-kibersigurnost": ["киберсигурност", "kibersigurnost", "хакнаха го", "проверка на сигурността на сайта", "кибер защита", "кибер сигурнст", "проверка на сигурността"],
  "pr-balgarski": ["говори ли български", "govori li balgarski", "говори ли английски", "на какъв език говори", "звучи ли като робот", "говори ли българси", "на турски може ли"],
  "pr-softuer": ["с кой софтуер се свързва", "s koi softuer raboti", "с какъв софтуер работи", "свързва се с shopify", "с какви програми се връзва", "с кой софтуеър се свързва", "hubspot"],
  "pr-sait": ["трябва ли сайт", "trqbva li sait", "трябва ли му сайт", "ако няма сайт", "сайтът му е стар", "без сайт може ли", "нуждн ли е сайт"],
  "pr-greshka": ["прави ли грешки", "pravi li greshki", "ако агентът сгреши", "кой го проверява", "халюцинира ли", "агентът сбърка", "ако агнетът сгреши"],
  "pr-hora": ["колко хора заменя", "kolko hora zamenq", "колко души заменя", "ще измести хората", "замества секретарката", "ще замени служителите", "колко чвека заменя"],
  "pr-studeni": ["студено звънене", "studeno zvunene", "звъни ли на непознати", "агентът да звъни по списък", "студенно звънене", "кол център", "ai звъни ли сам"],
  "pr-danni": ["кой вижда данните", "sigurni li sa dannite", "сигурност на данните", "сигурни ли са даните", "защита на данните", "достъп до данните", "защитени ли са данните"],
  "pr-gdpr": ["GDPR за клиента", "gdpr za firmata", "клауза за поверителност", "спазвате ли GDPR", "лични данни в системата", "по GDPR ли е", "лчни данни в системата"],
  "pr-poddrazhka": ["кой го поддържа", "obnovqvate li sistemata", "кой го оправя", "обновявате ли системата", "какво включва поддръжката", "кой го подържа", "техническа поддръжка"],
  "pr-firma": ["ЕИК", "eik", "данни на фирмата ви", "как се казва фирмата", "фирмени данни", "кой е Ивайло Петев", "кои сте вие", "фирмните ви данни", "откога съществува фирмата", "колко души сте в екипа", "с кого си имам работа", "клиентът пита кой стои зад това", "koi e ivailo"],
};

const NE_E: [string, string][] = [
  ["как работи програмата", "pr-kak-raboti"],
  ["как работи линкът", "pr-kak-raboti"],
  ["трябва ли аз да звъня", "pr-studeni"],
  ["данните ми къде отиват", "pr-danni"],
  ["мога ли да пусна реклама с моя линк", "pr-reklami"],
  ["как работи програмата", "pr-ai-agent"],
  ["ти бот ли си", "pr-chatbot"],
  ["клиентът не отговаря на съобщенията", "pr-chatbot"],
  ["дай ми пост за пропуснати обаждания", "pr-glasov-agent"],
  ["искам среща с Ивайло", "pr-firma"],
  ["сгреших в бележката", "pr-greshka"],
  ["страхува се че AI ще вземе работата на хората му", "pr-hora"],
];

const pitai = (tekst: string, k = GOST) => pomoshtnik.otgovori({ tekst }, NACHALO, k);
const REDOVE = Object.entries(POZNAVA).flatMap(([kluch, l]) => l.map((x) => [x, kluch] as const));
const tekstNa = (b: Blok[]) => b.flatMap((x) => (x.vid === "tekst" || x.vid === "gotov" ? [x.tekst] : x.vid === "spisak" ? x.redove : [])).join("\n");

describe("въпросите за продукта се познават", () => {
  it.each(REDOVE)("„%s“ → %s", (x, kluch) => {
    expect(pitai(x).tema).toBe(kluch);
    expect(pitai(x, VLYAZAL).tema).toBe(kluch);
  });
  it.each(PRODUKT.map((x) => [x.etiket, x.kluch] as const))("етикетът „%s“ води до него", (x, kluch) => {
    // „Какво е AI агент“ може да отговори и речникът: същото с едно изречение и бутон насам
    const r = pitai(x);
    expect(r.tema === kluch || r.butoni.some((b) => b.kam === kluch), `${x} → ${r.tema}`).toBe(true);
  });
  it.each(NE_E)("„%s“ не е %s", (x, kluch) => expect(pitai(x).tema).not.toBe(kluch));
  it("всяка тема има поне 6 изречения и ключ с pr- (само „чуй агента“ е под името си от решенията)", () => {
    for (const x of PRODUKT) {
      expect(POZNAVA[x.kluch]?.length ?? 0, x.kluch).toBeGreaterThanOrEqual(6);
      expect(x.kluch).toMatch(/^(pr-|glasov-agent-chuy$)/);
    }
  });
});

describe("отговорите", () => {
  it("за годините и хората във фирмата няма измислено число (решение 85)", () => {
    for (const x of ["откога съществува фирмата", "колко души сте в екипа", "ot koga ste"]) {
      const r = pitai(x);
      expect(r.tema, x).toBe("pr-firma");
      expect(tekstNa(r.blokove), x).toContain("Работите с истински екип");
      expect(tekstNa(r.blokove), x).not.toMatch(/\d+ (години|души|човека)|питай Ивайло/);
      expect(r.butoni.some((b) => b.deistvie?.vid === "ivailo"), x).toBe(false);
    }
    expect(tekstNa(pitai("кой е Ивайло Петев").blokove)).not.toContain("Работите с истински екип");
  });
  it("гласовият агент се чува от публичната страница, номер за проба няма", () => {
    for (const x of ["къде да чуе гласовия агент", "агента как звучи може ли да го чуя"]) {
      const r = pitai(x);
      expect(tekstNa(r.blokove), x).toContain("„Чуй как звучи“");
      expect(r.butoni.some((b) => b.deistvie?.vid === "stranica" && b.deistvie.adres.startsWith("/glasov-ai-agent")), x).toBe(true);
    }
  });
  it("„а рецепционистката“ след „ще измести ли хората“ е за хората", () => {
    const r = pomoshtnik.otgovori({ tekst: "а рецепционистката" }, { ...NACHALO, posledno: "kp-zamenya-hora" }, GOST);
    expect(r.tema).toBe("pr-hora");
    const pak = pomoshtnik.otgovori({ tekst: "а рецепционистката" }, { ...NACHALO, posledno: "pr-hora" }, GOST);
    expect(tekstNa(pak.blokove)).toContain("И тя остава");
  });
  it("камери за друг бранш: не обещаваме същото като в магазин", () => {
    const r = pomoshtnik.otgovori({ tekst: "пита за камери" }, { ...NACHALO, bransh: "hoteli" }, GOST);
    expect(r.tema).toBe("pr-kameri");
    expect(tekstNa(r.blokove)).toContain("не обещавай същото");
    expect(tekstNa(pitai("камери за хотел").blokove)).toContain("не обещавай същото");
    expect(tekstNa(pitai("камери за магазин").blokove)).not.toContain("не обещавай същото");
  });
  it("„вече си има чатбот“ е възражение", () => expect(pitai("каза че вече си има чатбот").tema).not.toBe("pr-chatbot"));
  it("блок, бутони, етикети, език и нищо обещано", () => {
    for (const x of PRODUKT)
      for (const k of [GOST, BEZ_CHISLA, VLYAZAL]) {
        const otg = x.otgovor(k, NACHALO, "");
        expect(x.etiket.length, x.etiket).toBeLessThanOrEqual(30);
        expect(otg.blokove.some((b) => b.vid === "tekst"), x.kluch).toBe(true);
        expect(otg.butoni.length, x.kluch).toBeGreaterThanOrEqual(2);
        expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
        expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
        for (const b of otg.butoni) {
          expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
          if (b.kam) expect(pomoshtnik.temaPoKluch(b.kam), `${x.kluch} → ${b.kam}`).toBeDefined();
        }
        expect(tekstNa(otg.blokove), x.kluch).not.toMatch(/[—–]|Petev\.ai|гарант|с Ивайло|да се чуем ли|undefined|null/i);
      }
  });
});
