import { describe, expect, it } from "vitest";
import { DEMO_BRANSHOVE, type DemoBransh } from "./priziv";
import {
  chastiNaReplika,
  chistoIme,
  IME_MAX,
  KRAI,
  PRIMEREN_NADPIS,
  SCENARII,
  STAPKI,
} from "./primeren-razgovor";

const KLUCHOVE = Object.keys(DEMO_BRANSHOVE) as DemoBransh[];

describe("примерните разговори на началната", () => {
  it.each(KLUCHOVE)("%s: 5 реплики и 4 плочки, всяка вързана с излязла реплика", (k) => {
    const s = SCENARII[k];
    expect(s.repliki).toHaveLength(5);
    expect(s.plochki).toHaveLength(4);
    expect(s.repliki.map((r) => r.koi)).toEqual(["agent", "klient", "agent", "klient", "agent"]);
    s.plochki.forEach((p, i) => {
      const svetva = STAPKI.find((x) => x.plochki > i);
      expect(svetva?.repliki).toBe(p.ot + 1);
    });
    expect(s.repliki[0].tekst).toContain("AI асистентът на {firma}");
    expect(s.repliki[1].tekst).toContain(s.klient);
  });

  it("няма дълго тире, гаранции и цени", () => {
    const vsichko = JSON.stringify(SCENARII) + PRIMEREN_NADPIS;
    expect(vsichko).not.toContain("—");
    expect(vsichko).not.toMatch(/гаранци/i);
    expect(vsichko).not.toContain("€");
    expect(vsichko).not.toMatch(/лв/i);
  });

  it("надписът казва, че разговорът е примерен и е с AI", () => {
    expect(PRIMEREN_NADPIS).toBe("Примерен разговор с AI. Имената и часовете са измислени.");
  });

  it("цялото демо е около 15 до 20 секунди и свършва с всичко на екрана", () => {
    const ms = STAPKI.reduce((a, s) => a + s.ms, 0);
    expect(ms).toBeGreaterThanOrEqual(15000);
    expect(ms).toBeLessThanOrEqual(20000);
    expect(STAPKI[KRAI]).toMatchObject({ repliki: 5, plochki: 4 });
  });

  it("името влиза в поздрава като текст, а без име остава браншът", () => {
    const s = SCENARII.salon;
    expect(chastiNaReplika(s.repliki[0], s, "<b>Ема</b>")[1]).toBe("<b>Ема</b>");
    expect(chastiNaReplika(s.repliki[0], s, "").join("")).toContain("AI асистентът на салона.");
    expect(chastiNaReplika(s.repliki[3], s, "Ема")).toEqual([s.repliki[3].tekst, "", ""]);
    expect(chistoIme("  „Студио   Ема“ ")).toBe("Студио Ема");
    expect(chistoIme("а".repeat(80))).toHaveLength(IME_MAX);
  });
});
