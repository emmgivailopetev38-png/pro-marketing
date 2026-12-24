// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { RESHENIA } from "@/components/ekip/dogovori/reshenia-rules";
import { AKADEMIA_PROGRAMI, GRANICI, GRANICI_MESECHNO, GRANICI_VNEDRYAVANE, ST_AI, ST_AKADEMIA, ST_MESECHNI, ST_OBUCHENIE, ST_SISTEMA } from "./stoinosti";

it("програмите на Академията са с цените от каталога на екипа", () => {
  const katalog = readFileSync(new URL("../../components/admin/skript/pricing-data.ts", import.meta.url), "utf8");
  const ceni = new Set([...katalog.matchAll(/^\s+price: "([\d ]+) €"/gm)].map((m) => Number(m[1].replace(/\D/g, ""))));
  for (const p of Object.values(AKADEMIA_PROGRAMI)) expect(ceni, p.ime).toContain(p.cena);
});

it("минимумите от 24.12.2026: 2 500 € за услуга и внедряване, 1 800 € на месец за маркетинг", () => {
  for (const g of [...Object.values(GRANICI), GRANICI_VNEDRYAVANE]) expect(g.min).toBe(2500);
  expect(GRANICI_MESECHNO.marketing.min).toBe(1800);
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
