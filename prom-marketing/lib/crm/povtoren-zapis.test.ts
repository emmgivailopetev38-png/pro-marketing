import { describe, expect, it } from "vitest";
import { ePovtorenZapis } from "./booking-status";

describe("ePovtorenZapis · кога записът върху съществуващ ред НЕ е нова среща", () => {
  it("същият жив час за същия човек (0888… = +359888…) → повторен", () => {
    expect(ePovtorenZapis({ status: "accepted", attendee_phone: "0888 123 456" }, "+359888123456")).toBe(true);
  });
  it("друг човек без имейл в същия час (общ ключ, друг телефон) → нова, търговецът научава", () => {
    expect(ePovtorenZapis({ status: "accepted", attendee_phone: "0888123456" }, "0899111222")).toBe(false);
  });
  it("отменена среща, върната на същия час → нова, търговецът научава", () => {
    expect(ePovtorenZapis({ status: "cancelled", attendee_phone: "0888123456" }, "0888123456")).toBe(false);
  });
  it("без телефон не може да се каже, че е същият човек → нова", () => {
    expect(ePovtorenZapis({ status: "accepted", attendee_phone: null }, null)).toBe(false);
  });
});
