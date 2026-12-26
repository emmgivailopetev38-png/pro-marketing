import { describe, expect, it } from "vitest";
import { OTZIVI } from "@/lib/site/otzivi";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { SAOBSHTENIA, podSnimka, podVideo, sLink } from "./tekstove";

const LINK = "https://promarketing.pw/r/abc123";
const PODPIS = "🌐 petevai.com · promarketing.pw";
/* Законите за текст: без дълго тире, призивът носи консултация + демо + тестов период. */
const zakoni = (t: string) => {
  expect(t).toContain(LINK);
  expect(t).not.toContain("{LINK}");
  expect(t).toContain(PODPIS);
  expect(t).not.toMatch(/[—–]/);
  expect(t).toMatch(/[Кк]онсултаци/);
  expect(t).toMatch(/безплатн/);
  expect(t).toMatch(/безплатно демо/);
  expect(t).toMatch(/тестов период/);
};

describe("готовите съобщения на афилиейта", () => {
  it("всяко носи линка на профила, подписа и целия призив", () => {
    expect(SAOBSHTENIA.length).toBeGreaterThanOrEqual(6);
    expect(new Set(SAOBSHTENIA.map((s) => s.id)).size).toBe(SAOBSHTENIA.length);
    for (const s of SAOBSHTENIA) zakoni(sLink(s.tekst, LINK));
  });
});

describe("текстът под материал от доволен клиент", () => {
  it("за всяко видео от сайта има описание кой говори", () => {
    // Страницата с материалите показва видеата без краткото повторение на Нели.
    for (const v of OTZIVI_VIDEA.filter((x) => x.key !== "neli-kratko")) {
      const t = podVideo(v.key, LINK);
      zakoni(t);
      expect(t).not.toContain("Във видеото говори клиент на Pro Marketing. За");
    }
  });
  it("непознато видео пада на общото изречение", () => {
    zakoni(podVideo("няма-такова", LINK));
  });
  it("под снимка: дейността идва от етикета на отзива", () => {
    for (const o of OTZIVI) zakoni(podSnimka(o.etiket, LINK));
    expect(podSnimka("клиент · онлайн магазин", LINK)).toContain("клиент на Pro Marketing (онлайн магазин).");
    expect(podSnimka("", LINK)).toContain("клиент на Pro Marketing. За");
  });
});
