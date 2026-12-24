// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { DOWNSELL, LEVELS, MAIN_OFFER } from "@/components/admin/skript/pricing-data";
import { RESHENIA } from "@/components/ekip/dogovori/reshenia-rules";
import { MIN_CENA, TAKSA_MARKETING } from "@/lib/site/targovci";
import { AKADEMIA_PROGRAMI, GRANICI, GRANICI_MESECHNO, GRANICI_VNEDRYAVANE, ST_AI, ST_AKADEMIA, ST_MESECHNI, ST_OBUCHENIE, ST_SISTEMA } from "./stoinosti";

it("всяка програма на Академията е с цената и срещите на своето ниво от каталога на екипа", () => {
  const katalog = Object.fromEntries([MAIN_OFFER, DOWNSELL, ...LEVELS].map((x) => [x.id, x]));
  // нива II и III носят груповите от I („Всичко от Ниво I“)
  const nivo = { pari_s_ai: "pari-s-ai-4m", samoobuchenie: "nivo-0", nivo_1: "nivo-1", nivo_2: "nivo-2", nivo_3: "nivo-3" } as const;
  expect(Object.keys(AKADEMIA_PROGRAMI).sort()).toEqual(Object.keys(nivo).sort());
  for (const [k, p] of Object.entries(AKADEMIA_PROGRAMI)) {
    const x = katalog[nivo[k as keyof typeof nivo]];
    const broi = (duma: RegExp, red: readonly string[]) => Number(red.map((r) => r.match(duma)?.[1]).find(Boolean) ?? 0);
    expect(Number(x.price.replace(/\D/g, "")), p.ime).toBe(p.cena);
    expect(broi(/(\d+) (?:живи |групови )/, k === "nivo_3" ? katalog["nivo-1"].includes : x.includes), p.ime).toBe(p.grupovi);
    expect(broi(/(\d+) лични срещи/, x.includes), p.ime).toBe(p.lichni);
  }
});

it("минимумите са тези от ценоразписа на търговците", () => {
  for (const g of [...Object.values(GRANICI), GRANICI_VNEDRYAVANE]) expect(g.min).toBe(MIN_CENA);
  expect(GRANICI_MESECHNO.marketing.min).toBe(TAKSA_MARKETING);
  for (const g of [...Object.values(GRANICI), ...Object.values(GRANICI_MESECHNO), GRANICI_VNEDRYAVANE]) expect(g.max).toBeGreaterThan(g.min);
});

it("всяка стойност само за един образец се показва на Ивайло до бутона за одобрение", () => {
  const vidyano = JSON.stringify(RESHENIA);
  for (const grupa of [ST_AI, ST_AKADEMIA, ST_MESECHNI, ST_OBUCHENIE, ST_SISTEMA]) {
    for (const [klyuch, stoinost] of Object.entries(grupa)) expect(vidyano, klyuch).toContain(String(stoinost));
  }
});

it("в образците няма ръчно написани търговски числа: идват от stoinosti.ts", () => {
  for (const f of ["ai-instalacia", "akademia-fl", "mesechni", "obuchenie-firma", "sistema"]) {
    const kod = readFileSync(new URL(`./obrazci/${f}.ts`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")
      // подсказките във формата, числовият пример по чл. 7 и изборите в списъците не са обещание
      .split("\n").filter((r) => !/podskazka|Например при|stoinost:|etiket:/.test(r)).join("\n");
    expect([...kod.matchAll(/.{0,40}\b\d+ (?:дни|ден|дена|работни дни|работен ден|часа|месеца|месец|минути|%)(?![а-я]).{0,30}/g)].map((m) => m[0]), f).toEqual([]);
  }
});
