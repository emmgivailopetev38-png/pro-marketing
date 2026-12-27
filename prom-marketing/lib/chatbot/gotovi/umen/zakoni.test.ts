// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAZA } from "../baza";
import { proveriButon, proveriEtiket, proveriTekst, ZAKONI } from "./zakoni";

const PAPKA = path.join(process.cwd(), "lib/chatbot/gotovi");
const cheti = (f: string) => readFileSync(path.join(PAPKA, f), "utf8");
const KLUCHOVE = new Set(BAZA.namereniya.map((n) => n.kluch));

/** По едно изречение, което нарушава точно този закон. */
const PADA: Record<string, string> = {
  dalgoTire: "Агентът вдига телефона — и записва час.",
  emoji: "Готово 🎉",
  neXaY: "Това не е чатбот, а помощник.",
  neSamo: "Агентът не само говори.",
  neTochkaNe: "Не спи. Не забравя.",
  bezBezBez: "Работи без почивка, без отпуск.",
  predstaviSi: "Представи си фирма, която работи сама.",
  prehodi: "Освен това агентът записва час.",
  shum: "Отключи потенциала на фирмата.",
  broshura: "Работим професионално и качествено.",
  prevod: "Записваме часа с цел да не го забравиш.",
  nePlashtash: "Няма ли полза, не плащаш.",
  sIvaylo: "Говориш с Ивайло.",
  sreshtaSIvaylo: "Запиши консултация с Ивайло Петев.",
  titli: "Ние сме най-добрата агенция.",
  petevAi: "Виж Petev.ai за още.",
  daSeChuem: "Искаш ли да се чуем?",
  samoprinizyavane: "Извинявам се за въпроса.",
  pouchitelno: "Така губиш клиенти.",
  aiAsistent: "Аз съм AI помощник.",
  vie: "Ще Ви звъннем.",
};

describe("законите", () => {
  it("са същите като в baza.test.ts, ред по ред", () => {
    const test = cheti("baza.test.ts");
    const parche = (ot: string, kray: string) => test.slice(test.indexOf(ot), test.indexOf(kray)).split("\n").map((x) => x.trim()).filter(Boolean);
    const nashi = cheti("umen/zakoni.ts").replace(/^export /gm, "");
    const redove = [...parche('const L = "', 'describe("законите за текста"'), ...parche("const KOTVI", "function imaStranica")];
    expect(redove.length).toBeGreaterThan(30);
    expect(redove.filter((x) => !nashi.includes(x))).toEqual([]);
  });

  it("за всеки закон има изречение, което пада", () => expect(Object.keys(PADA).sort()).toEqual(Object.keys(ZAKONI).sort()));

  it.each(Object.entries(PADA))("%s", (zakon, tekst) => {
    expect(proveriTekst(tekst).map((g) => g.split(":")[0])).toContain(zakon);
    expect(proveriEtiket(tekst).map((g) => g.split(":")[0])).toContain(zakon);
  });

  it("гаранция, срок, цена, линк и празно", () => {
    expect(proveriTekst("Даваме гаранция.")).toHaveLength(1);
    expect(proveriTekst("Даваме гаранция, пълна гаранция.", { kluch: "garancia" })).toHaveLength(1);
    expect(proveriTekst("Струва 500 евро.")).toHaveLength(1);
    expect(proveriTekst("От 2500 €")).toHaveLength(1);
    expect(proveriTekst("Виж promarketing.pw")).toHaveLength(1);
    expect(proveriTekst(" ")).toHaveLength(1);
  });

  it("число за срок минава само в „srok“ и „<тема>:srok“, но никога за тестовия период и демото", () => {
    const t = "Гласовият агент е готов за 2 до 4 седмици.";
    for (const kluch of ["srok", "glasov-agent:srok", "ceni+srok", "srok+ceni", "crm:srok+ceni"]) expect(proveriTekst(t, { kluch }), kluch).toEqual([]);
    for (const kluch of [undefined, "ceni", "glasov-agent:cena", "testov-period:srok", "demo:srok", "srokove"]) expect(proveriTekst(t, { kluch }), kluch).toHaveLength(1);
  });

  it("дължината: 340 знака и 4 изречения, етикетът 28", () => {
    expect(proveriTekst("а".repeat(340))).toEqual([]);
    expect(proveriTekst("а".repeat(341))).toHaveLength(1);
    expect(proveriTekst("Едно. Две. Три. Четири.")).toEqual([]);
    expect(proveriTekst("Едно. Две. Три. Четири. Пет.")).toHaveLength(1);
    expect(proveriEtiket("а".repeat(28))).toEqual([]);
    expect(proveriEtiket("а".repeat(29))).toHaveLength(1);
  });

  it("всичко сегашно в базата минава", () => {
    for (const n of BAZA.namereniya) {
      expect(proveriTekst(n.otgovor, { kluch: n.kluch }), n.kluch).toEqual([]);
      if (n.otgovorPak) expect(proveriTekst(n.otgovorPak, { kluch: n.kluch }), `${n.kluch} (пак)`).toEqual([]);
      expect(proveriEtiket(n.etiket, { kluch: n.kluch }), n.kluch).toEqual([]);
      for (const b of n.butoni) expect(proveriButon(b, KLUCHOVE), `${n.kluch} → ${b.tekst}`).toEqual([]);
    }
    for (const g of [BAZA.pozdrav, BAZA.nerazbran, BAZA.nerazbranPak, BAZA.ostavenKontakt]) {
      expect(proveriTekst(g.otgovor)).toEqual([]);
      for (const b of g.butoni) expect(proveriButon(b, KLUCHOVE), b.tekst).toEqual([]);
    }
  });
});

