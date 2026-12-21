import { describe, expect, it } from "vitest";
import { NAPOMNYANIA, dalzhimiImeili, sglobiImeil } from "./napomnyania";
import { IMEILI_TEKSTOVE, SMS_TEKSTOVE } from "./napomnyania-tekstove";

const T = (iso: string) => new Date(iso).getTime();
const nishto = { nomera: new Set<number>() };

describe("графикът на писмата (четвъртък, 03.12.2026, 19:00)", () => {
  it("№1 (потвърждението) веднага, №0 („бърз въпрос“) след 10 минути", () => {
    const zap = "2026-12-01T16:00:00+02:00";
    expect(dalzhimiImeili(zap, T("2026-12-01T16:00:30+02:00"), nishto)).toEqual([1]);
    expect(dalzhimiImeili(zap, T("2026-12-01T16:05:00+02:00"), { nomera: new Set([1]) })).toEqual([]);
    expect(dalzhimiImeili(zap, T("2026-12-01T16:11:00+02:00"), { nomera: new Set([1]) })).toEqual([0]);
  });

  it("съдържанието: 2 писма в сряда, първо №6, после №7, по едно на „час“", () => {
    const zap = "2026-12-01T16:00:00+02:00";
    const sent = new Set([0, 1]);
    // вторник вечер — нищо от съдържанието
    expect(dalzhimiImeili(zap, T("2026-12-01T19:00:00+02:00"), { nomera: sent })).toEqual([]);
    expect(dalzhimiImeili(zap, T("2026-12-02T10:05:00+02:00"), { nomera: sent })).toEqual([6]);
    // в същия час второ не тръгва
    expect(dalzhimiImeili(zap, T("2026-12-02T10:20:00+02:00"), { nomera: new Set([0, 1, 6]), poslednoSadarzhanie: T("2026-12-02T10:05:00+02:00") })).toEqual([]);
    expect(dalzhimiImeili(zap, T("2026-12-02T15:05:00+02:00"), { nomera: new Set([0, 1, 6]), poslednoSadarzhanie: T("2026-12-02T10:05:00+02:00") })).toEqual([7]);
    // след 15:00–18:00 съдържанието свършва (№2–№5 не тръгват в това издание)
    expect(dalzhimiImeili(zap, T("2026-12-02T18:05:00+02:00"), { nomera: new Set([0, 1, 6, 7]), poslednoSadarzhanie: T("2026-12-02T15:05:00+02:00") })).toEqual([]);
    expect(dalzhimiImeili(zap, T("2026-12-03T10:30:00+02:00"), { nomera: new Set([0, 1, 6, 7, 8]), poslednoSadarzhanie: T("2026-12-02T15:05:00+02:00") })).toEqual([9]);
  });

  it("пуснато по-късно: минал час не се праща, нищо не се трупа", () => {
    const zap = "2026-11-30T12:00:00+02:00"; // записан още за 06.12
    // пуснато в сряда 13:30 — първият час (10:00–13:00) е минал: само №1 и №0, ако ги няма
    expect(dalzhimiImeili(zap, T("2026-12-02T13:30:00+02:00"), { nomera: new Set([0, 1]) })).toEqual([]);
    expect(dalzhimiImeili(zap, T("2026-12-02T11:00:00+02:00"), { nomera: new Set([0, 1]) })).toEqual([6]);
    // пуснато в четвъртък 12:30 — само „днес в 19:00“
    expect(dalzhimiImeili(zap, T("2026-12-03T12:30:00+02:00"), { nomera: new Set([0, 1]) })).toEqual([9]);
  });

  it("часът трябва да е поне час след записването", () => {
    const zap = "2026-12-02T09:30:00+02:00";
    expect(dalzhimiImeili(zap, T("2026-12-02T10:05:00+02:00"), { nomera: new Set([0, 1]) })).toEqual([]);
  });

  it("напомнянията: №8/№9 само за записаните преди тях, №10/№11 за всеки", () => {
    const rano = "2026-12-01T16:00:00+02:00";
    const all = new Set([0, 1, 6, 7]);
    expect(dalzhimiImeili(rano, T("2026-12-02T19:02:00+02:00"), { nomera: all })).toEqual([8]);
    expect(dalzhimiImeili(rano, T("2026-12-03T09:01:00+02:00"), { nomera: new Set([...all, 8]) })).toEqual([9]);
    const kasno = "2026-12-03T18:30:00+02:00";
    // записан в 18:30 в четвъртък: без „бърз въпрос“ (последните 3 часа), потвърждението и №10 веднага
    expect(dalzhimiImeili(kasno, T("2026-12-03T18:31:00+02:00"), nishto)).toEqual([1, 10]);
    expect(dalzhimiImeili(kasno, T("2026-12-03T18:41:00+02:00"), { nomera: new Set([1, 10]) })).toEqual([]);
    expect(dalzhimiImeili(kasno, T("2026-12-03T19:01:00+02:00"), { nomera: new Set([1, 10]) })).toEqual([11]);
  });

  it("след началото нищо от подготовката не тръгва", () => {
    expect(dalzhimiImeili("2026-12-01T16:00:00+02:00", T("2026-12-03T20:00:00+02:00"), nishto)).toEqual([]);
  });

  it("всички часове са преди обучението и в правилния ред", () => {
    const start = T("2026-12-03T19:00:00+02:00");
    for (const s of NAPOMNYANIA.slotove) expect(T(s)).toBeLessThan(start - 7 * 3600_000);
    expect([...NAPOMNYANIA.redSadarzhanie].sort()).toEqual([2, 3, 4, 5, 6, 7]);
    for (const [, ot, doKoga] of NAPOMNYANIA.fiksirani) expect(T(ot)).toBeLessThan(T(doKoga));
  });

  it("включено след одобрението на Ивайло (25.11.2026)", () => {
    expect(NAPOMNYANIA.vklyucheni).toBe(true);
  });
});

