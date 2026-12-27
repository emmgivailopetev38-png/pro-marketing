import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAZA } from "../baza";
import { napraviDvigatel } from "../dvigatel";
import type { Buton } from "../tipove";
import { K_VODACH, otAspektKluch, otVodachKluch, VODACH_RE, vodachKluch } from "./kluchove";
import { prazniZnaniya } from "./test-znaniya";
import { vodachOtTekst, vodachStapka, type VodachBolka, type VodachObem } from "./vodach";
import { DRUG_BRANSH, VODACH_DANNI } from "./vodach-danni";
import { proveriButon, proveriTekst } from "./zakoni";
import { ZNANIYA } from "./znaniya";

const KOREN = path.resolve(__dirname, "../../../..");
const yadro = napraviDvigatel(BAZA);
const KLUCHOVE = new Set(yadro.kluchove);
const BRANSHOVE = [
  "salon", "klinika", "serviz", "hotel", "imoti", "magazin", "advokati", "schetovodstvo", "stroitelstvo", "transport", "proizvodstvo", "zastrahovane", "novak",
  DRUG_BRANSH,
];
const BOLKI: VodachBolka[] = ["telefon", "saobshteniya", "oferti", "reklama"];
const OBEMI: VodachObem[] = ["malko", "sredno", "mnogo"];
const VSICHKI = BRANSHOVE.flatMap((bransh) => BOLKI.flatMap((bolka) => OBEMI.map((obem) => ({ bransh, bolka, obem }))));

/** Бутонът води към нещо, което съществува: ключ, клетка, стъпка или страница. */
function vodiNyakade(b: Buton): void {
  expect(proveriButon(b, KLUCHOVE), b.tekst).toEqual([]);
  const kletka = b.kam ? otAspektKluch(b.kam) : null;
  if (kletka) expect(ZNANIYA.aspekti[kletka.tema]?.[kletka.aspekt], b.kam).toBeDefined();
  if (b.deistvie?.vid === "vrazka") {
    const put = b.deistvie.adres.split("#")[0];
    if (put !== "/") expect(existsSync(path.join(KOREN, "app", put, "page.tsx")), put).toBe(true);
  }
}

/** Както ще го вика обвивката: с класирането на ядрото. */
const pishe = (tekst: string, chaka: string): string | null => vodachOtTekst(tekst, chaka, yadro.razbor({ tekst }).red, ZNANIYA);

describe("въпросите", () => {
  it("празният избор е първият въпрос", () => {
    const x = vodachStapka({}, ZNANIYA, yadro);
    expect(x).toMatchObject({ tekst: VODACH_DANNI.v1.tekst, chaka: K_VODACH });
    expect(x.kraina).toBeUndefined();
    expect(x.butoni.map((b) => b.kam)).toEqual(VODACH_DANNI.v1.butoni.map((b) => vodachKluch({ bransh: b.bransh })));
  });

  it("от бутон на бутон се стига до препоръка за четири балона", () => {
    let x = vodachStapka({}, ZNANIYA, yadro);
    for (let i = 0; i < 3; i++) {
      expect(x.chaka).toMatch(VODACH_RE);
      x.butoni.forEach(vodiNyakade);
      x = vodachStapka(otVodachKluch(x.butoni[0].kam ?? "") ?? {}, ZNANIYA, yadro);
    }
    expect(x).toMatchObject({ kraina: true, bransh: "salon", tema: "glasov-agent" });
    expect(x.chaka).toBeUndefined();
  });

  it("текстовете им минават законите", () => {
    for (const v of [VODACH_DANNI.v1, VODACH_DANNI.v2, VODACH_DANNI.v3]) expect(proveriTekst(v.tekst)).toEqual([]);
  });

  it("непознат бранш връща на първия въпрос", () => {
    for (const bransh of ["nyama-takav", "constructor"]) expect(vodachStapka({ bransh, bolka: "telefon", obem: "mnogo" }, ZNANIYA, yadro).chaka).toBe(K_VODACH);
  });
});

