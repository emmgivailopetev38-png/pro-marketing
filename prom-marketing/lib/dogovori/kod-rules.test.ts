// @vitest-environment node
import { expect, it } from "vitest";
import { chistKod, heshNaKod, klyuchZaKod, novKod, skritImeil } from "./kod-rules";
import { eDogovorToken, novDogovorToken } from "./token";

it("кодът е винаги 6 цифри", () => {
  for (let i = 0; i < 2000; i++) expect(novKod()).toMatch(/^\d{6}$/);
  expect(chistKod(" 012 345 ")).toBe("012345");
  expect(chistKod("012-345")).toBe("012345");
  for (const x of ["12345", "1234567", "12345a", "", null, 123456]) expect(chistKod(x)).toBeNull();
});
it("друг договор, текст, код или ключ → друг хеш", () => {
  const a = { klyuch: "k".repeat(32), dogovorId: "1", tekstSha256: "a", kod: "012345" };
  const h = heshNaKod(a);
  expect(h).toMatch(/^[0-9a-f]{64}$/);
  expect(heshNaKod({ ...a })).toBe(h);
  for (const x of [{ dogovorId: "2" }, { tekstSha256: "b" }, { kod: "012346" }, { klyuch: "z".repeat(32) }]) expect(heshNaKod({ ...a, ...x })).not.toBe(h);
});
it("без достатъчно дълъг ключ код няма", () => {
  expect(klyuchZaKod({})).toBeNull();
  expect(klyuchZaKod({ DOGOVOR_KOD_SECRET: "kas" })).toBeNull();
  expect(klyuchZaKod({ DOGOVOR_KOD_SECRET: "kas", ADMIN_SESSION_SECRET: "a".repeat(32) })).toBe("a".repeat(32));
});
it("имейлът се крие", () => {
  expect(skritImeil("ivan@firma.bg")).toBe("i***@firma.bg");
  expect(skritImeil("счупен")).toBe("***");
});
it("токенът", () => {
  const t = novDogovorToken();
  expect(t).toHaveLength(28);
  expect(eDogovorToken(t)).toBe(true);
  for (const x of ["abc", "A".repeat(28), `${"a".repeat(27)}/`, null]) expect(eDogovorToken(x)).toBe(false);
});