describe("текстовете", () => {
  it("12 писма, всяко с тема, без „—“ и с въпрос накрая", () => {
    expect(IMEILI_TEKSTOVE.map((x) => x.n)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const x of IMEILI_TEKSTOVE) {
      expect(x.tema.length, `тема ${x.n}`).toBeGreaterThan(3);
      expect(x.tekst, `№${x.n}`).not.toContain("—");
      expect(x.tekst, `№${x.n}`).not.toContain("⚠️");
      expect(x.tekst.replace(/\n\nИвайло\s*$/u, "").trim().endsWith("?"), `№${x.n} свършва с въпрос`).toBe(true);
    }
  });

  it("датата е четвъртък, 3 декември — нито дума за неделя", () => {
    for (const x of IMEILI_TEKSTOVE) {
      expect(`${x.tema} ${x.tekst}`, `№${x.n}`).not.toMatch(/недел|6 декември/i);
      if (/декември/.test(x.tekst)) expect(x.tekst, `№${x.n}`).toContain("четвъртък, 3 декември");
    }
    for (const [k, v] of Object.entries(SMS_TEKSTOVE)) expect(v, k).not.toMatch(/nedel/i);
  });

  it("писмото се сглобява с името, календара и линка за отписване", () => {
    const m = sglobiImeil(1, "Мария Петрова", "https://ivailopetev.com/api/uebinar/otpisvane?k=x");
    expect(m.tekst).toContain("Здравей, Мария,");
    expect(m.tekst).not.toMatch(/\{име\}|\{календар\}/);
    expect(m.html).toContain('href="https://ivailopetev.com/viber"');
    expect(m.html).toContain("отпиши ме");
    // линковете са от домейна на подателя (Resend), без дългия линк на Google
    expect(m.html).toContain('href="https://ivailopetev.com/kalendar"');
    expect(m.html).not.toContain("calendar.google.com");
    const bez = sglobiImeil(2, null, "https://x");
    expect(bez.tekst.startsWith("Здравей,\n")).toBe(true);
  });

  it("№10 и №11 носят имейла на получателя в линка за влизане", () => {
    for (const n of [10, 11]) {
      const m = sglobiImeil(n, "Иван Иванов", "https://x", "ivan@abv.bg");
      expect(m.tekst, `№${n}`).toContain("https://ivailopetev.com/vlez?email=ivan%40abv.bg");
      expect(m.html, `№${n}`).toContain('href="https://ivailopetev.com/vlez?email=ivan%40abv.bg"');
    }
    const bez = sglobiImeil(10, "Иван Иванов", "https://x");
    expect(bez.tekst).toContain("ivailopetev.com/vlez");
    expect(bez.tekst).not.toContain("?email=");
  });

  it("SMS-ите са до 159 знака (с личния линк ~22 знака)", () => {
    for (const [k, v] of Object.entries(SMS_TEKSTOVE)) {
      expect(v.replace("[link]", "https://notf.bg/abcd12").length, k).toBeLessThanOrEqual(159);
      expect(v, k).toMatch(/^[\x20-\x7E]+$/); // само латиница — евтино и без разбити знаци
    }
  });
});