describe("препоръките", () => {
  it("има ги за 13 бранша и „друг“", () => expect(Object.keys(VODACH_DANNI.zaBransh).sort()).toEqual([...BRANSHOVE].sort()));

  it.each(VSICHKI)("$bransh · $bolka · $obem", (izbor) => {
    const x = vodachStapka(izbor, ZNANIYA, yadro);
    expect(proveriTekst(x.tekst), x.tekst).toEqual([]);
    expect(x.kraina).toBe(true);
    expect(x.chaka).toBeUndefined();
    expect(x.tema).toBe(VODACH_DANNI.preporaka[izbor.bolka].usluga);
    expect(x.butoni).toHaveLength(4);
    x.butoni.forEach(vodiNyakade);
    expect(x.butoni.filter((b) => b.glaven).map((b) => b.deistvie)).toEqual([{ vid: "zapisvane" }]);
    expect(x.butoni.some((b) => /демо/iu.test(b.tekst))).toBe(true);
  });

  it("„малко“ казва честно кое още не си струва", () => {
    const malko = (bolka: VodachBolka): string => vodachStapka({ bransh: "salon", bolka, obem: "malko" }, ZNANIYA, yadro).tekst;
    expect(malko("telefon")).toMatch(/още не ти трябва/);
    expect(malko("saobshteniya")).toMatch(/без работа/);
    expect(malko("oferti")).toMatch(/няма да изплати/);
    expect(malko("reklama")).toMatch(/Преди да платиш/);
  });

  it("при „малко“ няма добавка „заслужава си и…“, а при „много“ я има", () => {
    for (const { bransh, bolka, obem } of VSICHKI) {
      const { tekst } = vodachStapka({ bransh, bolka, obem }, ZNANIYA, yadro);
      expect(tekst.includes(VODACH_DANNI.zaBransh[bransh]), tekst).toBe(obem !== "malko");
    }
  });

  it("браншът за записването е само от живото демо", () => {
    const x = (bransh: string) => vodachStapka({ bransh, bolka: "telefon", obem: "mnogo" }, ZNANIYA, yadro).bransh;
    expect([x("hotel"), x("advokati"), x(DRUG_BRANSH)]).toEqual(["hotel", undefined, undefined]);
  });

  it("с чужда база липсващите ключове отпадат", () => {
    const drugo = napraviDvigatel({ ...BAZA, namereniya: BAZA.namereniya.filter((n) => ["salon", "ceni"].includes(n.kluch)) });
    expect(vodachStapka({}, ZNANIYA, drugo).butoni.map((b) => b.tekst)).toEqual(["Салон", "Друго"]);
    expect(vodachStapka({ bransh: DRUG_BRANSH, bolka: "telefon", obem: "mnogo" }, ZNANIYA, drugo).butoni.every((b) => b.deistvie)).toBe(true);
  });

  it("без данни водачът го няма", () => {
    expect(vodachStapka({}, prazniZnaniya(), yadro).butoni).toEqual([]);
    expect(vodachOtTekst("салон", K_VODACH, yadro.razbor({ tekst: "салон" }).red, prazniZnaniya())).toBeNull();
  });
});

