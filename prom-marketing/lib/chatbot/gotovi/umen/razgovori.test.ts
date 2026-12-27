// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NACHALO, type Rezultat, type Sastoyanie } from "../tipove";
import { sastoyanieSchema } from "../zapis";
import { umen } from "./index";

/** Стъпка: написаното (или „@ключ“ за бутон), кой слой отговаря и с кой ключ. */
type Stapka = [string, NonNullable<Rezultat["pat"]>, string];

/** Минава разговора както прозорецът: състоянието пътува през JSON. */
function govori(...redove: string[]): Rezultat[] {
  let s: Sastoyanie = NACHALO;
  return redove.map((t) => {
    const { yadro, pokazano } = umen.reshi(t.startsWith("@") ? { kam: t.slice(1) } : { tekst: t }, s);
    expect(sastoyanieSchema.parse(pokazano.sastoyanie), t).toStrictEqual(pokazano.sastoyanie);
    expect([pokazano.spri, pokazano.bezForma], t).toEqual([yadro.spri, yadro.bezForma]);
    s = JSON.parse(JSON.stringify(pokazano.sastoyanie)) as Sastoyanie;
    return pokazano;
  });
}
const nadpisi = (r: Rezultat): string[] => r.butoni.map((b) => b.tekst);
const obshto = (kluch: string): string => umen.yadroZa({ kam: kluch }).tekst;

