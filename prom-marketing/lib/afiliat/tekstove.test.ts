import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OTZIVI } from "@/lib/site/otzivi";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { VIBER_NAI_DALAG } from "./link";
import { OBUCHENIE_SLED_DA, OBUCHENIE_S_LINK, OBUCHENIE_VAPROS, IMEIL, IMEIL_SLED_DA, IZBOR_BEZ_FIRMA, PISANE_CHAT, POSTOVE, SAOBSHTENIA, SAOBSHTENIA_SRESHTA, SAOBSHTENIA_VAPROS, STAPKI_AFILIAT, USLOVIA, imeilSledDa, imeilTekst, linkZa, podSnimka, podVideo, sLink } from "./tekstove";

const LINK = "https://promarketing.pw/r/abc123";
const PODPIS = "🌐 petevai.com · promarketing.pw";
/* Старият призив: човекът само оставя телефона си и чака обаждане. */
const STAROTO = /остав\p{L}* (?:си )?телефона|ще (?:ти|Ви) (?:звънн|се обад)/iu;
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
  expect(t).toMatch(/[Дд]ен и час/);
  expect(t).not.toMatch(STAROTO);
};
/* Първото съобщение само пита: никакъв линк и никакъв домейн. */
const samoVapros = (t: string) => {
  expect(t).not.toMatch(/\{LINK\}|https?:|promarketing\.pw|petevai\.com/);
  expect(t).toMatch(/презентация\?/);
  expect(t).not.toMatch(/[—–]/);
};

describe("готовите съобщения на афилиейта", () => {
  it("всяко носи линка на профила, подписа и целия призив", () => {
    expect(SAOBSHTENIA.length).toBeGreaterThanOrEqual(6);
    expect(new Set(SAOBSHTENIA.map((s) => s.id)).size).toBe(SAOBSHTENIA.length);
    for (const s of SAOBSHTENIA) zakoni(sLink(s.tekst, LINK));
  });
  it("първото съобщение до фирма: само въпрос, без линк, влиза цяло във Viber", () => {
    expect(SAOBSHTENIA_VAPROS).toHaveLength(3);
    for (const s of SAOBSHTENIA_VAPROS) {
      samoVapros(s.tekst);
      expect(s.tekst.trim(), s.id).toMatch(/\?$/);
      expect(s.tekst).toContain("Партньор съм на Pro Marketing");
      expect(s.tekst.length, s.id).toBeLessThanOrEqual(VIBER_NAI_DALAG);
    }
    const id = [...SAOBSHTENIA_VAPROS, ...SAOBSHTENIA].map((s) => s.id);
    expect(new Set(id).size).toBe(id.length);
  });
  it("постовете и второто писмо носят целия призив, първото писмо само пита", () => {
    for (const p of POSTOVE) zakoni(sLink(p.tekst, LINK));
    zakoni(imeilSledDa(LINK, "Мария"));
    samoVapros(imeilTekst(LINK, "Мария"));
    for (const t of [imeilSledDa(LINK, "Мария"), imeilTekst(LINK, "Мария")]) expect(t).toContain("Поздрави,\nМария");
  });
  /* Решение от 30.12.2026 (Ивайло): „линковете да имат календар и да сетват срещи директно“.
     Отменя забраната от 27.12.2026 да се споменава избор на ден и час. */
  it("всеки текст с линка води към избор на ден и час, а обещание с числа за часовете няма", () => {
    for (const g of [...POSTOVE, ...SAOBSHTENIA, ...SAOBSHTENIA_SRESHTA, ...OBUCHENIE_SLED_DA, ...OBUCHENIE_S_LINK, IMEIL_SLED_DA]) expect(g.tekst, JSON.stringify(g).slice(0, 60)).toMatch(/[Дд]ен и час/);
    const vsichko = JSON.stringify([POSTOVE, SAOBSHTENIA_VAPROS, SAOBSHTENIA, OBUCHENIE_VAPROS, OBUCHENIE_SLED_DA, OBUCHENIE_S_LINK, IMEIL, IMEIL_SLED_DA, PISANE_CHAT, STAPKI_AFILIAT, USLOVIA, podVideo("", LINK)]);
    expect(vsichko).not.toMatch(/не записваш|между 12 и 18|Фирма и дейност/iu);
    expect(JSON.stringify(PISANE_CHAT)).toMatch(/[Дд]ен и час/);
    expect(JSON.stringify(STAPKI_AFILIAT)).toMatch(/[Дд]ен и час/);
  });
  it("съобщенията към линка за среща: пет, линкът на свой ред, целият призив, без въпрос", () => {
    expect(SAOBSHTENIA_SRESHTA).toHaveLength(5);
    const id = [...SAOBSHTENIA_VAPROS, ...SAOBSHTENIA, ...SAOBSHTENIA_SRESHTA].map((g) => g.id);
    expect(new Set(id).size).toBe(id.length);
    for (const g of SAOBSHTENIA_SRESHTA) {
      expect(g.link, g.id).toBe("sreshta");
      expect(g.tekst, g.id).toMatch(/\n\n\{LINK\}\n\n🌐 petevai\.com · promarketing\.pw$/);
      for (const x of [/безплатна(?:та)? консултация/, /безплатно демо/, /тестов период/, /онлайн/i]) expect(g.tekst, g.id).toMatch(x);
      expect(g.tekst, g.id).not.toMatch(/[—–?]|гарант|€|\d+ дни/);
      expect(g.tekst, g.id).not.toMatch(STAROTO);
    }
  });
  it("кой линк влиза: след „да“ за среща, първото запознаване и постовете с презентацията", () => {
    const linkove = { prezentacia: "П", sreshta: "С" };
    const sas = (g: { link?: "sreshta" }) => linkZa(g, linkove);
    for (const g of [...SAOBSHTENIA_SRESHTA, ...OBUCHENIE_SLED_DA, ...SAOBSHTENIA.filter((x) => x.id === "pokana-sreshta")]) expect(sas(g), g.id).toBe("С");
    for (const g of [...POSTOVE, ...OBUCHENIE_S_LINK, ...SAOBSHTENIA.filter((x) => x.id !== "pokana-sreshta")]) expect(sas(g), g.id).toBe("П");
    expect(linkZa({ link: "sreshta" }, { prezentacia: "П", sreshta: null })).toBe("П");
  });
  it("условията: кой избира часа, екипът и без дума за процента от екипа", () => {
    const t = (z: string) => USLOVIA.find((u) => u.z === z)?.t ?? "";
    expect(t("Срещата с клиента")).toMatch(/сам си избира ден и час.*онлайн, 60 минути.*„Запиши среща“ или „Моите клиенти“.*само телефона си/);
    expect(t("Твоят екип")).toMatch(/„Моят екип“.*колко клиенти е записал, колко срещи и колко сделки.*Комисионната за клиента е за този, който го е довел/);
    expect(t("Твоят екип")).not.toMatch(/процент|%/i);
  });
});

