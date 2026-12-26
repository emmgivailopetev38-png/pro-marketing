import { describe, expect, it } from "vitest";
import { OTZIVI } from "@/lib/site/otzivi";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { OBUCHENIE_SLED_DA, OBUCHENIE_S_LINK, OBUCHENIE_VAPROS, SAOBSHTENIA, podSnimka, podVideo, sLink } from "./tekstove";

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

/* AI обучението е за хора без фирма (Ивайло, 27.12.2026). Призивът тук е само безплатната
   консултация: демото за фирмата и тестовият период са за фирми и нарочно ги няма. */
describe("готовите съобщения за AI обучение", () => {
  const bezObeshtania = (t: string) => {
    expect(t).not.toMatch(/[—–]/);
    expect(t).not.toMatch(/гарантир|доход|печал/i);
    expect(t).not.toMatch(/€|евро|\bлв\b|лева/i);
    expect(t).not.toMatch(/демо|тестов период/);
  };

  it("първото съобщение: с въпрос накрая и без никакъв линк", () => {
    expect(OBUCHENIE_VAPROS.length).toBeGreaterThanOrEqual(3);
    for (const s of OBUCHENIE_VAPROS) {
      expect(s.tekst).not.toContain("{LINK}");
      expect(s.tekst).not.toMatch(/https?:|promarketing\.pw|petevai\.com/);
      expect(s.tekst.trim()).toMatch(/\?$/);
      expect(s.tekst).toContain("Партньор съм на Pro Marketing");
      expect(s.tekst).toMatch(/безплатна консултация/);
      bezObeshtania(s.tekst);
    }
  });

  it("след „да“ и направо с линка: линкът на профила, подписът и безплатната консултация", () => {
    expect(OBUCHENIE_SLED_DA.length).toBeGreaterThanOrEqual(1);
    expect(OBUCHENIE_S_LINK.length).toBeGreaterThanOrEqual(3);
    for (const s of [...OBUCHENIE_SLED_DA, ...OBUCHENIE_S_LINK]) {
      const t = sLink(s.tekst, LINK);
      expect(t).toContain(LINK);
      expect(t).not.toContain("{LINK}");
      expect(t).toContain(PODPIS);
      expect(t).toMatch(/[Кк]онсултаци/);
      expect(t).toMatch(/[Бб]езплатн/);
      bezObeshtania(t);
    }
  });

  it("няма две съобщения с едно и също id", () => {
    const vsichki = [...OBUCHENIE_VAPROS, ...OBUCHENIE_SLED_DA, ...OBUCHENIE_S_LINK];
    expect(new Set(vsichki.map((s) => s.id)).size).toBe(vsichki.length);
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
