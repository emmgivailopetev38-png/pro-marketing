import { describe, expect, it } from "vitest";
import { BAZA } from "../baza";
import { napraviDvigatel } from "../dvigatel";
import type { Kandidat } from "../razpoznai";
import { stariTablici } from "../stari-tablici";
import { NACHALO, type Tezhest } from "../tipove";
import { prazniZnaniya } from "./test-znaniya";
import { izborOtTekst, sglobiPovtor, sglobiUtochnenie, tyasnoUtochnenie, zaUtochnenie } from "./utochni";
import { proveriButon } from "./zakoni";

const d = napraviDvigatel(BAZA);
const kand = (kluch: string, tochki: number, tezhest: Tezhest = 1, oshte: { spri?: true; bezForma?: true } = {}): Kandidat => ({
  p: { n: { kluch, etiket: kluch, tezhest, priznaci: [], otgovor: "", butoni: [], ...oshte }, priznaci: [], bez: [] },
  tochki,
});
const etiket = (k: string): string => d.poKluch.get(k)?.n.etiket ?? "";
const t = { ...prazniZnaniya().tekstove, utochniNyakolko: "Избери за какво питаш.", povtor: "Това вече го казах." };

describe("zaUtochnenie", () => {
  it("един плах не е повод за въпрос", () => {
    expect(zaUtochnenie([kand("a", 0.7)], NACHALO)).toBeNull();
    expect(zaUtochnenie([], NACHALO)).toBeNull();
  });
  it("двама плахи на до 0,15 → двата ключа, на повече → null", () => {
    expect(zaUtochnenie([kand("a", 0.85), kand("b", 0.7, 2)], NACHALO)).toEqual(["a", "b"]);
    expect(zaUtochnenie([kand("a", 0.95), kand("b", 0.7)], NACHALO)).toBeNull();
  });
  it("тежест 3, любезност и отказ никога не са в списъка", () => {
    expect(zaUtochnenie([kand("a", 0.7), kand("b", 0.7), kand("chas", 0.7, 3), kand("ok", 0.7, 0), kand("x", 0.7, 2, { bezForma: true })], NACHALO)).toEqual(["a", "b"]);
    expect(zaUtochnenie([kand("chas", 0.7, 3), kand("a", 0.7), kand("b", 0.7)], NACHALO)).toBeNull();
    expect(zaUtochnenie([kand("a", 0.7), kand("chas", 0.7, 3)], NACHALO)).toBeNull();
  });
  it("не пита при сигурен победител, нито два пъти подред; предлага най-много три", () => {
    expect(zaUtochnenie([kand("a", 1), kand("b", 0.9)], NACHALO)).toBeNull();
    expect(zaUtochnenie([kand("a", 0.7), kand("b", 0.7)], { ...NACHALO, posledno: "utochni" })).toBeNull();
    expect(zaUtochnenie(["a", "b", "c", "e"].map((k) => kand(k, 0.7)), NACHALO)).toEqual(["a", "b", "c"]);
  });
  it("старите плахи изречения получават отговор на своето намерение, без въпрос", () => {
    const plahi = stariTablici()
      .ochakvano.map(([tekst, kluchove]) => ({ tekst, kluchove, red: d.razbor({ tekst }).red }))
      .filter((x) => x.red.length > 0 && x.red[0].tochki < 1);
    expect(plahi.length).toBeGreaterThanOrEqual(30);
    const losho = plahi.filter((x) => zaUtochnenie(x.red, NACHALO) !== null || !x.kluchove.includes(x.red[0].p.n.kluch));
    expect(losho.length, losho.map((x) => x.tekst).join(" · ")).toBeLessThanOrEqual(2);
  });
});

