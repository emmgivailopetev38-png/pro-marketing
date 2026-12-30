import { describe, expect, it } from "vitest";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";
import { GRUPI, KAMERI, PARVO_SAOBSHTENIE, PRIZNACI_BIZNES, SAOBSHTENIA_KAMERI, SLED_DA, VAPROS_TI, VAPROS_VIE, branshoveOt } from "./biznesi";
import { PARTNYOR_RED, PARVO_NAI_DALAG } from "./tekstove";

const parvi = Object.entries(PARVO_SAOBSHTENIE);
const [sobstvenik, poznat, sledDa, post] = SAOBSHTENIA_KAMERI;
const chisto = (t: string) => {
  expect(t).not.toMatch(/[—–]/);
  expect(t).not.toMatch(/€|(?<!\p{L})(?:лв|лева|евро)(?!\p{L})|гарант|%|процент/iu);
};
const bezLink = (t: string) => expect(t).not.toMatch(/\{LINK\}|http|promarketing|petevai|🌐/i);

describe("браншовете", () => {
  it("всеки бранш има точно едно първо съобщение и няма излишни", () => {
    expect(Object.keys(PARVO_SAOBSHTENIE).sort()).toEqual(KLIENTI_BRANSHOVE.map((b) => b.id).sort());
    expect(new Set(parvi.map(([, t]) => t)).size).toBe(parvi.length);
  });
  it.each(parvi)("%s: на „Вие“, без линк и цена, казва кои са и за какво е консултацията", (_id, t) => {
    bezLink(t);
    chisto(t);
    expect(t.endsWith(VAPROS_VIE)).toBe(true);
    expect(t.match(/\?/g)).toHaveLength(1);
    expect(t).toMatch(/^Здравейте! /);
    // Кои са Pro Marketing стои в отделно изречение, преди това какво правят
    expect(t).toContain(` ${PARTNYOR_RED} `);
    expect(t).not.toMatch(/(?<!\p{L})(?:ти|теб|твоят?а?|твоите)(?!\p{L})/iu);
    expect(t.length).toBeLessThanOrEqual(PARVO_NAI_DALAG);
    // Четири изречения: денят му, кои са, какво правят, въпросът
    expect(t.replace(/^Здравейте! /, "").match(/[.!?](?=\s|$)/g)).toHaveLength(4);
    expect(t).not.toMatch(/оптимизир|дигитализ|трансформ|иновативн|CRM/iu);
  });
  it("групите показват всеки бранш веднъж, първо тези с клиенти", () => {
    expect(GRUPI.map((g) => g.nie)).toEqual(["klient", "demo", "podhodyasht"]);
    expect(GRUPI.flatMap((g) => branshoveOt(g.nie))).toHaveLength(KLIENTI_BRANSHOVE.length);
  });
  it("„след да“ е съобщението с линка за среща", () => {
    expect(SLED_DA.link).toBe("sreshta");
    expect(SLED_DA.tekst).toContain("{LINK}");
  });
  it("признаците са 6 до 8, без числа", () => {
    expect(PRIZNACI_BIZNES.length).toBeGreaterThanOrEqual(6);
    expect(PRIZNACI_BIZNES.length).toBeLessThanOrEqual(8);
    for (const p of PRIZNACI_BIZNES) {
      chisto(p.t);
      expect(p.t).not.toMatch(/\d/);
    }
  });
});

describe("камерите", () => {
  const vsichko = [...SAOBSHTENIA_KAMERI.map((g) => g.tekst), JSON.stringify(KAMERI)];
  it("нищо забранено: охрана, следене на служители, лица, звук, точност", () => {
    for (const t of vsichko) {
      chisto(t);
      expect(t).not.toMatch(/охран|мониторен|служител|персонал|касиер|лицата|лицев|разпозна|звук|микрофон|точност|оценк/iu);
    }
  });
  it("първите две питат без линк", () => {
    for (const g of [sobstvenik, poznat]) {
      bezLink(g.tekst);
      expect(g.tekst.length, g.id).toBeLessThanOrEqual(PARVO_NAI_DALAG);
      expect(g.tekst, g.id).toContain(PARTNYOR_RED);
      // касата и рафтовете са само за магазин, а тези отиват и до друг обект
      expect(g.tekst).not.toMatch(/касата|рафт/);
    }
    expect(sobstvenik.tekst.endsWith(VAPROS_VIE)).toBe(true);
    expect(poznat.tekst.endsWith(VAPROS_TI)).toBe(true);
  });
  it("„след да“ води към линка за среща, постът към презентацията; линкът е на свой ред", () => {
    expect([sledDa.link, post.link]).toEqual(["sreshta", undefined]);
    for (const g of [sledDa, post]) {
      expect(g.tekst).toContain("\n\n{LINK}\n\n🌐 petevai.com · promarketing.pw");
      expect(g.tekst.endsWith("promarketing.pw")).toBe(true);
      expect(g.tekst).toMatch(/безплатна(?:та)? консултация/);
      expect(g.tekst).toContain("безплатно демо");
      expect(g.tekst).toContain("тестов период");
    }
  });
  it("за друг обект се казва, че се уточнява на консултацията", () => expect(KAMERI.zaKogo[1].t).toContain("уточнява на безплатната консултация"));
});
