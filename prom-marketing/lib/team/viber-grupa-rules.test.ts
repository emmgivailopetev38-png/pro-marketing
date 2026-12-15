import { describe, expect, it } from "vitest";
import { denDataChas, parvoIme, viberGrupaTekst } from "./viber-grupa-rules";

describe("„📋 Текст за Viber група“", () => {
  it("денят, датата и часът са по софийско време", () => {
    // 16.12.2026 12:00 UTC = 14:00 в София (зима, UTC+2), сряда
    expect(denDataChas("2026-12-16T12:00:00Z")).toEqual({ den: "сряда", data: "16.12", chas: "14:00" });
  });

  it("пълният текст с клоузъра и линка", () => {
    expect(
      viberGrupaTekst({ name: "Мария Иванова", whenIso: "2026-12-16T12:00:00Z", closer: "Георги Мандаджиев", meetingUrl: "https://meet.google.com/abc-defg-hij" })
    ).toBe(
      "Здравейте, Мария! Това е групата за срещата ни на сряда, 16.12 в 14:00 ч. с Георги Мандаджиев от ProMarketing. Линкът за срещата е на долния ред, а в деня ще Ви напомним тук.\nhttps://meet.google.com/abc-defg-hij\n🌐 promarketing.pw"
    );
  });

  it("без линк и без клоузър → с Ивайло, без реда с линка", () => {
    const t = viberGrupaTekst({ name: "  Петър ", whenIso: "2026-12-17T08:30:00Z", closer: null, meetingUrl: null });
    expect(t).toBe(
      "Здравейте, Петър! Това е групата за срещата ни на четвъртък, 17.12 в 10:30 ч. с Ивайло от ProMarketing. Тук ще Ви пратим линка и напомняне в деня.\n🌐 promarketing.pw"
    );
    expect(t).not.toContain("—");
  });

  it("без име → само „Здравейте!“; странен линк не влиза", () => {
    const t = viberGrupaTekst({ name: "", whenIso: "2026-12-16T12:00:00Z", closer: "Рей", meetingUrl: "javascript:x" });
    expect(t.startsWith("Здравейте! Това е групата")).toBe(true);
    expect(t).not.toContain("javascript");
    expect(parvoIme(null)).toBe("");
  });
});