/* AI обучението е за хора без фирма (Ивайло, 27.12.2026). Призивът тук е само безплатната
   консултация: демото за фирмата и тестовият период са за фирми и нарочно ги няма. */
describe("готовите съобщения за AI обучение", () => {
  // \b не работи с кирилица в JS, затова „лв“ се пази с \p{L} от двете страни.
  const CENA = /€|евро|лева|(?<!\p{L})лв(?!\p{L})/iu;
  const ZA_FIRMI = /демо|тестов период/i;
  const bezObeshtania = (t: string) => {
    expect(t).not.toMatch(/[—–]/);
    expect(t).not.toMatch(/гарантир|доход|печал/i);
    expect(t).not.toMatch(CENA);
    expect(t).not.toMatch(ZA_FIRMI);
  };

  it("пазачите хващат цена и призива за фирми", () => {
    for (const c of ["500 лв", "500лв.", "500 лева", "250 €", "250 евро"]) expect(c).toMatch(CENA);
    for (const d of ["Демо за фирмата", "безплатно демо", "Тестов период"]) expect(d).toMatch(ZA_FIRMI);
    expect("Здравейте, първата чернова е готова").not.toMatch(CENA);
  });

  it("първото съобщение: с въпрос накрая и без никакъв линк", () => {
    expect(OBUCHENIE_VAPROS.length).toBeGreaterThanOrEqual(3);
    for (const s of OBUCHENIE_VAPROS) {
      expect(s.tekst).not.toContain("{LINK}");
      expect(s.tekst).not.toMatch(/https?:|promarketing\.pw|petevai\.com/);
      expect(s.tekst.trim()).toMatch(/\?$/);
      expect(s.tekst).toContain("Партньор съм на Pro Marketing");
      samoVapros(s.tekst);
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
      expect(t).toMatch(/[Дд]ен и час/);
      expect(t).toMatch(/само телефона си/);
      bezObeshtania(t);
    }
  });

  it("всяко съобщение с линк казва кой избор да се натисне, ако оставя само телефон", () => {
    expect(readFileSync(join(process.cwd(), "components/prezentacia/FormaPrezentacia.tsx"), "utf8")).toContain(`"${IZBOR_BEZ_FIRMA}"`);
    for (const s of [...OBUCHENIE_SLED_DA, ...OBUCHENIE_S_LINK]) expect(s.tekst, s.id).toContain(`„${IZBOR_BEZ_FIRMA}“`);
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
