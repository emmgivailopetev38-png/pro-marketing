// @vitest-environment node
/* Набързо написаното и бутоните при „не знам“. */
import { describe, expect, it } from "vitest";
import { pomoshtnik as p } from "./index";
import { izpravi, izpraviPriznaci } from "./razgovorno";
import { GOST, KLUCH_NERAZBRAN, KLUCH_NESIGUREN, NACHALO } from "./tipove";

const pita = (tekst: string) => p.otgovori({ tekst }, NACHALO, GOST);
const kamove = (tekst: string) => pita(tekst).butoni.map((b) => b.kam);

describe("късите думи, написани набързо", () => {
  it.each([
    ["шъ ме търсите ли", "ще ме търсите ли"],
    ["Кво да пиша, кат се обади", "какво да пиша, като се обади"],
    ["toi se otkaza", "той se otkaza"],
    ["те са 2ма", "те са двама"],
    ["кой вписва квотата", "кой вписва квотата"],
    ["звъннах 2 пъти", "звъннах 2 пъти"],
  ])("„%s“ → „%s“", (a, b) => expect(izpravi(a)).toBe(b));

  it("знаците на признака остават, а повторен признак не носи точки два пъти", () => {
    expect(izpraviPriznaci(["~кво", "=тва", "кви фирм*"])).toEqual(["~какво", "=това", "какви фирм*"]);
    expect(izpraviPriznaci(["няма! време", "нема време", "кво пиша", "какво пиша"])).toEqual(["няма! време", "какво пиша"]);
  });

  it.each([
    ["toi se otkaza", "той се отказа"],
    ["кво правите вие", "какво правите вие"],
    ["шъ ме уведомите ли", "ще ме уведомите ли"],
    ["да го впиша без имейл", "да го запиша без имейл"],
  ])("„%s“ и „%s“ стигат до една и съща тема", (a, b) => {
    expect(pita(a).razbran).toBe(true);
    expect(pita(a).tema).toBe(pita(b).tema);
  });
});

describe("когато не знаем", () => {
  it("една сгрешена дума не води уверено до скрита тема", () => {
    // „преди“ приличаше на „премии“ и човек получаваше отговор за премиите
    expect(pita("беше преди обяд").tema).not.toBe("reshava-ivailo");
  });

  it("думата „фирма“ не е ферма", () => expect(kamove("шарена фирма")).not.toContain("bransh-drug"));

  it.each([
    ["ядосва ме тоя имейл бе", "oplakvane"],
    ["бъркотия с хонорара и фактурата", "faktura-firma"],
  ])("„%s“: сред бутоните е близката тема", (x, k) => {
    const r = pita(x);
    if (r.razbran) return expect([r.tema, ...kamove(x)]).toContain(k);
    expect([KLUCH_NERAZBRAN, KLUCH_NESIGUREN]).toContain(r.tema);
    expect(kamove(x)).toContain(k);
  });
});

describe("чуждите стоки не са нашите цени", () => {
  it.each(["колко струва айфон", "kolko struva iphone", "колко струва билет за концерт", "каква е цената на бензина"])("„%s“", (x) => expect(pita(x).tema).not.toBe("ceni"));
  it.each(["колко струва сайт", "колко струва автоматизацията", "колко струва за хотел"])("„%s“ е за нашите", (x) => expect(pita(x).tema).toBe("ceni"));
});

describe("каквото не пише в условията, се казва направо", () => {
  const tekst = (x: string) => pita(x).blokove.map((b) => (b.vid === "tekst" ? b.tekst : "")).join(" ");
  it.each(["ще ми дадете ли служебен телефон", "davate li slujebna kola", "плащате ли ми горивото"])("„%s“: разходите ги няма", (x) => expect(tekst(x)).toContain("За телефон, кола, гориво"));
  it.each(["ако спрете програмата какво става с комисионните ми", "ako umra ili se razboleq koi vzima komisionnata mi"])("„%s“: случаят го няма", (x) => expect(tekst(x)).toContain("За такъв случай"));
  it("за аванс и по-голям процент остава условието", () => expect(tekst("може ли по-голям процент")).toContain("По условията процентът е"));
});
