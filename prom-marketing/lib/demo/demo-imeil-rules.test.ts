// @vitest-environment node
import { describe, expect, it } from "vitest";
import { demoPismo, imeilOk, podatel, posledenDoskoro, tekstSLink, validirajPismo } from "./demo-imeil-rules";

const URL = "https://promarketing.pw/demo/x/y?k=ab12cd34";

describe("линкът винаги е в текста", () => {
  it("има го → текстът не се пипа", () => {
    expect(tekstSLink(`Здравей!\nЕто: ${URL}`, URL)).toBe(`Здравей!\nЕто: ${URL}`);
  });
  it("няма го (изтрит) → добавя се на отделен ред", () => {
    expect(tekstSLink("Здравей! Ето демото.", URL)).toBe(`Здравей! Ето демото.\n\n${URL}`);
  });
  it("празен текст → само линкът", () => {
    expect(tekstSLink("  ", URL)).toBe(URL);
  });
  it("линк без ?k= не се брои за личния", () => {
    expect(tekstSLink("Виж https://promarketing.pw/demo/x/y", URL)).toBe(`Виж https://promarketing.pw/demo/x/y\n\n${URL}`);
  });
});

describe("имейлът", () => {
  it("валиден", () => {
    expect(imeilOk("ivan@firma.bg")).toBe(true);
    expect(imeilOk(" Ivan.P@Firma.co.uk ")).toBe(true);
  });
  it("невалиден и служебният на ръчните лийдове", () => {
    expect(imeilOk("ivan@")).toBe(false);
    expect(imeilOk("ivan firma.bg")).toBe(false);
    expect(imeilOk("a@b")).toBe(false);
    expect(imeilOk("bez-imeil@promarketing.pw")).toBe(false);
    expect(imeilOk(null)).toBe(false);
  });
});

describe("не повече от 1 писмо за същото демо на същия адрес за 10 мин", () => {
  const now = new Date("2026-12-17T12:00:00Z");
  it("пратено преди 5 мин на същия адрес → спира, с часа", () => {
    expect(posledenDoskoro([{ at: "2026-12-17T11:55:00Z", to: "Ivan@firma.bg" }], "ivan@firma.bg", now)).toBe("2026-12-17T11:55:00Z");
  });
  it("преди 11 мин или на друг адрес → може", () => {
    expect(posledenDoskoro([{ at: "2026-12-17T11:49:00Z", to: "ivan@firma.bg" }], "ivan@firma.bg", now)).toBeNull();
    expect(posledenDoskoro([{ at: "2026-12-17T11:58:00Z", to: "drug@firma.bg" }], "ivan@firma.bg", now)).toBeNull();
  });
});

describe("проверка на писмото", () => {
  it("тема ≤ 120, текст ≤ 2000, имейлът валиден", () => {
    expect(validirajPismo({ to: "a@b.bg", tema: "Демото", tekst: "Здравей" }).ok).toBe(true);
    expect(validirajPismo({ to: "a@b.bg", tema: "т".repeat(121), tekst: "x" }).ok).toBe(false);
    expect(validirajPismo({ to: "a@b.bg", tema: "Демото", tekst: "т".repeat(2001) }).ok).toBe(false);
    expect(validirajPismo({ to: "a@b.bg", tema: " ", tekst: "x" }).ok).toBe(false);
    expect(validirajPismo({ to: "лошо", tema: "Демото", tekst: "x" }).ok).toBe(false);
  });
});

describe("писмото", () => {
  it("HTML: текстът с нови редове, бутон към личния линк, подпис, без пренасочвания", () => {
    const p = demoPismo({ tekst: `Здравей, Ваня!\nЕто демото: ${URL}`, url: URL });
    expect(p.html).toContain("Здравей, Ваня!<br>");
    expect(p.html).toContain(`href="${URL.replace(/&/g, "&amp;")}"`);
    expect(p.html).toContain("▶ Отвори демото");
    expect(p.html).toContain("🌐 promarketing.pw");
    expect(p.html).not.toMatch(/google\.com\/url|redirect/);
    expect(p.text).toContain(URL);
    expect(p.text).toContain("🌐 promarketing.pw");
  });
  it("бяга от HTML в текста", () => {
    expect(demoPismo({ tekst: "<b>x</b>", url: URL }).html).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});

describe("подателят", () => {
  it("името на търговеца пред адреса от EMAIL_FROM", () => {
    expect(podatel("ProMarketing <oferti@promarketing.pw>", "Георги")).toBe("Георги · ProMarketing <oferti@promarketing.pw>");
    expect(podatel("oferti@promarketing.pw", "Георги")).toBe("Георги · ProMarketing <oferti@promarketing.pw>");
  });
  it("чисти кавички и ъглови скоби от името", () => {
    expect(podatel("a@b.bg", 'Ге"<ор>ги')).toBe("Георги · ProMarketing <a@b.bg>");
  });
});
