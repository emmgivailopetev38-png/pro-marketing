import { describe, expect, it } from "vitest";
import { dogovorNomer, efektivenStatus, mozheDa, mozheOtkazPotrebitel, posledenDenZaOtkaz } from "./status-rules";
import { denSofia } from "./dati-rules";
import { DOGOVOR_STATUSI } from "./tipove";

it("изтича в полунощ по София и само ако не е подписан", () => {
  const posleden = denSofia("2026-12-24T21:59:00Z"); // 23:59 в София
  const sled = denSofia("2026-12-24T22:01:00Z");
  expect(efektivenStatus("izpraten", "2026-12-24", posleden)).toBe("izpraten");
  expect(efektivenStatus("otvoren", "2026-12-24", sled)).toBe("iztekal");
  for (const s of DOGOVOR_STATUSI.filter((x) => x !== "izpraten" && x !== "otvoren")) expect(efektivenStatus(s, "2020-01-01", sled)).toBe(s);
});

it("подписаният не се пипа, изтеклият не се подписва", () => {
  for (const d of ["redaktirai", "izprati", "podpishi", "otkazhi", "anulirai", "udalzhi", "harti"] as const) expect(mozheDa("podpisan", d)).toBe(false);
  expect(mozheDa("iztekal", "podpishi")).toBe(false);
  expect(mozheDa("iztekal", "udalzhi")).toBe(true);
  expect(mozheDa("chernova", "harti")).toBe(false);
  for (const s of ["otkazan", "otkaz_potrebitel", "anuliran"] as const) expect(mozheDa(s, "podpishi")).toBe(false);
});

describe("отказ на потребителя", () => {
  const d = { obrazec_vid: "akademia_fl", status: "podpisan", podpisan_at: "2027-01-12T10:00:00Z" } as const;
  it("14 дни, включително целия последен ден", () => {
    expect(posledenDenZaOtkaz(d.podpisan_at)).toBe("2027-01-26");
    expect(mozheOtkazPotrebitel(d, new Date("2027-01-26T21:59:00Z"))).toBe(true);
    expect(mozheOtkazPotrebitel(d, new Date("2027-01-26T22:01:00Z"))).toBe(false);
  });
  it("почивен последен ден се мести напред", () => {
    expect(posledenDenZaOtkaz("2027-01-09")).toBe("2027-01-25"); // 23.01 е събота
    expect(posledenDenZaOtkaz("2026-12-10")).toBe("2026-12-29"); // Коледа + прехвърлените
  });
  it("само за Академията и само подписан", () => {
    const sega = new Date("2027-01-13T10:00:00Z");
    expect(mozheOtkazPotrebitel({ ...d, obrazec_vid: "sistema" }, sega)).toBe(false);
    expect(mozheOtkazPotrebitel({ ...d, status: "otkaz_potrebitel" }, sega)).toBe(false);
    expect(mozheOtkazPotrebitel({ ...d, status: "podpisan_harti" }, sega)).toBe(true);
  });
});

it("номерът е по годината в София", () => {
  expect(dogovorNomer(17, "2026-12-24T10:00:00Z")).toBe("Д-2026-017");
  expect(dogovorNomer(1234, "2026-12-31T22:30:00Z")).toBe("Д-2027-1234");
});
