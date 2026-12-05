import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  FOLLOW_UP,
  FOLLOW_UP_GRAFIK_MSG,
  FOLLOW_UP_VIDEA,
  PODPIS,
  followUpText,
  materialLink,
  withName,
} from "./follow-up";

const allMsgs = [
  ...FOLLOW_UP.map((m) => ({ id: m.id, ...m.msg })),
  ...FOLLOW_UP_VIDEA.map((v) => ({ id: v.id, ...v.msg })),
  ...FOLLOW_UP_GRAFIK_MSG.map((g) => ({ id: g.id, ...g.msg })),
];

describe("follow-up съобщенията", () => {
  it("всяко има „ти“ и „Вие“ и поздрав с името", () => {
    for (const m of allMsgs) {
      expect(m.ti, m.id).toMatch(/^Здравей, \{ime\}! /);
      expect(m.vie, m.id).toMatch(/^Здравейте, \{ime\}! /);
    }
  });

  it("до 3 изречения след поздрава и лек въпрос накрая", () => {
    for (const m of allMsgs) {
      for (const t of [m.ti, m.vie]) {
        const body = t.replace(/^Здравей(те)?, \{ime\}! /, "");
        const sentences = body.split(/(?<=[.!?])\s+/).filter(Boolean);
        expect(sentences.length, `${m.id}: ${t}`).toBeLessThanOrEqual(3);
        expect(t.trim().endsWith("?"), `${m.id}: ${t}`).toBe(true);
      }
    }
  });

  it("без забранените думи (правилата за съобщения към лийд)", () => {
    const forbidden = [/да се чуем/i, /кога (ти|Ви) е удобно/i, /извинявам се/i, /гоня/i, /досаждам/i, /притискам/i, /гарантиран/i, /парите обратно/i, /—/];
    for (const m of allMsgs) {
      for (const t of [m.ti, m.vie]) {
        for (const f of forbidden) expect(f.test(t), `${m.id}: ${f} в „${t}“`).toBe(false);
      }
    }
  });

  it("„Вие“ е с главна буква в учтивия вариант", () => {
    const malko = /(?<!\p{L})(ви|вие|вас|ваш\p{L}*)(?!\p{L})/u;
    for (const m of allMsgs) expect(malko.test(m.vie), `${m.id}: ${m.vie}`).toBe(false);
    // и проверката хваща малкото „ви“
    expect(malko.test("Пращам ви файла")).toBe(true);
  });
});

describe("готовият текст", () => {
  it("името, линкът на отделен ред и подписът", () => {
    const m = FOLLOW_UP.find((x) => x.id === "kak-se-plashta")!;
    const t = followUpText(m.msg.ti, "Мария", materialLink(m));
    const lines = t.split("\n");
    expect(lines[0].startsWith("Здравей, Мария! ")).toBe(true);
    expect(lines[1]).toBe("https://promarketing.pw/bezplatno/kak-se-plashta.pdf");
    expect(lines[2]).toBe(PODPIS);
  });

  it("без име остава „Здравей!“", () => {
    expect(withName("Здравей, {ime}! Пращам ти файла.", "  ")).toBe("Здравей! Пращам ти файла.");
    expect(withName("Здравейте, {ime}! Пращам Ви файла.", "")).toBe("Здравейте! Пращам Ви файла.");
  });

  it("страница без PDF дава своя адрес", () => {
    const glas = FOLLOW_UP.find((x) => x.id === "glas-eli")!;
    expect(materialLink(glas)).toBe("https://promarketing.pw/glas");
  });
});

describe("файловете", () => {
  it("всеки PDF съществува в public/", () => {
    for (const m of FOLLOW_UP) {
      if (!m.pdf) continue;
      expect(existsSync(join(process.cwd(), "public", m.pdf)), m.pdf).toBe(true);
    }
  });
});
