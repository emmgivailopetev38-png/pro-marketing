import { describe, expect, it } from "vitest";
import {
  broiachi,
  chist,
  chistiVidea,
  denSofia,
  isEik,
  isIshod,
  isValidCode,
  isValidToken,
  newCode,
  newToken,
  podredi,
  ponedelnikSofia,
  statusSled,
  telE164,
  viberChat,
  viberForward,
  zapishiGledane,
  zaDnes,
  telZaPokaz,
} from "./rules";

describe("partnyor rules", () => {
  it("токенът е 32 hex, кодът 8 знака; генерираните минават проверката", () => {
    for (let i = 0; i < 20; i++) {
      expect(isValidToken(newToken())).toBe(true);
      expect(isValidCode(newCode())).toBe(true);
    }
    expect(isValidToken("kamelia")).toBe(false);
    expect(isValidCode("ABCDEFGH")).toBe(false);
    expect(newToken()).not.toBe(newToken());
  });

  it("изходите от обаждане местят статуса", () => {
    expect(statusSled("new", "no_answer")).toBe("called");
    expect(statusSled("interested", "no_answer")).toBe("interested");
    expect(statusSled("new", "interested")).toBe("interested");
    expect(statusSled("called", "meeting")).toBe("meeting_requested");
    expect(statusSled("interested", "no")).toBe("lost");
    expect(statusSled("interested", "not_now")).toBe("not_now");
    expect(statusSled("won", "no")).toBe("won");
    expect(isIshod("meeting")).toBe(true);
    expect(isIshod("toString")).toBe(false);
  });

  it("днес/седмица по софийско време (понеделник = начало)", () => {
    const now = new Date("2026-12-15T21:30:00Z"); // вт 23:30 в София
    expect(denSofia(now)).toBe("2026-12-15");
    expect(ponedelnikSofia(now)).toBe("2026-12-14");
    expect(denSofia("2026-12-15T22:30:00Z")).toBe("2026-12-16");
    const acts = [
      { kind: "call", outcome: "interested", created_at: "2026-12-15T08:00:00Z" },
      { kind: "no_answer", outcome: null, created_at: "2026-12-15T09:00:00Z" },
      { kind: "meeting_request", outcome: null, created_at: "2026-12-14T09:00:00Z" },
      { kind: "note", outcome: "showcase_view", created_at: "2026-12-14T10:00:00Z" },
      { kind: "call", outcome: "interested", created_at: "2026-12-13T10:00:00Z" }, // неделя, миналата седмица
    ];
    const b = broiachi(acts, now);
    expect(b.dnes).toEqual({ obazhdania: 2, interes: 1, sreshti: 0, gledania: 0 });
    expect(b.sedmica).toEqual({ obazhdania: 2, interes: 1, sreshti: 1, gledania: 1 });
  });

  it("„Днес да се чуеш с“: днешните и пропуснатите, без затворените", () => {
    const now = new Date("2026-12-15T10:00:00Z");
    const leads = [
      { id: "a", status: "interested", next_step_at: "2026-12-15T15:00:00Z" },
      { id: "b", status: "called", next_step_at: "2026-12-10T08:00:00Z" },
      { id: "c", status: "lost", next_step_at: "2026-12-10T08:00:00Z" },
      { id: "d", status: "new", next_step_at: "2026-12-16T08:00:00Z" },
      { id: "e", status: "new", next_step_at: null },
    ];
    expect(zaDnes(leads, now).map((l) => l.id)).toEqual(["b", "a"]);
  });

  it("подреждане: първо поисканите срещи, накрая затворените", () => {
    const l = [
      { id: "1", status: "lost", updated_at: "2026-12-15" },
      { id: "2", status: "new", updated_at: "2026-12-14" },
      { id: "3", status: "meeting_requested", updated_at: "2026-12-01" },
      { id: "4", status: "new", updated_at: "2026-12-15" },
    ];
    expect(podredi(l).map((x) => x.id)).toEqual(["3", "4", "2", "1"]);
  });

  it("гледането се записва най-много веднъж на час", () => {
    const now = new Date("2026-12-15T10:00:00Z");
    expect(zapishiGledane(null, now)).toBe(true);
    expect(zapishiGledane("2026-12-15T09:30:00Z", now)).toBe(false);
    expect(zapishiGledane("2026-12-15T08:59:00Z", now)).toBe(true);
  });

  it("телефони и Viber линкове", () => {
    expect(telE164("0896 977 703")).toBe("+359896977703");
    expect(telE164("+359 896 977 703")).toBe("+359896977703");
    expect(telE164("00359896977703")).toBe("+359896977703");
    expect(telE164("12")).toBeNull();
    expect(viberChat("0896977703")).toBe("viber://chat?number=%2B359896977703");
    expect(viberForward("Здравей & линк")).toBe("viber://forward?text=" + encodeURIComponent("Здравей & линк"));
  });

  it("текстът се чисти и реже; видеата само познатите", () => {
    expect(chist("  здравей\u0007 \r\n ")).toBe("здравей");
    expect(chist("x".repeat(500), 10)).toHaveLength(10);
    expect(chist(42)).toBe("");
    expect(chistiVidea(["ivo", "zzz", "ivo", 3, "stroitel"])).toEqual(["ivo", "stroitel"]);
    expect(chistiVidea("ivo")).toEqual([]);
  });

  it("ЕИК е 9 или 13 цифри", () => {
    expect(isEik("207223552")).toBe(true);
    expect(isEik("2072235521234")).toBe(true);
    expect(isEik("12345")).toBe(false);
  });
});

describe("telZaPokaz", () => {
  it("българският мобилен се показва с 0 и на групи", () => {
    expect(telZaPokaz("+359896977703")).toBe("0896 977 703");
    expect(telZaPokaz("0896977703")).toBe("0896 977 703");
    expect(telZaPokaz("+44 20 7946 0000")).toBe("+442079460000");
    expect(telZaPokaz(null)).toBe("");
  });
});
