import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PODPIS } from "./follow-up";
import type { TeamRole } from "./types";
import {
  ZATOPLYANE_KATEGORII,
  isZatoplyaneKategoriya,
  malkoIme,
  poKategorii,
  proveriNovLink,
  proveriUrl,
  vizhdaZatoplyane,
  zatopliSaobshtenie,
  zatopliShablon,
} from "./zatoplyane-rules";

const chlen = (role: TeamRole, org: string | null = null, modules?: Record<string, boolean>) =>
  ({ kind: "member", member: { role, org, permissions: modules ? { modules } : null } }) as const;

describe("кой вижда затоплящите материали", () => {
  it("сетър, клоузър, мениджър и Ивайло — да", () => {
    expect(vizhdaZatoplyane({ kind: "owner" })).toBe(true);
    expect(vizhdaZatoplyane(chlen("setter"))).toBe(true);
    expect(vizhdaZatoplyane(chlen("sales"))).toBe(true);
    expect(vizhdaZatoplyane(chlen("manager", "revstream"))).toBe(true);
  });

  it("консултантът (само гледа), напомнянията, изпълнението и маркетингът — не", () => {
    expect(vizhdaZatoplyane(chlen("manager", "konsultant"))).toBe(false);
    expect(vizhdaZatoplyane(chlen("napomnyane"))).toBe(false);
    expect(vizhdaZatoplyane(chlen("napomnyane", null, { zvanene: true }))).toBe(false);
    expect(vizhdaZatoplyane(chlen("delivery"))).toBe(false);
    expect(vizhdaZatoplyane(chlen("marketing"))).toBe(false);
    expect(vizhdaZatoplyane(null)).toBe(false);
  });

  it("профил с включена опашка, лийдове или продажби — да (той праща follow-up)", () => {
    expect(vizhdaZatoplyane(chlen("marketing", null, { zvanene: true }))).toBe(true);
    expect(vizhdaZatoplyane(chlen("delivery", null, { prodazhbi: true }))).toBe(true);
  });
});

describe("проверката на линка", () => {
  it("приема http/https и пази линка точно както е", () => {
    expect(proveriUrl("  https://promarketing.pw/uspehi  ")).toEqual({ ok: true, value: "https://promarketing.pw/uspehi" });
    expect(proveriUrl("http://example.com/a?b=1#c")).toEqual({ ok: true, value: "http://example.com/a?b=1#c" });
    expect(proveriUrl("https://invite.viber.com/?g2=AQAqzZ05GRKnLVdWtuxQm%2FpaRecgu2KbzUByCyptRY7b8fkm5KfWqkJNJ%2Fldl9ts").ok).toBe(true);
  });

  it("отказва всичко друго", () => {
    for (const bad of [
      "",
      "promarketing.pw/uspehi",
      "javascript:alert(1)",
      "ftp://files.example.com/a.pdf",
      "data:text/html,<script>alert(1)</script>",
      "https://ivan:parola@example.com/",
      "https://localhost:3000/",
      "https://example.com/с интервал",
      `https://example.com/${"a".repeat(500)}`,
    ]) {
      expect(proveriUrl(bad).ok, bad).toBe(false);
    }
  });

  it("не пуска пренасочване през Google (правилото „линкът точно какъвто е“)", () => {
    const r = proveriUrl("https://www.google.com/url?q=https://promarketing.pw/uspehi&sa=D&source=gmail&ust=1");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/google\.com\/url/);
  });
});

