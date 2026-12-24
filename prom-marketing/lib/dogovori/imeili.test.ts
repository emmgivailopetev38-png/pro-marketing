import { expect, it } from "vitest";
import { FIRMA } from "./firma";
import { pismoKod, pismoKopie } from "./imeili";

const KOD = { nomer: "Д-1", kod: "123456", tekst_sha256: "a".repeat(64) };
const KOPIE = { nomer: "Д-1", ime: "Иван Примеров", podpisan_at: "2026-12-24T13:04:05.000Z", potrebitel: false, posledenDen: null, pdf_sha256: "b".repeat(64), adres: "https://example.test/dogovor/x" };

it("в писмата стои търговецът, а без него общият телефон", () => {
  for (const vrazka of [undefined, null]) expect(pismoKod({ ...KOD, vrazka }).text).toContain(`${FIRMA.ime}\n${FIRMA.telefon}`);
  for (const p of [pismoKod({ ...KOD, vrazka: { ime: "Петър Примеров", telefon: "0888 000 000" } }), pismoKopie({ ...KOPIE, vrazka: { ime: "Петър Примеров", telefon: "0888 000 000" } })]) {
    expect(p.text).toContain("Въпрос? Петър Примеров, 0888 000 000");
    expect(p.text).not.toContain(FIRMA.telefon);
    expect(p.html).not.toMatch(/<a |https?:/);
  }
});

it("дългият отпечатък се пренася на телефона, а листът е „в края“, не „на последната страница“", () => {
  const p = pismoKopie(KOPIE);
  expect(p.html).toContain("overflow-wrap:anywhere");
  expect(p.text).toContain("В края на файла е удостоверителният лист");
});
