import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PULS_TEMI } from "./types";
import { DEMO_BROI_NOVI, budniNazad, demoDnes, demoNovo, demoSabitia } from "./demo";
import { sofia } from "@/components/puls/vreme";

const SEGA = new Date("2026-12-22T13:00:00Z");
const novi = Array.from({ length: DEMO_BROI_NOVI }, (_, i) => demoNovo(i, SEGA));

describe("демото на Пулс", () => {
  it("покрива всички теми с 25–30 събития, най-новото първо", () => {
    const s = demoSabitia(SEGA);
    expect(s.length).toBeGreaterThanOrEqual(25);
    expect(s.length).toBeLessThanOrEqual(30);
    expect(new Set(s.map((x) => x.tema))).toEqual(new Set(PULS_TEMI));
    expect(s.map((x) => x.created_at)).toEqual(s.map((x) => x.created_at).sort().reverse());
    expect(new Set([...s, ...novi].map((x) => x.id)).size).toBe(s.length + novi.length);
  });

  it("всички адреси са относителни или https", () => {
    for (const x of [...demoSabitia(SEGA), ...novi]) expect(x.url).toMatch(/^(\/(?!\/)|https:\/\/)/);
  });

  it("няма забранени думи — в данните и в екраните", () => {
    const papka = path.resolve(process.cwd(), "components/puls");
    const tekstove = [
      JSON.stringify([...demoSabitia(SEGA), ...novi, demoDnes(demoSabitia(SEGA), SEGA)]),
      ...["Pokana.tsx", "EkranDnes.tsx", "EkranNastroikiDemo.tsx"].map((f) => readFileSync(path.join(papka, f), "utf8")),
    ];
    for (const t of tekstove) expect(t).not.toMatch(/petev\.ai|гарант|№\s?1|30 дни|най-добри/i);
  });

  it("часовете са в будните часове и никога в бъдещето, в който и час да се отвори", () => {
    for (let h = 0; h < 24; h++) {
      const sega = new Date(Date.UTC(2026, 11, 22, h, 17));
      for (const x of demoSabitia(sega)) {
        expect(new Date(x.created_at).getTime()).toBeLessThanOrEqual(sega.getTime());
        const s = sofia(x.created_at);
        expect(s.chas * 60 + s.min).toBeGreaterThanOrEqual(480);
        expect(s.chas * 60 + s.min).toBeLessThanOrEqual(1260);
      }
    }
    expect(sofia(budniNazad(new Date("2026-12-22T07:00:00Z"), 90))).toMatchObject({ den: 21, chas: 20, min: 30 });
  });

  it("непрочетените в областите се събират до общия брой", () => {
    const d = demoDnes(demoSabitia(SEGA), SEGA);
    expect(d.chisla).toHaveLength(6);
    expect(d.oblasti.reduce((a, o) => a + o.neprocheteni, 0)).toBe(d.neprocheteni);
    expect(d.neprocheteni).toBeGreaterThan(0);
  });
});
