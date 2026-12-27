// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BAZA } from "./baza";
import { KOTVI_DOP, sasDopalneniya } from "./baza-dop";
import type { Namerenie } from "./tipove";

const nam = (kluch: string): Namerenie => ({ kluch, etiket: kluch, tezhest: 1, priznaci: [kluch], otgovor: kluch, butoni: [] });
const kl = (n: Namerenie[]) => n.map((x) => x.kluch);
const STARI = ["ceni", "kibersigurnost", "salon", "novak", "rabota", "da"].map(nam);

describe("sasDopalneniya", () => {
  it("новите влизат точно пред котвите, в реда на файловете", () => {
    const r = sasDopalneniya(STARI, { vaprosi: [nam("v1")], temi: [nam("t1")], lyubeznosti: [nam("l1")] }, { vaprosi: [nam("v2")], branshove: [nam("b1")] });
    expect(kl(r)).toEqual(["ceni", "v1", "v2", "kibersigurnost", "salon", "b1", "novak", "t1", "rabota", "da", "l1"]);
  });

  it("без допълнения е същият списък, а подаденият не се пипа", () => {
    expect(sasDopalneniya(BAZA.namereniya)).toEqual(BAZA.namereniya);
    sasDopalneniya(STARI, { vaprosi: [nam("v1")] });
    expect(STARI).toHaveLength(6);
  });

  it("без котва (малка база в тест) групата отива отзад", () => {
    expect(kl(sasDopalneniya([nam("ceni")], { vaprosi: [nam("v1")], branshove: [nam("b1")] }))).toEqual(["ceni", "v1", "b1"]);
  });

  it("котвите в истинската база са началото на следващата група", () => {
    const k = kl(BAZA.namereniya);
    expect(Object.values(KOTVI_DOP).filter((x) => !k.includes(x))).toEqual([]);
    expect(k.indexOf(KOTVI_DOP.vaprosi)).toBeLessThan(k.indexOf("uslugi"));
    expect(k.indexOf(KOTVI_DOP.vaprosi)).toBeGreaterThan(k.indexOf("doverie"));
    expect(k.indexOf(KOTVI_DOP.branshove)).toBeGreaterThan(k.indexOf("zastrahovane"));
    expect(k.indexOf(KOTVI_DOP.temi)).toBeGreaterThan(k.indexOf("avtomatizacii"));
  });
});
