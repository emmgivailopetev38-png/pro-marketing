import { describe, expect, it } from "vitest";
import { dumi, razlika, skelet } from "./skelet";

describe("скелетът: кирилица и шльокавица стигат до едно и също", () => {
  const ednakvi: Array<[string, string]> = [
    ["Колко струва?", "kolko struva"],
    ["цена", "cena"],
    ["цена", "tsena"],
    ["цена", "tzena"],
    ["среща", "sreshta"],
    ["среща", "sre6ta"],
    ["консултация", "konsultaciq"],
    ["отговаря", "otgowarq"],
    ["ясно", "qsno"],
    ["човек", "4ovek"],
    ["човек", "chovek"],
    ["може", "moje"],
    ["може", "mozhe"],
    ["какво", "kakwo"],
    ["чат бота", "chat bota"],
    ["моята", "moqta"],
    ["ЗДРАВЕЙ!!!", "zdravey"],
    ["здравеййй", "zdravey"],
    ["ЦРМ", "crm"],
    ["такси", "taxi"],
    ["нощ", "no6t"],
  ];
  it.each(ednakvi)("„%s“ = „%s“", (a, b) => {
    expect(skelet(a)).toBe(skelet(b));
  });

  it("числата остават числа: 4 и 6 са букви само залепени за буква", () => {
    expect(skelet("24/7")).toBe("24 7");
    expect(skelet("за 4 дни")).toBe("za 4 dni");
    expect(skelet("0877 399 963")).toBe("0877 399 963");
    expect(skelet("4500 лв")).toBe("4500 lv");
  });

  it("маха препинателни знаци, емоджи и излишни интервали", () => {
    expect(skelet("  Здравей,   свят!! 🙂 ")).toBe("zdravey svyat");
    expect(skelet("???")).toBe("");
    expect(dumi("e-mail: a@b.bg")).toEqual(["e", "mail", "a", "b", "bg"]);
  });

  it("„съм“ и „сам“ не са една дума", () => {
    expect(skelet("съм")).toBe("sum");
    expect(skelet("Зъболекар съм.")).toBe("zabolekar sum");
    expect(skelet("не съм, съм си")).toBe("ne sum sum si");
    expect(skelet("сам")).toBe("sam");
    // само цялата дума: „съмнение“ си остава
    expect(skelet("съмнение")).toBe("samnenie");
    expect(skelet("късам")).toBe("kasam");
  });

  it("4 и 6 като букви, без „поглед назад“ в изразите (по-старият Safari не го чете)", () => {
    expect(skelet("na6ta")).toBe(skelet("нашта"));
    expect(skelet("6efa")).toBe(skelet("шефа"));
    expect(skelet("4asa 4asa")).toBe(skelet("часа часа"));
    expect(skelet("a4b6c")).toBe(skelet("ачбшц"));
    expect(skelet("в 6 часа")).toBe("v 6 4asa");
    expect(skelet("46 дни")).toBe("46 dni");
  });

  it("й и ѝ не се губят при махането на ударенията", () => {
    expect(skelet("мой")).toBe("moy");
    expect(skelet("café")).toBe("cafe");
  });
});

describe("разликата между две думи", () => {
  it("еднаквите са на нула, чуждите са далеч", () => {
    expect(razlika("cena", "cena")).toBe(0);
    expect(razlika("cena", "banica")).toBeGreaterThan(2);
  });

  it("ъ, написано като u или y, и й, написано като i или j, са почти същата дума", () => {
    expect(razlika(skelet("бързо"), skelet("burzo"))).toBeLessThan(0.5);
    expect(razlika(skelet("бързо"), skelet("byrzo"))).toBeLessThan(0.5);
    expect(razlika(skelet("сайта"), skelet("saita"))).toBeLessThan(0.5);
    expect(razlika(skelet("здравей"), skelet("zdravej"))).toBeLessThan(0.5);
    expect(razlika(skelet("консултация"), skelet("konsultacia"))).toBeLessThanOrEqual(0.5);
  });

  it("една сбъркана, липсваща или разменена буква е точно една грешка", () => {
    expect(razlika("produkt", "prodkt")).toBe(1);
    expect(razlika("reklama", "rekalma")).toBe(1);
    expect(razlika("reklama", "reklamo")).toBe(1);
  });

  it("спира да брои над тавана", () => {
    expect(razlika("konsultaciya", "banica", 2)).toBeGreaterThan(2);
  });
});
