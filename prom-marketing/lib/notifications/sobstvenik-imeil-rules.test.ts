// @vitest-environment node
import { describe, expect, it } from "vitest";
import { TEKST_MAX, TEMA_MAX, chistaTema, sglobiPismo } from "./sobstvenik-imeil-rules";

const osnova = {
  tema: "🎁 Георги поръча демо · Иван Петров",
  zaglavie: "Георги поръча демо за Иван Петров.",
  redove: [
    { etiket: "Поръча", stoinost: "Георги" },
    { etiket: "Запис на срещата", stoinost: null },
    { etiket: "Град", stoinost: "  " },
  ],
  tekstEtiket: "Заданието",
  tekst: "Иска заявки по телефона.\nВтори ред.",
  butoni: [{ text: "Картонът", url: "https://promarketing.pw/ekip/liid/abc#demo" }],
};

describe("темата", () => {
  it("нов ред и излишни интервали стават един интервал", () => {
    expect(chistaTema("  Нов клиент\r\nBcc: zlo@x.bg   тук ")).toBe("Нов клиент Bcc: zlo@x.bg тук");
  });
  it("дългата се реже", () => {
    const t = chistaTema("а".repeat(400));
    expect(t.length).toBe(TEMA_MAX);
    expect(t.endsWith("…")).toBe(true);
  });
});

describe("писмото до собственика", () => {
  it("носи заглавието, пълните редове, текста и връзката", () => {
    const p = sglobiPismo(osnova);
    expect(p.subject).toBe("🎁 Георги поръча демо · Иван Петров");
    expect(p.html).toContain("<strong>Георги поръча демо за Иван Петров.</strong>");
    expect(p.html).toContain("Поръча:");
    expect(p.html).toContain("Заданието:");
    expect(p.html).toContain("Иска заявки по телефона.<br/>Втори ред.");
    expect(p.html).toContain('<a href="https://promarketing.pw/ekip/liid/abc#demo">Картонът</a>');
    expect(p.text).toContain("Поръча: Георги");
    expect(p.text).toContain("Картонът: https://promarketing.pw/ekip/liid/abc#demo");
  });

  it("празните редове не се показват", () => {
    const p = sglobiPismo(osnova);
    expect(p.html).not.toContain("Запис на срещата");
    expect(p.html).not.toContain("Град");
    expect(p.text).not.toContain("Град");
  });

  it("текст отвън се екранира навсякъде в HTML-а", () => {
    const p = sglobiPismo({
      ...osnova,
      zaglavie: "<b>Иван</b>",
      redove: [{ etiket: "Клиент", stoinost: '<img src=x onerror="a()">' }],
      tekst: "<script>alert(1)</script>",
      zabelezhka: "<i>внимание</i>",
    });
    expect(p.html).not.toContain("<script>");
    expect(p.html).not.toContain("<img");
    expect(p.html).not.toContain("<b>Иван</b>");
    expect(p.html).not.toContain("<i>внимание</i>");
    expect(p.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    // в чистия текст остава суровата стойност
    expect(p.text).toContain("<script>alert(1)</script>");
  });

  it("връзка, която не е https, не влиза", () => {
    const p = sglobiPismo({
      ...osnova,
      butoni: [
        { text: "Лош", url: "javascript:alert(1)" },
        { text: "С кавичка", url: 'https://x.bg/"onmouseover="a()' },
        { text: "Добър", url: "https://promarketing.pw/admin/afiliati" },
      ],
    });
    expect(p.html).not.toContain("javascript:");
    expect(p.html).not.toContain("onmouseover");
    expect(p.html).toContain('<a href="https://promarketing.pw/admin/afiliati">Добър</a>');
    expect(p.text).not.toContain("Лош");
  });

  it("без текст, забележка и връзки писмото пак е цяло", () => {
    const p = sglobiPismo({ tema: "Т", zaglavie: "З", redove: [], butoni: [] });
    expect(p.html).toContain("<strong>З</strong>");
    expect(p.html).not.toContain("<table");
    expect(p.html).not.toContain("⚠️");
    expect(p.text).toBe("З");
  });

  it("много дълго задание се реже", () => {
    const p = sglobiPismo({ ...osnova, tekst: "я".repeat(TEKST_MAX + 500) });
    expect(p.text).toContain("…");
    expect(p.text.length).toBeLessThan(TEKST_MAX + 300);
  });
});