describe("новият линк от формата", () => {
  const dobar = {
    ime: "  🎥 Отзив ·   Мария, салон ",
    url: "https://promarketing.pw/otzivi/video/kati.mp4",
    kategoriya: "otzivi",
    koga: " „Ще стане ли при мен?“\n фризьори ",
  };

  it("чисти интервалите и връща категорията", () => {
    const r = proveriNovLink(dobar);
    expect(r).toEqual({
      ok: true,
      value: { ime: "🎥 Отзив · Мария, салон", url: "https://promarketing.pw/otzivi/video/kati.mp4", kategoriya: "otzivi", koga: "„Ще стане ли при мен?“ фризьори" },
    });
  });

  it("всяко поле е задължително и с граници", () => {
    expect(proveriNovLink({ ...dobar, ime: "ab" }).ok).toBe(false);
    expect(proveriNovLink({ ...dobar, ime: "x".repeat(121) }).ok).toBe(false);
    expect(proveriNovLink({ ...dobar, url: "javascript:alert(1)" }).ok).toBe(false);
    expect(proveriNovLink({ ...dobar, kategoriya: "ceni" }).ok).toBe(false);
    expect(proveriNovLink({ ...dobar, kategoriya: null }).ok).toBe(false);
    expect(proveriNovLink({ ...dobar, koga: "" }).ok).toBe(false);
    expect(proveriNovLink({ ...dobar, koga: "x".repeat(201) }).ok).toBe(false);
  });

  it("категориите са петте от оперативката", () => {
    expect([...ZATOPLYANE_KATEGORII]).toEqual(["otzivi", "kakvo-pravim", "dokazatelstva", "firmi", "pdf"]);
    expect(isZatoplyaneKategoriya("pdf")).toBe(true);
    expect(isZatoplyaneKategoriya("drugo")).toBe(false);
  });
});

describe("малкото име", () => {
  it("първото име от картона", () => {
    expect(malkoIme("Иван Петров")).toBe("Иван");
    expect(malkoIme("  Мария  ")).toBe("Мария");
    expect(malkoIme("Hristo Hristov")).toBe("Hristo");
  });

  it("главна буква, без титли, без емоджита и знаци", () => {
    expect(malkoIme("ИВАН ПЕТРОВ")).toBe("Иван");
    expect(malkoIme("иван")).toBe("Иван");
    expect(malkoIme("анна-мария стоянова")).toBe("Анна-Мария");
    expect(malkoIme("д-р Елена Иванова")).toBe("Елена");
    expect(malkoIme("Dr. Ivan Petrov")).toBe("Ivan");
    expect(malkoIme("ДУБЛИКАТ Петър П.")).toBe("Петър");
    expect(malkoIme("🌸Мария🌸")).toBe("Мария");
  });

  it("телефон, имейл, празно → без име", () => {
    expect(malkoIme("+359888123456")).toBe("");
    expect(malkoIme("ivan@abv.bg")).toBe("");
    expect(malkoIme("Без име")).toBe("");
    expect(malkoIme(null)).toBe("");
    expect(malkoIme("   ")).toBe("");
  });
});

describe("готовото съобщение", () => {
  const link = { url: "https://promarketing.pw/bezplatno/dokazatelstvata.pdf", kategoriya: "dokazatelstva" };

  it("името в поздрава, линкът на отделен ред, подписът отдолу", () => {
    const lines = zatopliSaobshtenie(link, "Иван").split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[0].startsWith("Здравей, Иван! ")).toBe(true);
    expect(lines[1]).toBe(link.url);
    expect(lines[2]).toBe(PODPIS);
  });

  it("„Вие“ и без име", () => {
    expect(zatopliSaobshtenie(link, "Иван", "vie").startsWith("Здравейте, Иван! Пращам Ви")).toBe(true);
    expect(zatopliSaobshtenie(link, "  ", "ti").startsWith("Здравей! ")).toBe(true);
    expect(zatopliSaobshtenie(link, "", "vie").startsWith("Здравейте! ")).toBe(true);
  });

  it("непозната категория → общият шаблон, пак с линка", () => {
    const t = zatopliSaobshtenie({ url: "https://example.com/x", kategoriya: "nesto" }, "Ани");
    expect(t).toContain("Здравей, Ани! ");
    expect(t.split("\n")[1]).toBe("https://example.com/x");
  });

  const shabloni = [...ZATOPLYANE_KATEGORII, null].map((k) => ({ k: String(k), ...zatopliShablon(k) }));

  it("всеки шаблон: поздрав с името, до 3 изречения, лек въпрос накрая", () => {
    for (const s of shabloni) {
      expect(s.ti, s.k).toMatch(/^Здравей, \{ime\}! /);
      expect(s.vie, s.k).toMatch(/^Здравейте, \{ime\}! /);
      for (const t of [s.ti, s.vie]) {
        const body = t.replace(/^Здравей(те)?, \{ime\}! /, "");
        expect(body.split(/(?<=[.!?])\s+/).filter(Boolean).length, `${s.k}: ${t}`).toBeLessThanOrEqual(3);
        expect(t.trim().endsWith("?"), `${s.k}: ${t}`).toBe(true);
      }
    }
  });

  it("без цени, обещания, натиск и тире (правилата за съобщения към лийд)", () => {
    const zabraneni = [/€|лв\.?|евро|цена|струва/i, /гарантира/i, /доход|печалб|изкарва/i, /да се чуем/i, /кога (ти|Ви) е удобно/i, /извинявам се/i, /гоня|досаждам|притискам|натиск/i, /—/];
    for (const s of shabloni) {
      for (const t of [s.ti, s.vie]) {
        for (const z of zabraneni) expect(z.test(t), `${s.k}: ${z} в „${t}“`).toBe(false);
      }
    }
  });

  it("„Вие“ е с главна буква в учтивия вариант", () => {
    const malko = /(?<!\p{L})(ви|вие|вас|ваш\p{L}*)(?!\p{L})/u;
    for (const s of shabloni) expect(malko.test(s.vie), `${s.k}: ${s.vie}`).toBe(false);
  });
});

