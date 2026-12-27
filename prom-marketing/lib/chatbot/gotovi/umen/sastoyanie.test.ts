// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NACHALO, type Sastoyanie } from "../tipove";
import { chatZapisSchema, sastoyanieSchema } from "../zapis";
import { bezSloeve, chistoSastoyanie, NAI_TEMA_NA, sledvashto, zaYadroto } from "./sastoyanie";

const PALNO: Sastoyanie = {
  posledno: "glasov-agent:cena", bransh: "salon", nerazbrani: 1, tema: "glasov-agent", temaNa: 2, temaOt: "s", aspekt: "cena",
  drugi: ["crm", "srok"], pak: 2, otp: "0a1b2c3d", vodach: "vodach:salon:telefon",
};
const STARO: Sastoyanie = { posledno: "ceni", bransh: null, nerazbrani: 0 };
const klyuchove = (o: object) => Object.keys(o).sort();

/** По едно грешно на всяко ново поле. */
const BOKLUK: Record<string, unknown> = {
  tema: "Иван Петров", temaNa: 7, temaOt: "x", aspekt: "kolko", drugi: ["a", "b", "c", "d"], pak: 0, otp: "0888123456", vodach: "vodach:a:b:c",
};

describe("sastoyanieSchema", () => {
  it("приема стар запис и не му добавя полета", () => {
    const r = sastoyanieSchema.parse(STARO);
    expect(r).toStrictEqual(STARO);
    expect(klyuchove(r)).toEqual(["bransh", "nerazbrani", "posledno"]);
  });

  it("пълното ново състояние минава без загуба", () => expect(sastoyanieSchema.parse(PALNO)).toStrictEqual(PALNO));

  it.each(Object.entries(BOKLUK))("боклук в %s маха само него, записът остава", (pole, losho) => {
    const { [pole as keyof Sastoyanie]: _bez, ...ostanalo } = PALNO;
    expect(sastoyanieSchema.parse({ ...PALNO, [pole]: losho })).toEqual(ostanalo);
  });

  it("цялата заявка: с v: 2 и tiho, и старата без тях", () => {
    const stara = { sessionId: "12345678", message: "колко струва", sastoyanie: STARO };
    expect(chatZapisSchema.parse(stara)).toEqual(stara);
    const nova = { ...stara, v: 2, tiho: true, sastoyanie: PALNO };
    expect(chatZapisSchema.parse(nova)).toEqual(nova);
    expect(chatZapisSchema.safeParse({ ...stara, v: 3 }).success).toBe(false);
  });
});

describe("chistoSastoyanie", () => {
  it("стар запис остава същият, пълен също", () => {
    expect(chistoSastoyanie(STARO)).toStrictEqual(STARO);
    expect(chistoSastoyanie(JSON.parse(JSON.stringify(PALNO)))).toStrictEqual(PALNO);
  });

  it("каквото и да му дадат, връща валидно състояние без празни полета", () => {
    for (const v of [null, undefined, 5, "x", [], {}, { posledno: 5, bransh: "нещо", nerazbrani: -4 }, BOKLUK, { ...STARO, tema: null, drugi: [], pak: null }]) {
      const s = chistoSastoyanie(v);
      expect(sastoyanieSchema.parse(s)).toStrictEqual(s);
      expect(Object.values(s)).not.toContain(undefined);
    }
    expect(chistoSastoyanie(null)).toStrictEqual(NACHALO);
    expect(chistoSastoyanie(BOKLUK)).toStrictEqual({ ...NACHALO, drugi: ["a", "b", "c"] });
  });

  it("написано от човека не влиза като ключ", () => {
    expect(chistoSastoyanie({ ...STARO, posledno: "Иван, 0888123456", drugi: ["Иван Петров", "crm"] })).toStrictEqual({ posledno: null, bransh: null, nerazbrani: 0, drugi: ["crm"] });
  });
});

describe("sledvashto", () => {
  it("темата старее и на седмото съобщение без нея отпада с аспекта", () => {
    let s = sledvashto(NACHALO, { tema: "crm", aspekt: "cena" });
    expect(s).toStrictEqual({ ...NACHALO, tema: "crm", aspekt: "cena" });
    for (let i = 1; i <= NAI_TEMA_NA; i++) {
      s = sledvashto(s, { posledno: "doverie" });
      expect(s).toMatchObject({ tema: "crm", aspekt: "cena", temaNa: i });
    }
    expect(sledvashto(s, { posledno: "danni" })).toStrictEqual({ posledno: "danni", bransh: null, nerazbrani: 0 });
  });

  it("подадената тема е прясна и е от човека", () => {
    const s = sledvashto({ ...PALNO, temaNa: 6 }, { tema: "glasov-agent" });
    expect(s.temaNa).toBeUndefined();
    expect(s.temaOt).toBeUndefined();
    expect(sledvashto(NACHALO, { tema: "crm", temaOt: "s" }).temaOt).toBe("s");
  });

  it("само нов аспект не подмладява старата тема", () => {
    const s: Sastoyanie = { ...NACHALO, tema: "crm", aspekt: "cena", temaNa: 3 };
    expect(sledvashto(s, { aspekt: "srok" })).toMatchObject({ tema: "crm", aspekt: "srok", temaNa: 4 });
    expect(sledvashto({ ...s, temaNa: 6 }, { aspekt: "srok" })).toStrictEqual({ ...NACHALO, aspekt: "srok" });
    expect(sledvashto(NACHALO, { aspekt: "srok" })).toStrictEqual({ ...NACHALO, aspekt: "srok" });
  });

  it("подаденото undefined, празно и нула се махат; неподаденото остава", () => {
    const s = sledvashto(PALNO, { drugi: undefined, vodach: undefined, pak: 0, tema: "crm" });
    expect(klyuchove(s)).toEqual(["aspekt", "bransh", "nerazbrani", "otp", "posledno", "tema"]);
    expect(sledvashto(PALNO, { drugi: [] })).not.toHaveProperty("drugi");
    expect(sledvashto(PALNO, {})).toMatchObject({ drugi: ["crm", "srok"], otp: "0a1b2c3d", temaNa: 3 });
    expect(sledvashto(PALNO, { temaNa: PALNO.temaNa })).toStrictEqual(PALNO);
    expect(sledvashto(PALNO, { pak: 12 }).pak).toBe(9);
  });

  it("не променя подаденото", () => {
    const predi = structuredClone(PALNO);
    sledvashto(PALNO, { tema: undefined, drugi: ["a", "b", "c", "d"] });
    expect(PALNO).toStrictEqual(predi);
  });
});

it("ядрото и отказът виждат само трите стари полета", () => {
  for (const f of [zaYadroto, bezSloeve]) expect(f(PALNO)).toStrictEqual({ posledno: "glasov-agent:cena", bransh: "salon", nerazbrani: 1 });
});
