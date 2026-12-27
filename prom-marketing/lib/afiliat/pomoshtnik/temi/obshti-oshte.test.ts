// @vitest-environment node
import { describe, expect, it } from "vitest";
import { OBUCHENIE_SLED_DA } from "@/lib/afiliat/tekstove";
import { PRIZIV } from "@/lib/site/priziv";
import { pomoshtnik as p } from "../index";
import { GOST, NACHALO, type Otgovor } from "../tipove";
import { TEMI } from "./index";
import { DNI_PAZIM } from "../zapis";

const tekstNa = (x: Otgovor) => x.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : [])).join("\n");

describe("числата, преписани в отговорите, са като в изворите", () => {
  it("въпросите се пазят толкова, колкото каже помощникът", () => {
    expect(tekstNa(p.otgovori({ kam: "pomnish-li-me" }, NACHALO, GOST))).toContain(`${DNI_PAZIM / 30} месеца`);
  });
  it("консултацията е толкова минути, колкото пише на сайта", () => {
    const min = /\d+ минути/.exec(PRIZIV.koi)![0];
    expect(OBUCHENIE_SLED_DA.map((g) => g.tekst).join(" ")).toContain(min);
    const kazani = TEMI.flatMap((x) => tekstNa(x.otgovor(GOST, NACHALO, "")).split("\n"))
      .filter((r) => /консултация|разговор по видео/i.test(r))
      .flatMap((r) => r.match(/\d+ минути/g) ?? []);
    expect(kazani.length).toBeGreaterThan(2);
    expect(new Set(kazani)).toEqual(new Set([min]));
  });
});
