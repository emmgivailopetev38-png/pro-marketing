import { describe, expect, it } from "vitest";
import {
  daPratimIzvestie,
  denSofia,
  eDobarUrl,
  klyuchSreshta,
  otTelegram,
  pushTovar,
  temaOtTekst,
  validiraiSabitie,
  vTihChas,
} from "./rules";
import { PULS_NASTROIKI_PODRAZBIRANE as N } from "./types";

describe("validiraiSabitie", () => {
  it("чисто събитие минава, заглавието се подрязва", () => {
    expect(validiraiSabitie({ tema: "pari", zaglavie: "  Плащане ", tekst: "", url: "/admin/pari" })).toMatchObject({
      ok: true,
      s: { zaglavie: "Плащане", tekst: null, url: "/admin/pari" },
    });
  });
  it("грешното се отказва с име на полето", () => {
    for (const [pole, x] of [
      ["tema", { tema: "vremeto", zaglavie: "x" }],
      ["zaglavie", { tema: "pari", zaglavie: "   " }],
      ["zaglavie", { tema: "pari", zaglavie: "x".repeat(201) }],
      ["tekst", { tema: "pari", zaglavie: "x", tekst: "x".repeat(2001) }],
      ["vazhnost", { tema: "pari", zaglavie: "x", vazhnost: "mnogo" }],
      ["dedupe_key", { tema: "pari", zaglavie: "x", dedupe_key: "x".repeat(201) }],
      ["url", { tema: "pari", zaglavie: "x", url: "//zlo.com" }],
    ] as const) {
      const r = validiraiSabitie(x);
      expect(r.ok ? "" : r.greshka).toContain(pole);
    }
    expect(validiraiSabitie(null).ok).toBe(false);
  });
  it("адресите: само път в сайта или https", () => {
    for (const u of ["/admin", "/puls?s=1#x", "https://meet.google.com/abc"]) expect(eDobarUrl(u)).toBe(true);
    for (const u of ["//zlo.com", "/\\zlo.com", "http://x.com", "javascript:alert(1)", "https://", "admin"]) expect(eDobarUrl(u)).toBe(false);
  });
});

describe("otTelegram", () => {
  it("маха етикетите, декодира и взима първия ред за заглавие", () => {
    expect(
      otTelegram("\n🔥 <b>Иван &amp; Ко</b> &lt;3\nред две\n<i>ред &quot;три&quot;</i>", [{ text: "Профил", url: "https://promarketing.pw/admin/clients/1?x=2" }])
    ).toEqual({ zaglavie: "🔥 Иван & Ко <3", tekst: 'ред две\nред "три"', url: "/admin/clients/1?x=2" });
  });
  it("двойно екранираното не се декодира два пъти", () => {
    expect(otTelegram("&amp;lt;b&amp;gt;").zaglavie).toBe("&lt;b&gt;");
  });
  it("редът „Картонът“ става адрес, не текст", () => {
    expect(otTelegram('📞 Иван\n<a href="https://promarketing.pw/admin/clients/7">Картонът</a>')).toEqual({
      zaglavie: "📞 Иван",
      tekst: null,
      url: "/admin/clients/7",
    });
  });
  it("чужд https адрес остава, опасният пада", () => {
    expect(otTelegram("x", [{ text: "a", url: "https://mail.google.com/x" }]).url).toBe("https://mail.google.com/x");
    expect(otTelegram("x", [{ text: "a", url: "javascript:1" }]).url).toBeNull();
  });
  it("дълъг първи ред: заглавие до 140 с „…“, целият е в текста", () => {
    const r = otTelegram("а".repeat(300));
    expect(Array.from(r.zaglavie)).toHaveLength(140);
    expect(r.zaglavie.endsWith("…")).toBe(true);
    expect(r.tekst).toBe("а".repeat(300));
  });
  it("празно съобщение пак е валидно събитие", () => {
    expect(validiraiSabitie({ tema: "sistema", ...otTelegram("<b></b>") }).ok).toBe(true);
  });
});

describe("temaOtTekst", () => {
  it.each([
    ["Приета оферта — фактура", "prodazhba"],
    ["Засечено плащане", "pari"],
    ["Нов лийд", "zapitvane"],
    ["Записа среща", "sreshta"],
    ["Отговори на писмото", "imeil"],
    ["Нещо друго", "sistema"],
  ])("%s → %s", (t, tema) => expect(temaOtTekst(t)).toEqual({ tema, vazhnost: "normalno" }));
});

