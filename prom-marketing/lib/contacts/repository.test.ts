import { describe, it, expect } from "vitest";
import { phoneVariants } from "./repository";

describe("phoneVariants", () => {
  it("свързва националния и международния запис на един и същ номер", () => {
    // Точният случай от 24.08.2026: Юри Александров влезе през Meta и през
    // попъпа на сайта в рамките на 9 секунди и си направи два картона.
    const otMeta = phoneVariants("+359888000008");
    const otPopup = phoneVariants("0888000008");

    expect(otMeta).toContain("0888000008");
    expect(otPopup).toContain("+359888000008");
    expect(otMeta.some((v) => otPopup.includes(v))).toBe(true);
  });

  it("не се влияе от интервали и тирета", () => {
    expect(phoneVariants("+359 888 000 008")).toContain("+359888000008");
    expect(phoneVariants("088-800-0008")).toContain("+359888000008");
  });

  it("винаги връща и суровия запис, за да съвпадне с вече записаното", () => {
    expect(phoneVariants("0888000008")).toContain("0888000008");
    expect(phoneVariants("+359888000008")).toContain("+359888000008");
  });

  it("не слепва два различни номера", () => {
    const a = phoneVariants("+359888000008");
    const b = phoneVariants("+359888000009");
    expect(a.some((v) => b.includes(v))).toBe(false);
  });

  it("оставя чуждите номера на мира", () => {
    // Елизабета е с британски номер — да не се превърне в български.
    const uk = phoneVariants("+447700900123");
    expect(uk).toContain("+447700900123");
    expect(uk.some((v) => v === "+359447700900123")).toBe(false);
  });

  it("издържа на празен и безсмислен вход", () => {
    expect(phoneVariants("")).toEqual([""]);
    expect(phoneVariants("не знам")).toEqual(["не знам"]);
  });
});