describe("бутоните", () => {
  it("слоен ключ към съществуваща тема и служебните ключове минават", () => {
    for (const kam of ["ceni", "glasov-agent:cena", "bolka:salon:crm", "drugo", "koe-e-za-men", "vodach", "vodach:salon:telefon:malko"]) expect(proveriButon({ tekst: "Виж", kam }, KLUCHOVE), kam).toEqual([]);
  });

  it("липсващ ключ, двойно и празно действие падат", () => {
    for (const kam of ["nyama", "nyama:cena", "bolka:salon:nyama", "vodach:salon:nyama"]) expect(proveriButon({ tekst: "Виж", kam }, KLUCHOVE), kam).toHaveLength(1);
    expect(proveriButon({ tekst: "Виж" }, KLUCHOVE)).toHaveLength(1);
    expect(proveriButon({ tekst: "Виж", kam: "ceni", deistvie: { vid: "forma" } }, KLUCHOVE)).toHaveLength(1);
  });

  it("чужди, забранени и непублични адреси падат", () => {
    const buton = (adres: string) => proveriButon({ tekst: "Виж", deistvie: { vid: "vrazka", adres } }, KLUCHOVE);
    for (const a of ["/ai-crm", "/#roi", "/demo/hotel", "/demo", "/booking?za=salon", "tel:+359877399963", "mailto:a@b.bg", "/modeli"]) expect(buton(a), a).toEqual([]);
    for (const a of ["https://zlo.bg", "//zlo.bg", "/admin", "/admin/chatbots", "/afiliat", "/t/abc", "/#nyama", "/uslugi#roi", "/demo/imoti", "/demo?x=1#roi", "/bezplaten-kurs"]) expect(buton(a).length, a).toBeGreaterThan(0);
  });
});

it("zakoni.ts и stari-tablici.ts не влизат в браузъра: внасят ги само тестове", () => {
  const faylove = readdirSync(PAPKA, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
  expect(faylove.length).toBeGreaterThan(25);
  expect(faylove.filter((f) => /from "[^"]*\/(?:zakoni|stari-tablici)"/.test(cheti(f)))).toEqual([]);
});