const RAZGOVORI: Record<string, Stapka[]> = {
  "демо, после цената му": [["Искам демо", "yadro", "demo"], ["А колко струва", "aspekt", "demo:cena"]],
  "цената на гласовия агент три пъти": [
    ["гласов агент", "yadro", "glasov-agent"], ["а колко струва", "aspekt", "glasov-agent:cena"], ["а колко струва", "yadro", "ceni"], ["а колко струва", "povtor", "povtor"],
  ],
  "киберсигурност и поправка": [
    ["А кибер сигурност имате ли", "yadro", "kibersigurnost"], ["А кибер сигурност имате ли", "yadro", "kibersigurnost"], ["Като услуга имам предвид", "popravka", "popravka"],
  ],
  "два въпроса": [["колко струва и за колко време", "dve", "ceni+srok"], ["колко струва и за колко време", "povtor", "povtor"]],
  "два въпроса за една тема": [["чатбот, колко струва и за колко време", "dve", "chat-agent:cena+chat-agent:srok"], ["да", "saglasie", "zapisvane"]],
  "две услуги": [["правите ли сайтове и реклами", "dve", "sait+reklami"], ["колко струва", "aspekt", "reklami:cena"]],
  "отказ от две теми не е два въпроса": [["нямам нужда от crm и реклами", "yadro", "crm"]],
  "плах отговор, после друго": [["реклми", "plah", "reklami"], ["друго", "saglasie", "drugo"], ["друго", "nerazbran", "nerazbran"]],
  "две сгрешени букви": [["цнеа", "blizki", "ceni"], ["да", "saglasie", "zapisvane"]],
  "водачът с бутони": [
    ["@koe-e-za-men", "vodach", "vodach"], ["@vodach:salon", "buton", "vodach:salon"], ["@vodach:salon:telefon", "buton", "vodach:salon:telefon"],
    ["@vodach:salon:telefon:mnogo", "buton", "vodach:salon:telefon:mnogo"], ["да", "saglasie", "zapisvane"],
  ],
  "водачът с писане": [
    ["кое е за мен", "vodach", "vodach"], ["имам салон", "vodach", "vodach:salon"], ["пропускам обаждания", "vodach", "vodach:salon:telefon"],
    ["десетки на ден", "vodach", "vodach:salon:telefon:mnogo"], ["а колко струва", "aspekt", "glasov-agent:cena"],
  ],
  "не знам какво ми трябва": [["не знам какво ми трябва", "vodach", "vodach"]],
  "препоръка за казан бранш": [["какво препоръчвате за салон", "vodach", "vodach:salon"]],
  "въпрос по средата на водача": [["не знам какво ми трябва", "vodach", "vodach"], ["колко струва", "yadro", "ceni"], ["@vodach", "buton", "vodach"], ["клиника", "vodach", "vodach:klinika"]],
  "отказ по средата на водача": [["кое е за мен", "vodach", "vodach"], ["спрете да ми пишете", "zakon", "iztrii-danni"]],
  "тръгване по средата на водача": [["кое е за мен", "vodach", "vodach"], ["престнете", "nerazbran", "nerazbran"]],
  "здравей два пъти": [["здравей", "yadro", "pozdrav"], ["здравей", "yadro", "pozdrav"]],
  "благодаря два пъти": [["благодаря", "yadro", "blagodarya"], ["благодаря", "yadro", "blagodarya"]],
  "запиши ме два пъти": [["запиши ме", "yadro", "zapisvane"], ["запиши ме", "yadro", "zapisvane"]],
  "същата тема с подробности": [["имам салон", "yadro", "salon"], ["имам салон с 3 стола и клиентите не идват", "yadro", "salon"]],
  "същото изречение за темата": [["имам салон", "yadro", "salon"], ["имам салон", "povtor", "povtor"]],
  "шега, непознато и пак непознато": [["разкажи виц", "zakachka", "zakachka"], ["абвгд", "nerazbran", "nerazbran"], ["ежзи", "nerazbran", "nerazbran"]],
  "въпросът се пренася към нова тема": [
    ["чатбот", "yadro", "chat-agent"], ["за колко време", "aspekt", "chat-agent:srok"], ["а за гласов агент?", "aspekt", "glasov-agent:srok"], ["а за хотел?", "aspekt", "hotel:srok"],
  ],
  "първо цената, после за какво": [["колко струва", "yadro", "ceni"], ["а за чатбот?", "aspekt", "chat-agent:cena"]],
  "цената четири пъти": [["колко струва", "yadro", "ceni"], ["колко струва", "yadro", "ceni"], ["колко струва", "povtor", "povtor"]],
  "crm отвсякъде": [
    ["crm", "yadro", "crm"], ["а работи ли с моя софтуер", "aspekt", "crm:integracii"], ["а кой го поддържа", "aspekt", "crm:poddrazhka"], ["а как работи", "aspekt", "crm:kak"], ["покажи пример", "aspekt", "crm:primer"],
  ],
  "болка в бранш": [["в салона губим обаждания", "bolka", "bolka:salon:glasov-agent"], ["в салона губим обаждания", "yadro", "glasov-agent"], ["в салона губим обаждания", "povtor", "povtor"]],
  "автосервиз с изпуснати обаждания": [["имам автосервиз и изпускам обаждания", "bolka", "bolka:serviz:glasov-agent"], ["колко струва", "aspekt", "glasov-agent:cena"]],
  "болка и „да“": [["салон и чатбот", "bolka", "bolka:salon:chat-agent"], ["да", "saglasie", "zapisvane"]],
  "клетка и „да“": [["гласов агент", "yadro", "glasov-agent"], ["колко струва", "aspekt", "glasov-agent:cena"], ["да", "saglasie", "zapisvane"]],
  "клетка и „не“": [["гласов агент", "yadro", "glasov-agent"], ["колко струва", "aspekt", "glasov-agent:cena"], ["не, благодаря", "zakon", "otkaz"]],
  "поправка без следа": [["сайт", "yadro", "sait"], ["не това питах", "popravka", "popravka"], ["друго", "saglasie", "drugo"]],
  "поправка с темата и „да“": [["имам предвид сайт", "popravka", "popravka"], ["да", "saglasie", "sait"]],
  "поправка и избор по ред": [["не те питах за цената, а за срока", "popravka", "popravka"], ["първото", "saglasie", "srok"]],
  "повторение и избор по име": [["колко струва и за колко време", "dve", "ceni+srok"], ["колко струва и за колко време", "povtor", "povtor"], ["колко струва?", "saglasie", "ceni"]],
  "търсене в сайта": [["покажете нещо готово", "tarsene", "tarsene"], ["колко струва", "yadro", "ceni"]],
  "отговор за демо и агент": [["имате ли демо и колко е цената на гласовия агент", "dve", "demo+glasov-agent:cena"]],
  "гаранция и срок": [["гаранция и срок", "dve", "garancia+srok"]],
  "обиден човек не чува, че отговорът е същият": [["ти си идиот", "yadro", "obida"], ["ти си идиот", "yadro", "obida"]],
  "тежкото минава пред списъка": [["реклми", "plah", "reklami"], ["друго", "saglasie", "drugo"], ["искам човек", "yadro", "chovek"]],
  "номер след клетка": [["гласов агент", "yadro", "glasov-agent"], ["колко струва", "aspekt", "glasov-agent:cena"], ["0888 123 456", "zakon", "ostaven-kontakt"]],
  "тема от бутон, въпрос с писане": [["@sait", "buton", "sait"], ["за колко време", "aspekt", "sait:srok"]],
  "клетка от бутон": [["@glasov-agent:cena", "buton", "glasov-agent:cena"], ["а за колко време", "aspekt", "glasov-agent:srok"]],
  "без интерес след клетка": [["чатбот", "yadro", "chat-agent"], ["колко струва", "aspekt", "chat-agent:cena"], ["нямам интерес", "yadro", "yasno"]],
};

describe("разговорите", () => {
  it("са поне 40", () => expect(Object.keys(RAZGOVORI).length).toBeGreaterThanOrEqual(40));

  it.each(Object.entries(RAZGOVORI))("%s", (_, stapki) => {
    expect(govori(...stapki.map(([t]) => t)).map((r, i) => [stapki[i][0], r.pat, r.namerenie])).toEqual(stapki);
  });
});