describe("тихите часове (22–8, София)", () => {
  const v = (iso: string) => vTihChas(new Date(iso), N);
  it("зимно време (UTC+2)", () => {
    expect(v("2026-12-22T19:59:00Z")).toBe(false); // 21:59
    expect(v("2026-12-22T20:00:00Z")).toBe(true); // 22:00
    expect(v("2026-12-22T22:30:00Z")).toBe(true); // 00:30
    expect(v("2026-12-22T05:59:00Z")).toBe(true); // 07:59
    expect(v("2026-12-22T06:00:00Z")).toBe(false); // 08:00
  });
  it("лятно време (UTC+3)", () => {
    expect(v("2026-07-01T19:00:00Z")).toBe(true); // 22:00
    expect(v("2026-07-01T04:59:00Z")).toBe(true); // 07:59
    expect(v("2026-07-01T05:00:00Z")).toBe(false); // 08:00
  });
  it("еднакви часове = няма тихи; прозорец в деня също работи", () => {
    expect(vTihChas(new Date("2026-12-22T01:00:00Z"), { tih_ot: 8, tih_do: 8 })).toBe(false);
    expect(vTihChas(new Date("2026-12-22T11:00:00Z"), { tih_ot: 13, tih_do: 15 })).toBe(true);
    expect(vTihChas(new Date("2026-12-22T13:00:00Z"), { tih_ot: 13, tih_do: 15 })).toBe(false);
  });
  it("денят е по София", () => {
    expect(denSofia(new Date("2026-12-22T22:30:00Z"))).toBe("2026-12-23");
  });
});

describe("daPratimIzvestie", () => {
  const den = new Date("2026-12-22T10:00:00Z");
  const nosht = new Date("2026-12-22T23:00:00Z");
  it("тихо никога, нормално само денем, важно винаги", () => {
    expect(daPratimIzvestie({ tema: "pari", vazhnost: "tiho" }, N, den)).toBe(false);
    expect(daPratimIzvestie({ tema: "pari" }, N, den)).toBe(true);
    expect(daPratimIzvestie({ tema: "pari" }, N, nosht)).toBe(false);
    expect(daPratimIzvestie({ tema: "pari", vazhnost: "vazhno" }, N, nosht)).toBe(true);
  });
  it("изключената тема мълчи и за важното", () => {
    const n = { ...N, temi: { pari: false } };
    expect(daPratimIzvestie({ tema: "pari", vazhnost: "vazhno" }, n, den)).toBe(false);
    expect(daPratimIzvestie({ tema: "imeil" }, n, den)).toBe(true);
  });
});

describe("pushTovar", () => {
  it("емоджи на темата, текст до 180, адрес към събитието", () => {
    const t = pushTovar({ id: "a1", tema: "pari", zaglavie: "Плащане", tekst: "x".repeat(400) }, 3);
    expect(t).toMatchObject({ id: "a1", tema: "pari", zaglavie: "💰 Плащане", otvori: "/puls?s=a1", neprocheteni: 3 });
    expect(Array.from(t.tekst!)).toHaveLength(180);
  });
  it("второ емоджи не се слага, цифрата не е емоджи", () => {
    expect(pushTovar({ id: "1", tema: "sreshta", zaglavie: "❌ Отказана", tekst: null }, 0).zaglavie).toBe("❌ Отказана");
    expect(pushTovar({ id: "1", tema: "sreshta", zaglavie: "3 срещи", tekst: null }, 0).zaglavie).toBe("📅 3 срещи");
  });
});

describe("klyuchSreshta", () => {
  const iso = "2026-12-23T12:00:00.000Z";
  it("телефонът в какъвто и да е вид дава един ключ", () => {
    const k = klyuchSreshta("zapisana", { phone: "+359 888 123 456", email: "a@b.bg", iso });
    expect(klyuchSreshta("zapisana", { phone: "0888123456", iso: "2026-12-23T14:00:00+02:00" })).toBe(k);
  });
  it("без телефон — имейлът; плейсхолдърът не слива двама души", () => {
    expect(klyuchSreshta("zapisana", { email: "A@b.bg", iso })).toContain(":a@b.bg:");
    const p = { email: "bez-imeil@promarketing.pw", iso };
    expect(klyuchSreshta("zapisana", { ...p, name: "Иван" })).not.toBe(klyuchSreshta("zapisana", { ...p, name: "Петър" }));
  });
});

describe("klyuchoveSreshta", () => {
  const iso = "2026-12-23T12:00:00.000Z";
  it("дава ключ по телефон и по имейл за една и съща среща", async () => {
    const { klyuchoveSreshta, klyuchSreshta } = await import("./rules");
    const k = klyuchoveSreshta("zapisana", { phone: "+359 877 399 963", email: "Ivan@Example.com", name: "Иван", iso });
    expect(k).toContain(klyuchSreshta("zapisana", { phone: "0877399963", iso }));
    expect(k).toContain(klyuchSreshta("zapisana", { email: "ivan@example.com", iso }));
    expect(new Set(k).size).toBe(k.length);
  });
  it("само с имейл съвпада с един от ключовете на записа с телефон + имейл", async () => {
    const { klyuchoveSreshta } = await import("./rules");
    const pulen = klyuchoveSreshta("zapisana", { phone: "0877399963", email: "ivan@example.com", name: "Иван", iso });
    const samoImeil = klyuchoveSreshta("zapisana", { email: "ivan@example.com", name: "Иван Петров", iso });
    expect(samoImeil.some((x) => pulen.includes(x))).toBe(true);
  });
  it("без телефон и имейл остава само ключът по име", async () => {
    const { klyuchoveSreshta } = await import("./rules");
    const k = klyuchoveSreshta("zapisana", { name: "Иван", email: "bez-imeil@promarketing.pw", iso });
    expect(k).toHaveLength(1);
    expect(k[0]).not.toContain(":?:");
  });
});
