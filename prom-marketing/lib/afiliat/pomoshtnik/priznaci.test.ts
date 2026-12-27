// @vitest-environment node
/* Всеки признак, написан сам, отваря своята тема. Изключенията са в proverka/sasedi.ts: там печели
   съседна тема, която отговаря на същото. Нова двойка значи, че признак е отворил чужда тема. */
import { expect, it } from "vitest";
import { pomoshtnik as p } from "./index";
import { SASEDI } from "./proverka/sasedi";
import { TEMI } from "./temi";
import { NACHALO, type Kontekst } from "./tipove";

const VLYAZAL: Kontekst = { vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Русе", linkPrezentacia: "https://promarketing.pw/r/primer", linkNachalo: "https://promarketing.pw/r/primer2", chisla: null };

it("признаците отварят своята тема или приет съсед", () => {
  const losho: string[] = [];
  let broi = 0;
  for (const x of TEMI) {
    const priemliv = new Set([x.kluch, ...(SASEDI[x.kluch]?.split(" ") ?? [])]);
    for (const priznak of x.priznaci) {
      if (priznak.includes("~")) continue; // „~“ само добавя тежест
      broi += 1;
      const tekst = priznak.replace(/[=!*]/g, "").trim();
      const { tema } = p.otgovori({ tekst }, NACHALO, VLYAZAL);
      if (!priemliv.has(tema)) losho.push(`${x.kluch} > ${tema}: „${tekst}“`);
    }
  }
  expect(broi).toBeGreaterThan(15_000);
  expect(losho.slice(0, 40), `${losho.length} признака`).toEqual([]);
}, 600_000);
