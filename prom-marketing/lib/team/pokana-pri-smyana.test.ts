import { describe, expect, it } from "vitest";
import { pokanaPriSmyana } from "./closer-calendar-rules";

/** Смяна на водещия на бъдеща среща (15.12.2026): поканата в календара следва новия клоузър. */
describe("поканата при смяна на водещия", () => {
  const raw = (to: string, cancelled_at: string | null = null) => ({
    closer_invite: { uid: "u1", seq: 0, to, start: "2026-12-18T10:00:00.000Z", sent_at: "2026-12-15T08:00:00Z", cancelled_at, why: null },
  });

  it("жива покана у стария → маха се от него, новият я получава", () => {
    expect(pokanaPriSmyana(raw("dzhordzh@example.com"), "teo@example.com")).toEqual({ cancelOld: true, sendNew: true });
  });
  it("вече е у новия → нищо", () => {
    expect(pokanaPriSmyana(raw("Teo@Example.com"), "teo@example.com")).toEqual({ cancelOld: false, sendNew: false });
  });
  it("няма покана (или е отменена) → само новата", () => {
    expect(pokanaPriSmyana({}, "teo@example.com")).toEqual({ cancelOld: false, sendNew: true });
    expect(pokanaPriSmyana(raw("dzhordzh@example.com", "2026-12-14T00:00:00Z"), "teo@example.com")).toEqual({ cancelOld: false, sendNew: true });
  });
  it("върната при Ивайло (без клоузър) → маха се от стария", () => {
    expect(pokanaPriSmyana(raw("dzhordzh@example.com"), null)).toEqual({ cancelOld: true, sendNew: false });
  });
});