describe("написан отговор", () => {
  it.each([
    ["автосервиз", "serviz"], ["avtoserviz", "serviz"], ["имам салон за красота", "salon"], ["зъболекар съм", "klinika"], ["онлайн магазин", "magazin"],
    ["адвокат", "advokati"], ["счетоводна къща", "schetovodstvo"], ["тепърва започвам", "novak"], ["Хотел или ресторант", "hotel"], ["правим ремонти", "stroitelstvo"],
    ["друго", "drug"], ["нещо друго", "drug"], ["пекарна", "drug"], ["пералня", "drug"], ["имам пералня", "drug"],
  ])("бранш: %s", (tekst, bransh) => expect(pishe(tekst, "vodach")).toBe(`vodach:${bransh}`));

  it.each([
    ["телефона", "telefon"], ["obajdaniqta", "telefon"], ["не вдигам телефона", "telefon"], ["клиентите звънят, а аз съм зает", "telefon"], ["съобщенията", "saobshteniya"],
    ["пишат ми във viber", "saobshteniya"], ["офертите", "oferti"], ["бавя офертите", "oferti"], ["реклама", "reklama"], ["искам повече клиенти", "reklama"],
    ["нямам клиенти", "reklama"], ["Не смогвам със съобщенията", "saobshteniya"],
  ])("болка: %s", (tekst, bolka) => expect(pishe(tekst, "vodach:salon")).toBe(`vodach:salon:${bolka}`));

  it.each([
    ["много", "mnogo"], ["mnogo", "mnogo"], ["десетки", "mnogo"], ["20", "mnogo"], ["5-10 на ден", "mnogo"], ["100 на седмица", "mnogo"], ["не са малко", "mnogo"],
    ["малко", "malko"], ["не много", "malko"], ["много малко", "malko"], ["2 на седмица", "malko"], ["10 на месец", "malko"], ["няколко на седмица", "malko"],
    ["по няколко на ден", "sredno"], ["3 на ден", "sredno"], ["зависи", "sredno"], ["не знам", "sredno"], ["средно", "sredno"],
  ])("обем: %s", (tekst, obem) => expect(pishe(tekst, "vodach:salon:telefon")).toBe(`vodach:salon:telefon:${obem}`));

  it.each(["vodach", "vodach:salon", "vodach:salon:telefon"])("друг въпрос или отказ не е избор (%s)", (chaka) => {
    for (const t of ["колко струва", "за колко време става", "не, благодаря", "спрете", "не ми звънете", "искам човек", "благодаря много", "хаха", "защо питаш", "не ми трябва нищо", "искам оферта", "ок", "???", ""])
      expect(pishe(t, chaka), t).toBeNull();
  });

  // крайната проверка, 27.12.2026: пита за нашия контакт, оплаква се или отменя
  it.each(["на кой номер да звънна", "имейл", "вайбър", "писах ви на вайбър", "никой не ми вдига", "чатът ви не работи", "отменете обаждането", "отказ от обаждане", "imeil", "otmenete obajdaneto"])(
    "„%s“ не е избор на никоя стъпка", (t) => {
      for (const chaka of ["vodach", "vodach:salon", "vodach:salon:telefon"]) expect(pishe(t, chaka), chaka).toBeNull();
    });
  it.each([["телефонът ми не спира", "telefon"], ["никой не вдига телефона", "telefon"], ["клиентите звънят и никой не вдига", "telefon"], ["имейлите", "saobshteniya"], ["пишат ми на имейла", "saobshteniya"]])(
    "болката на фирмата си остава болка: %s", (t, bolka) => expect(pishe(t, "vodach:salon")).toBe(`vodach:salon:${bolka}`));
  it.each(["изход", "назад", "затвори", "стоп", "много", "малко", "Иван Петров", "Мария", "откажи"])("„%s“ не е бранш", (t) => expect(pishe(t, "vodach")).toBeNull());
  it("„няма значение“ не е „малко“", () => expect(pishe("няма значение", "vodach:salon:telefon")).toBe("vodach:salon:telefon:sredno"));

  it("„не ми трябва реклама“ не избира реклама", () => expect(pishe("не ми трябва реклама", "vodach:salon")).toBeNull());
  it("„колко струва рекламата“ по средата е въпрос за цена", () => expect(pishe("колко струва рекламата", "vodach:salon")).toBeNull());
  it("чужд или завършен ключ не чака нищо", () => {
    for (const k of ["ceni", "", "vodach:salon:telefon:malko"]) expect(pishe("много", k)).toBeNull();
  });
});
