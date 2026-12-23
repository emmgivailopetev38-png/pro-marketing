import { describe, expect, it } from "vitest";
import { TEMI, kontrast, promenlivi, type Tema } from "./cvetove";

/* Всяка тема с всеки акцент е четлива: текстът ≥ 4,5:1, бутонът в Началото се отличава от фона ≥ 3:1. */
const AKCENTI = [undefined, "#ffd400", "#0b3d2e", "#ff2e63", "#7fdbff", "#777777", "#000000", "#ffffff"];
const DVOIKI: [string, string][] = [
  ["--t", "--fon"], ["--t2", "--fon"], ["--t2", "--fon2"], ["--t2", "--kart"], ["--t3", "--fon"], ["--t3", "--fon2"], ["--t3", "--kart"], ["--t2", "--akS"],
  ["--akT", "--ak"], ["--akM", "--fon"], ["--akM", "--fon2"], ["--akM", "--kart"], ["--akM", "--akS"],
  ["--ok", "--kart"], ["--ok", "--okS"], ["--vn", "--kart"], ["--vn", "--vnS"], ["--t", "--vnS"],
  ["--nt", "--n"], ["--nt2", "--n"], ["--nAk", "--n"], ["--nBT", "--nB"], ["--rlt", "--rl"],
];

describe("темите са четливи", () => {
  for (const tema of Object.keys(TEMI) as Tema[]) {
    it(tema, () => {
      for (const ak of AKCENTI) {
        const c = promenlivi(tema, ak);
        for (const [a, b] of DVOIKI) expect(kontrast(c[a], c[b]), `${tema} ${ak} ${a} върху ${b}`).toBeGreaterThanOrEqual(4.5);
        expect(kontrast(c["--nB"], c["--n"])).toBeGreaterThanOrEqual(3);
      }
    });
  }
});
