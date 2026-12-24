import { describe, expect, it } from "vitest";

import { chatPoChasove, chatPotok, sSreshta, type Razgovor, type Sreshta } from "./chatbots";

const r = (p: Partial<Razgovor>): Razgovor => ({ status: "open", started_at: "2026-12-20T10:00:00Z", contact_id: null, visitor_email: null, visitor_phone: null, ...p });
const s = (p: Partial<Sreshta>): Sreshta => ({ attendee_email: null, attendee_phone: null, created_at: "2026-12-20T11:00:00Z", status: "confirmed", ...p });
const bezNBSP = (v: string) => v.replace(/\u00a0/g, " ");

describe("sSreshta", () => {
  it("разпознава по имейл или телефон и иска срещата да е след разговора", () => {
    const razgovori = [r({ visitor_email: "A@primer.bg " }), r({ visitor_phone: "0888 000 000" }), r({ visitor_email: "star@primer.bg" }), r({ visitor_email: "x@primer.bg" }), r({})];
    const sreshti = [
      s({ attendee_email: "a@primer.bg" }),
      s({ attendee_phone: "+359888000000" }),
      s({ attendee_email: "star@primer.bg", created_at: "2026-11-01T00:00:00Z" }),
      s({ attendee_email: "x@primer.bg", status: "cancelled" }),
    ];
    expect(sSreshta(razgovori, sreshti)).toBe(2);
  });
});

describe("chatPotok", () => {
  it("всяка стъпка е част от предишната", () => {
    const p = chatPotok([r({ visitor_email: "a@primer.bg" }), r({ contact_id: "1", status: "converted" }), r({}), r({})], [s({ attendee_email: "a@primer.bg" })]);
    expect(p.etapi.map((e) => e.broi)).toEqual([4, 2, 1]);
    expect(bezNBSP(p.zaglavie)).toBe("2 от 4 разговора оставиха контакт, след 1 от тях има записана среща");
    expect(bezNBSP(p.pod)).toContain("в CRM са 1, клиенти 1");
  });

  it("празно, без срещи и непрочетени срещи", () => {
    expect(chatPotok([], []).prazno).toBeTruthy();
    expect(chatPotok([r({})], []).zaglavie).toContain("Никой");
    const bez = chatPotok([r({ contact_id: "1" })], null);
    expect(bez.etapi.map((e) => e.kluch)).toEqual(["razgovori", "kontakt"]);
    expect(bez.pod).toContain("не можаха");
  });
});

describe("chatPoChasove", () => {
  it("брои по ден и двучасие в София", () => {
    /* 22:30 UTC в неделя = понеделник 00:30 в София (зимно време) */
    const c = chatPoChasove([r({ started_at: "2026-12-20T22:30:00Z" })]);
    expect(c.stoinosti[0][0]).toBe(1);
    expect(c.zaglavie).toContain("рано е");
    expect(c.tablica).toEqual([["0–2 ч", 1, 0, 0, 0, 0, 0, 0]]);
  });

  it("казва най-натоварения час и не брои разговори без начало", () => {
    const c = chatPoChasove([...Array.from({ length: 6 }, () => r({ started_at: "2026-12-23T18:10:00Z" })), r({ started_at: null })]);
    expect(bezNBSP(c.zaglavie)).toBe("Най-много разговори започват между 20 и 22 ч: 6 от 6");
    expect(c.pod).toContain("сряда");
    expect(chatPoChasove([]).prazno).toBeTruthy();
  });
});
