import { describe, expect, it } from "vitest";
import { canMarkOutcome, salesNaDrugKarton, hangingForPerson, hangingScope, hangingWarning, isHanging, visibleHanging, type HangingBooking } from "./visyashti-rules";
import { isMovable } from "./kalendar-rules";

const NOW = new Date("2026-11-30T16:00:00Z");
const b = (id: string, at: string, status = "accepted", phone: string | null = "+359888123456", email: string | null = null): HangingBooking => ({
  id,
  scheduled_at: at,
  status,
  attendee_phone: phone,
  attendee_email: email,
});

describe("висяща среща = минала, без изход", () => {
  it("минала accepted/pending → висяща", () => {
    expect(isHanging("accepted", "2026-11-30T15:00:00Z", NOW)).toBe(true);
    expect(isHanging("pending", "2026-11-13T12:00:00Z", NOW)).toBe(true);
  });
  it("с изход или отменена → не", () => {
    for (const s of ["completed", "no_show", "cancelled", "rejected"]) expect(isHanging(s, "2026-11-13T12:00:00Z", NOW)).toBe(false);
  });
  it("предстояща или току-що започнала (< 15 мин) → не", () => {
    expect(isHanging("accepted", "2026-12-01T10:00:00Z", NOW)).toBe(false);
    expect(isHanging("accepted", "2026-11-30T15:50:00Z", NOW)).toBe(false);
  });
  it("без таван назад: и срещата от 13.11 се вижда", () => {
    expect(isHanging("accepted", "2026-11-13T12:00:00Z", NOW)).toBe(true);
  });
});

describe("питане при нова среща: висящите на същия човек", () => {
  const rows = [
    b("old", "2026-11-30T15:00:00Z"),
    b("older", "2026-11-23T12:00:00Z", "pending", "0888 123 456"),
    b("done", "2026-11-20T12:00:00Z", "completed"),
    b("other", "2026-11-29T12:00:00Z", "accepted", "+359877000000"),
    b("new", "2026-12-02T12:00:00Z"),
    b("mail", "2026-11-28T12:00:00Z", "accepted", null, "Ivan@Firma.bg"),
  ];
  it("същият телефон (всеки формат), най-старата първа, без новата и без приключените", () => {
    const r = hangingForPerson(rows, { email: null, phone: "0888123456" }, NOW, "new");
    expect(r.map((x) => x.id)).toEqual(["older", "old"]);
  });
  it("по истински имейл", () => {
    expect(hangingForPerson(rows, { email: "ivan@firma.bg", phone: null }, NOW).map((x) => x.id)).toEqual(["mail"]);
  });
  it("плейсхолдър имейлът не е съвпадение", () => {
    const ph = [b("p", "2026-11-28T12:00:00Z", "accepted", null, "bez-imeil@promarketing.pw")];
    expect(hangingForPerson(ph, { email: "bez-imeil@promarketing.pw", phone: null }, NOW)).toEqual([]);
  });
  it("текстът казва датата и трите изхода", () => {
    expect(hangingWarning("30.11 17:00")).toBe("⚠️ Срещата от 30.11 17:00 стои без изход — отбележи я: Затворена / Оферта / DQ / Не се яви / Отменена");
  });
});

describe("кой вижда и кой отбелязва", () => {
  it("Ивайло и мениджърът — всички; клоузърът — своите; сетърът — нищо", () => {
    expect(hangingScope({ kind: "owner" })).toBe("all");
    expect(hangingScope({ kind: "member", role: "manager" })).toBe("all");
    expect(hangingScope({ kind: "member", role: "sales" })).toBe("own");
    expect(hangingScope({ kind: "member", role: "setter" })).toBe("none");
  });
  it("изход: клоузърът само на свой картон, мениджърът — само на срещите на екипа", () => {
    const closers = new Set(["t", "g"]);
    expect(canMarkOutcome({ kind: "member", role: "sales", id: "t" }, "t", closers)).toBe(true);
    expect(canMarkOutcome({ kind: "member", role: "sales", id: "t" }, "g", closers)).toBe(false);
    expect(canMarkOutcome({ kind: "member", role: "sales", id: "t" }, null, closers)).toBe(false);
    expect(canMarkOutcome({ kind: "member", role: "manager", id: "r" }, "g", closers)).toBe(true);
    // личните срещи на Ивайло (без клоузър от екипа) — не
    expect(canMarkOutcome({ kind: "member", role: "manager", id: "r" }, null, closers)).toBe(false);
    expect(canMarkOutcome({ kind: "member", role: "manager", id: "r" }, "setter-x", closers)).toBe(false);
    expect(canMarkOutcome({ kind: "owner" }, null)).toBe(true);
  });
  it("изход: водещият срещата (замразен в нея) я отбелязва и когато картонът е при друг (15.12.2026)", () => {
    const closers = new Set(["t", "g"]);
    // Картонът е при сетъра, срещата я води Теодор → Теодор може, Джордж не.
    expect(canMarkOutcome({ kind: "member", role: "sales", id: "t" }, "setter-x", closers, "t")).toBe(true);
    expect(canMarkOutcome({ kind: "member", role: "sales", id: "g" }, "setter-x", closers, "t")).toBe(false);
    expect(canMarkOutcome({ kind: "member", role: "manager", id: "r" }, "setter-x", closers, "t")).toBe(true);
    // Без замразен клоузър — както досега, по картона.
    expect(canMarkOutcome({ kind: "member", role: "sales", id: "t" }, "setter-x", closers, null)).toBe(false);
  });
  it("висящите: личните на Ивайло вижда само той", () => {
    const closers = new Set(["t", "g"]);
    const rows = [{ id: "1", closerId: "t" }, { id: "2", closerId: null }, { id: "3", closerId: "g" }];
    expect(visibleHanging(rows, { kind: "owner" }, closers).map((r) => r.id)).toEqual(["1", "2", "3"]);
    expect(visibleHanging(rows, { kind: "member", role: "manager", id: "r" }, closers).map((r) => r.id)).toEqual(["1", "3"]);
    expect(visibleHanging(rows, { kind: "member", role: "sales", id: "t" }, closers).map((r) => r.id)).toEqual(["1"]);
    expect(visibleHanging(rows, { kind: "member", role: "setter", id: "s" }, closers)).toEqual([]);
  });
  it("🕐 Премести: всяка висяща, без таван от 48 ч", () => {
    expect(isMovable("accepted")).toBe(true);
    expect(isMovable("completed")).toBe(false);
  });
});

describe("💰/📄 от водещия срещата, картонът е при друг", () => {
  it("казва на кого да се обади (собственика на картона), без Ивайло по подразбиране, ако има име", () => {
    const m = salesNaDrugKarton("Георги Мандаджиев");
    expect(m).toContain("Картонът е при Георги Мандаджиев");
    expect(m).toContain("Обади се на Георги Мандаджиев");
    expect(m).toContain("Пропусната от нас");
    expect(salesNaDrugKarton(null)).toContain("Картонът е при Ивайло");
  });
});