describe("по категории", () => {
  it("редът е на категориите, непознатата отива в „Други“", () => {
    const g = poKategorii([
      { id: "1", kategoriya: "pdf" },
      { id: "2", kategoriya: "otzivi" },
      { id: "3", kategoriya: "nesto" },
      { id: "4", kategoriya: null },
      { id: "5", kategoriya: "otzivi" },
    ]);
    expect(g.map((x) => x.grupa)).toEqual(["otzivi", "kakvo-pravim", "dokazatelstva", "firmi", "pdf", "drugo"]);
    expect(g[0].linkove.map((l) => l.id)).toEqual(["2", "5"]);
    expect(g[0].label).toBe("⭐ Отзиви");
    expect(g[5].linkove.map((l) => l.id)).toEqual(["3", "4"]);
  });
});

describe("пълнежът в миграцията", () => {
  const sql = readFileSync(join(__dirname, "..", "..", "supabase", "migrations", "20261207120000_ekip_linkove_zatoplyane.sql"), "utf8");
  // редовете на values: ('kategoriya', 'ime', 'url', 'opisanie', red)
  const redove = [...sql.matchAll(/\(\s*'([a-z-]+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*(\d+)\)/g)].map((m) => ({
    kategoriya: m[1],
    ime: m[2],
    url: m[3],
    koga: m[4],
    red: Number(m[5]),
  }));

  it("има линкове във всяка категория, всеки минава проверката на формата", () => {
    expect(redove.length).toBeGreaterThanOrEqual(20);
    for (const k of ZATOPLYANE_KATEGORII) expect(redove.some((r) => r.kategoriya === k), k).toBe(true);
    for (const r of redove) expect(proveriNovLink(r).ok, r.ime).toBe(true);
    expect(new Set(redove.map((r) => r.url)).size).toBe(redove.length);
  });

  it("без записи от уебинара, без цени и без вътрешни страници", () => {
    for (const r of redove) {
      expect(r.url.startsWith("https://promarketing.pw/"), r.url).toBe(true);
      expect(r.url, r.url).not.toMatch(/uebinar|webinar|zapis|ivailopetev\.com|\/ekip|\/admin|\/materiali\/|ceni|oferta/i);
    }
  });

  it("файловете от сайта ги има в public/", () => {
    for (const r of redove) {
      const path = new URL(r.url).pathname;
      if (!/\.(pdf|mp4)$/.test(path)) continue;
      expect(existsSync(join(__dirname, "..", "..", "public", path)), path).toBe(true);
    }
  });
});
