// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEMO_BRANSHOVE } from "@/lib/site/priziv";
import { BAZA } from "../baza";
import { ASPEKTI_STAPKI } from "./aspekti-stapki";
import { BOLKI } from "./bolki";

/* Законите, бутоните и източниците за трите файла са в aspekti-branshove.test.ts. */

const otg = (tema: string, aspekt: string) => (ASPEKTI_STAPKI[tema] as Record<string, { otgovor: string }>)[aspekt].otgovor;
const SROK_S_CHISLO = /\d|(един|два|две|три|седем|десет)\S*\s+(дни|ден|седмиц|месец)/iu;

describe("стъпките", () => {
  it.each(["demo:cena", "demo:srok", "demo:kak", "demo:nuzhno", "konsultaciya:cena", "konsultaciya:srok", "konsultaciya:nuzhno", "testov-period:srok"])(
    "има задължителната клетка %s", (k) => {
      const [tema, aspekt] = k.split(":");
      expect(otg(tema, aspekt)).toBeTruthy();
    });

  it("отговорът за цена на безплатното е в първото изречение", () => {
    expect(otg("demo", "cena")).toMatch(/^Демото е безплатно/);
    expect(otg("konsultaciya", "cena")).toMatch(/^Консултацията е безплатна/);
  });

  it("срок за демото и дни за тестовия период не се обещават в никоя клетка", () => {
    expect(otg("demo", "srok")).toContain("не обещавам");
    for (const tema of ["demo", "testov-period"])
      for (const k of Object.values(ASPEKTI_STAPKI[tema])) expect(k.otgovor).not.toMatch(SROK_S_CHISLO);
  });

  it("консултацията е 60 минути онлайн", () => expect(otg("konsultaciya", "srok")).toMatch(/60 минути онлайн/));
});

describe("болките", () => {
  it("са за шестте бранша с демо, към услуги от базата", () => {
    expect(Object.keys(BOLKI).sort()).toEqual(Object.keys(DEMO_BRANSHOVE).sort());
    const uslugi = new Set(BAZA.namereniya.filter((n) => n.tezhest === 1 && !n.bransh && !n.bezBransh).map((n) => n.kluch));
    for (const [b, kletki] of Object.entries(BOLKI)) {
      expect(Object.keys(kletki).length, b).toBeGreaterThanOrEqual(2);
      for (const u of Object.keys(kletki)) expect(uslugi.has(u), `${b}:${u}`).toBe(true);
    }
  });

  it("„в салона губим обаждания“ има клетка", () => expect(BOLKI.salon?.["glasov-agent"]?.otgovor).toMatch(/^В салона гласовият агент/));

  it("първият бутон е консултацията, а последният телефонът", () => {
    for (const kletki of Object.values(BOLKI))
      for (const k of Object.values(kletki)) {
        expect(k.butoni?.[0]).toMatchObject({ glaven: true, deistvie: { vid: "zapisvane" } });
        expect(k.butoni?.at(-1)?.deistvie).toEqual({ vid: "forma" });
      }
  });
});
