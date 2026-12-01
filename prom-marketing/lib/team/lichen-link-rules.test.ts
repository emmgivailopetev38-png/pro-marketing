import { describe, expect, it } from "vitest";
import {
  hashLoginToken,
  isLoginTokenShape,
  loginTokenExpiry,
  mozheLichenLink,
  newLoginToken,
  placeholderEmail,
  reshenieZaLink,
} from "./lichen-link-rules";

const NOW = new Date("2026-12-01T12:00:00Z");
const utre = "2026-12-02T12:00:00Z";
const vchera = "2026-11-30T12:00:00Z";

describe("личен линк: токенът", () => {
  it("32 случайни байта → 43 знака base64url, всеки път различен", () => {
    const a = newLoginToken();
    const b = newLoginToken();
    expect(isLoginTokenShape(a)).toBe(true);
    expect(a).not.toBe(b);
  });
  it("хешът е sha256 hex и не съдържа токена", () => {
    const t = newLoginToken();
    const h = hashLoginToken(t);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain(t);
    expect(hashLoginToken(t)).toBe(h);
  });
  it("грешна форма не се търси", () => {
    for (const bad of ["", "abc", "x".repeat(44), "a/b".padEnd(43, "a"), null, 42]) expect(isLoginTokenShape(bad)).toBe(false);
  });
  it("срокът е 21 дни", () => {
    expect(loginTokenExpiry(NOW)).toBe("2026-12-22T12:00:00.000Z");
  });
});

describe("личен линк: кой влиза", () => {
  const ros = { id: "m1", role: "napomnyane" as const, active: true, login_token_expires_at: utre };
  it("верен линк на активна „napomnyane“ → влиза", () => {
    expect(reshenieZaLink(ros, NOW)).toEqual({ ok: true, memberId: "m1" });
  });
  it("грешен токен (няма човек) → отказ", () => {
    expect(reshenieZaLink(null, NOW)).toEqual({ ok: false, prichina: "nyama" });
  });
  it("изтекъл или без срок → отказ", () => {
    expect(reshenieZaLink({ ...ros, login_token_expires_at: vchera }, NOW).ok).toBe(false);
    expect(reshenieZaLink({ ...ros, login_token_expires_at: null }, NOW).ok).toBe(false);
  });
  it("спрян човек → отказ", () => {
    expect(reshenieZaLink({ ...ros, active: false }, NOW)).toEqual({ ok: false, prichina: "sprian" });
  });
  it("друга роля → отказ дори с верен, неизтекъл токен", () => {
    for (const role of ["setter", "sales", "manager", "owner", "delivery", "marketing"] as const) {
      expect(reshenieZaLink({ ...ros, role }, NOW)).toEqual({ ok: false, prichina: "rolya" });
      expect(mozheLichenLink({ role })).toBe(false);
    }
    expect(mozheLichenLink({ role: "napomnyane" })).toBe(true);
  });
  it("служебният имейл е в запазения домейн .invalid", () => {
    expect(placeholderEmail("rosenka-simeonova")).toBe("rosenka-simeonova@napomnyane.invalid");
  });
});