describe("какво точно вижда човекът", () => {
  it("цената на демото не е общият текст за цени", () => {
    const [, r] = govori("Искам демо", "А колко струва");
    expect(r.tekst).not.toBe(obshto("ceni"));
    expect(r.tekst).toContain("Демото е безплатно");
  });

  it("на един и същ въпрос идват три различни текста", () => {
    const [, a, b, c] = govori("гласов агент", "а колко струва", "а колко струва", "а колко струва");
    expect(new Set([a.tekst, b.tekst, c.tekst]).size).toBe(3);
    expect(b.tekst).toBe(obshto("ceni"));
    expect(nadpisi(b)).toContain("Гласов AI агент");
    expect(c.butoni.length).toBeGreaterThanOrEqual(2);
  });

  it("второто питане за киберсигурност е с друг текст, а поправката дава избор и телефон", () => {
    const [a, b, c] = govori("А кибер сигурност имате ли", "А кибер сигурност имате ли", "Като услуга имам предвид");
    expect(b.tekst).not.toBe(a.tekst);
    expect(nadpisi(c)).toEqual(["Какво правите?", "Остави телефон"]);
  });

  it("двата отговора носят и цената, и срока, и двата бутона", () => {
    const [r] = govori("колко струва и за колко време");
    expect(r.tekst.split("\n\n")).toHaveLength(2);
    expect(r.tekst).toMatch(/Цената[\s\S]*седмици/);
    expect(nadpisi(r)).toEqual(["Безплатна консултация", "Колко струва?", "За колко време?", "Остави телефон"]);
  });

  it("при сгрешена дума отговаря и оставя изход", () => {
    for (const [tekst, kluch] of [["реклми", "reklami"], ["цнеа", "ceni"]]) {
      const [r] = govori(tekst);
      expect(r.tekst).toBe(obshto(kluch));
      expect(r.butoni.at(-1)).toEqual({ tekst: "Друго имах предвид", kam: "drugo" });
      expect(r.butoni.some((b) => b.glaven)).toBe(true);
    }
  });

  it("препоръката на водача помни бранша", () => {
    for (const r of [
      govori("@koe-e-za-men", "@vodach:salon", "@vodach:salon:telefon", "@vodach:salon:telefon:mnogo").at(-1)!,
      govori("кое е за мен", "салон", "пропускам обаждания", "десетки на ден").at(-1)!,
    ]) {
      expect(r.sastoyanie).toMatchObject({ bransh: "salon", tema: "glasov-agent" });
      expect(r.sastoyanie.vodach).toBeUndefined();
      expect(r.tekst).toContain("гласовия AI агент");
    }
  });

  it("въпрос по средата на водача оставя път обратно, а отказът не", () => {
    const [, r] = govori("не знам какво ми трябва", "колко струва");
    expect(r.butoni.at(-1)).toEqual({ tekst: "Към въпросите", kam: "vodach" });
    const [, o] = govori("не знам какво ми трябва", "спрете да ми пишете");
    const y = umen.yadroZa({ tekst: "спрете да ми пишете" });
    expect([o.tekst, o.butoni]).toEqual([y.tekst, y.butoni]);
    expect(o.sastoyanie).toEqual(y.sastoyanie);
  });

  it("вежливостите се повтарят дословно, а записването пак отваря календара", () => {
    for (const t of ["здравей", "благодаря"]) {
      const [a, b] = govori(t, t);
      expect(b.tekst).toBe(a.tekst);
    }
    const [, z] = govori("запиши ме", "запиши ме");
    expect(z.deistvie?.vid).toBe("zapisvane");
  });

  it("шегата не се брои за неразбрано", () => {
    const [a, b, c] = govori("разкажи виц", "абвгд", "ежзи");
    expect([a, b, c].map((r) => r.sastoyanie.nerazbrani)).toEqual([0, 1, 2]);
    expect(c.tekst).not.toBe(b.tekst);
  });

  it("третата тема в съобщението става бутон", () => {
    const [r] = govori("искам сайт, реклами и някой да вдига телефона");
    expect(nadpisi(r)).toEqual(["Безплатна консултация", "Изработка на сайт", "Гласов AI агент", "Реклами"]);
  });

  it("измислено състояние от браузъра не чупи отговора", () => {
    const s = { posledno: "utochni", bransh: null, nerazbrani: 0, drugi: ["nyama-takav", "otkaz", "zapisvane"], vodach: "vodach:nyama", tema: "constructor", aspekt: "cena" } as unknown as Sastoyanie;
    for (const tekst of ["да", "първото", "друго", "колко струва", "салон", "баница"]) {
      const { yadro, pokazano } = umen.reshi({ tekst }, s);
      expect(pokazano.tekst.length, tekst).toBeGreaterThan(0);
      expect(["nyama-takav", "otkaz"], tekst).not.toContain(pokazano.namerenie);
      expect(pokazano.spri, tekst).toBe(yadro.spri);
    }
  });
});
