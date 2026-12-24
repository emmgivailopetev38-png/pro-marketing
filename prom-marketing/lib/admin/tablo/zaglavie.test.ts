// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NBSP } from "@/lib/viz/format";
import type { Dnes } from "./dnes";
import type { Pari } from "./pari";
import { narediModel } from "./model";
import { primerniDanni, type Scena } from "./primer.fixture";
import { nameriTesnina } from "./reka";
import { narediZaglavie } from "./zaglavie";

const obiknoven = (t: string) => t.replaceAll(NBSP, " ");
const dnes = (x: Partial<Dnes> = {}) => ({ zaChuvane: 0, dnes: [], ...x }) as unknown as Dnes;
const sreshta = (chas: string, minutiDo: number) => ({ chas, minutiDo }) as Dnes["dnes"][number];
const pari = (polucheni: number, razhodi: number, minal: number | null = null) => ({ tozi: { mesec: "декември", polucheni, razhodi }, minal: minal === null ? null : { mesec: "ноември", polucheni: minal } }) as unknown as Pari;
const V = { kontakti30: 9, tesnina: null, posleden: 0, novi7: 9, dnes: dnes(), pari: null };

describe("редът на заглавието", () => {
  it("1. къде се запушва, за всяка стъпка", () => {
    const t = (b: number[]) => narediZaglavie({ ...V, kontakti30: b[0], tesnina: nameriTesnina(b), posleden: 5, dnes: dnes({ zaChuvane: 12 }) });
    expect(t([220, 104, 52, 14, 5]).tekst).toBe("38 от 52 срещи още нямат оферта");
    expect(t([220, 30, 20, 14, 9]).tekst).toBe("190 от 220 контакта още нямат разговор");
    expect(t([100, 90, 20, 14, 9]).tekst).toBe("70 от 90 разговора още нямат среща");
    expect(t([20, 18, 16, 14, 2]).tekst).toBe("12 от 14 души с оферта още не са клиенти");
    expect(t([8, 8, 8, 8, 7]).tekst).toBe("1 от 8 души с оферта още не е клиент");
    expect(t([8, 7, 7, 7, 7]).tekst).toBe("1 от 8 контакта още няма разговор");
    expect(t([220, 104, 52, 14, 5]).pod[0]).toBe("Пет дни няма нов лийд.");
  });
  it("2. сушата, от два дни нататък", () => {
    expect(narediZaglavie({ ...V, posleden: 3, dnes: dnes({ zaChuvane: 12 }) }).tekst).toBe("Три дни без нов лийд");
    expect(narediZaglavie({ ...V, posleden: 1 }).vid).toBe("nared");
  });
  it("3. чакащите", () => {
    expect(narediZaglavie({ ...V, dnes: dnes({ zaChuvane: 12 }) }).tekst).toBe("12 души чакат обаждане");
    expect(narediZaglavie({ ...V, dnes: dnes({ zaChuvane: 1 }) }).tekst).toBe("1 човек чака обаждане");
  });
  it("4. всичко е наред", () => {
    expect(narediZaglavie(V).tekst).toBe("Всичко върви: 9 нови лийда за 7 дни");
    expect(narediZaglavie({ ...V, novi7: 1 }).tekst).toBe("Всичко върви: 1 нов лийд за 7 дни");
  });
  it("5. празно", () => expect(narediZaglavie({ ...V, kontakti30: 0, posleden: 40 }).tekst).toBe("Още няма нови контакти за последните 30 дни"));
});

describe("изреченията отдолу", () => {
  const pod = (d: Dnes | null, p: Pari | null) => narediZaglavie({ ...V, dnes: d, pari: p }).pod.map(obiknoven);
  it("срещите днес", () => {
    expect(pod(dnes(), null)).toEqual(["Днес няма срещи."]);
    expect(pod(dnes({ dnes: [sreshta("14:00", 80)] }), null)).toEqual(["Днес имаш среща в 14:00."]);
    expect(pod(dnes({ dnes: [sreshta("14:00", 80), sreshta("16:00", 200)] }), null)).toEqual(["Днес имаш 2 срещи, първата е в 14:00."]);
    expect(pod(dnes({ dnes: [sreshta("10:00", -160), sreshta("16:00", 200)] }), null)).toEqual(["Днес имаш 2 срещи, следващата е в 16:00."]);
    expect(pod(dnes({ dnes: [sreshta("10:00", -160)] }), null)).toEqual(["Срещата за днес мина."]);
    const nyama = (chas: string, minutiDo: number) => ({ ...sreshta(chas, minutiDo), neDoshal: true });
    expect(pod(dnes({ dnes: [nyama("12:00", -40)] }), null)).toEqual(["Човекът не дойде на срещата за днес."]);
    expect(pod(dnes({ dnes: [nyama("12:00", -40), sreshta("16:00", 200)] }), null)).toEqual(["Днес имаш среща в 16:00."]);
  });
  it("парите спрямо миналия месец; минусът се казва направо", () => {
    expect(pod(null, pari(8700, 4400, 12400))).toEqual(["През декември са влезли 8 700 €, при 12 400 € за целия ноември."]);
    expect(pod(null, pari(8700, 4400))).toEqual(["През декември са влезли 8 700 €."]);
    expect(pod(null, pari(2100, 5350, 12400))).toEqual(["Декември е на минус с 3 250 €."]);
    expect(pod(null, pari(0, 0))).toEqual([]);
    expect(pod(null, pari(0, 0, 3127))).toEqual(["За декември още няма записани плащания."]);
  });
  it("никога повече от две", () => {
    const z = narediZaglavie({ ...V, tesnina: nameriTesnina([220, 104, 52, 14, 5]), posleden: 4, dnes: dnes(), pari: pari(1, 0, 1) });
    expect(z.pod).toHaveLength(2);
  });
});

it.each<[Scena, string]>([
  ["obichaen", "38 от 52 срещи още нямат оферта"],
  ["tih", "Шест дни без нов лийд"],
  ["prazno", "Още няма нови контакти за последните 30 дни"],
  ["mnogo", "127 от 188 срещи още нямат оферта"],
])("сцена „%s“: %s", (scena, tekst) => {
  expect(obiknoven(narediModel(primerniDanni(scena)).zaglavie.tekst)).toBe(tekst);
});