describe("tyasnoUtochnenie", () => {
  it("двама равни сигурни в късо съобщение", () => {
    expect(tyasnoUtochnenie([kand("reklami", 1), kand("salon", 1)], "реклами салон")).toEqual(["reklami", "salon"]);
  });
  it("различни точки, тежест или повече думи → null", () => {
    expect(tyasnoUtochnenie([kand("a", 1.25), kand("b", 1)], "едно две")).toBeNull();
    expect(tyasnoUtochnenie([kand("a", 1, 2), kand("b", 1)], "едно две")).toBeNull();
    expect(tyasnoUtochnenie([kand("a", 1), kand("b", 1)], "едно две три четири")).toBeNull();
    expect(tyasnoUtochnenie([kand("a", 1, 3), kand("b", 1, 3)], "едно две")).toBeNull();
    expect(tyasnoUtochnenie([kand("a", 0.7), kand("b", 0.7)], "едно две")).toBeNull();
  });
  it("свързаните думи са едно искане", () => {
    expect(tyasnoUtochnenie(d.razbor({ tekst: "обучение с ваучер" }).red, "обучение с ваучер")).toBeNull();
  });
  it("нито едно старо изречение не става на въпрос", () => {
    const pita = stariTablici().ochakvano.filter(([tekst]) => tyasnoUtochnenie(d.razbor({ tekst }).red, tekst) !== null);
    expect(pita).toEqual([]);
  });
});

describe("izborOtTekst", () => {
  const drugi = ["ceni", "srok", "salon"];
  it.each([
    ["първото", "ceni"], ["Първата", "ceni"], ["1", "ceni"], ["1.", "ceni"], ["purvoto", "ceni"], ["parvoto", "ceni"], ["ами първото", "ceni"], ["да, първото", "ceni"],
    ["второто", "srok"], ["2", "srok"], ["номер 2", "srok"], ["vtoroto", "srok"], ["третото", "salon"], ["3", "salon"], ["последното", "salon"],
    ["друго", "drugo"], ["нещо друго", "drugo"], ["не, друго", "drugo"], ["нито едно", "drugo"], ["нито едното", "drugo"], ["никое", "drugo"], ["drugo", "drugo"],
    ["Колко струва?", "ceni"], ["колко струва", "ceni"], ["kolko struva", "ceni"], ["За колко време?", "srok"], ["за салон", "salon"], ["салон", "salon"], ["колко стрва", "ceni"],
  ])("„%s“ → %s", (tekst, kluch) => expect(izborOtTekst(tekst, drugi, etiket)).toBe(kluch));
  it.each(["не", "да", "", "???", "не първото", "4", "искам първото да е сайт", "спрете", "не искам", "и двете", "гласов агент", "0888 123 456"])("„%s“ → null", (tekst) =>
    expect(izborOtTekst(tekst, drugi, etiket)).toBeNull());
  it("няма такъв номер или няма предложения → null", () => {
    expect(izborOtTekst("третото", ["ceni"], etiket)).toBeNull();
    expect(izborOtTekst("първото", [], etiket)).toBeNull();
  });
  it("етикет, по-дълъг от три думи", () => expect(izborOtTekst("какво става с данните ми", ["ceni", "danni"], etiket)).toBe("danni"));
});

describe("сглобяването", () => {
  it.each([
    ["utochni", sglobiUtochnenie, t.utochniNyakolko],
    ["povtor", sglobiPovtor, t.povtor],
  ] as const)("%s: до три предложения и телефон, без главен бутон", (_ime, sglobi, tekst) => {
    const r = sglobi(["ceni", "srok", "ceni", "salon", "sait"], etiket, t);
    expect(r.tekst).toBe(tekst);
    expect(r.butoni.map((b) => b.kam ?? b.deistvie?.vid)).toEqual(["ceni", "srok", "salon", "forma"]);
    expect(r.butoni.some((b) => b.glaven)).toBe(false);
    for (const b of r.butoni) expect(proveriButon(b, new Set(d.kluchove))).toEqual([]);
  });
  it("без предложения остава телефонът; ключ без етикет се изпуска", () => {
    expect(sglobiPovtor([], etiket, t).butoni).toHaveLength(1);
    expect(sglobiPovtor(["nyama-takav"], etiket, t).butoni).toHaveLength(1);
  });
});
