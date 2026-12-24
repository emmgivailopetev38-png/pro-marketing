import { describe, expect, it } from "vitest";
import { proveriPodpisvasht, sashtotoIme } from "./kachestvo-rules";

describe("същото име", () => {
  const D = "Иван Петров Примеров";
  it("първата дума е личното, последната е фамилията", () => {
    for (const x of ["Иван Петров Примеров", "иван примеров", "Иван П. Примеров", "инж. Иван Примеров"]) expect(sashtotoIme(x, D), x).toBe(true);
    for (const x of ["Примеров Иван", "Петров Примеров", "Иван Петров", "Иван", "Иван Иван", "Петър Примеров"]) expect(sashtotoIme(x, D), x).toBe(false);
  });
  it("ЕТ: името на човека е вътре в името на фирмата", () => {
    for (const f of ["ЕТ „Пример – Иван Примеров“", "ЕТ „Пример – Иван Петров Примеров“", "ЕТ Иван Петров Примеров", "ЕТ „Иван Примеров – Пример“"]) expect(sashtotoIme("Иван Примеров", f, "et"), f).toBe(true);
    expect(sashtotoIme("Пример Примеров", "ЕТ „Пример – Иван Примеров“", "et")).toBe(false);
    expect(sashtotoIme("Примеров Иван", "ЕТ „Пример – Иван Примеров“", "et")).toBe(false);
  });
});

it("бъдещата дата на пълномощното има свой текст", () => {
  const d = { klient_vid: "targovec", klient_ime: "„Х“ ООД", predstavlyavasht: "Иван Петров Примеров", dnes: "2026-12-24" } as const;
  const v = (data?: string) => proveriPodpisvasht(d, { ime: "Петър Другов", dlazhnost: "адвокат", kachestvo: { vid: "palnomoshtnik", data } });
  expect(v("2026-12-25")).toMatchObject({ ok: false, poleta: { kachestvo: "Датата на пълномощното не може да е след днес" } });
  expect(v()).toMatchObject({ ok: false, poleta: { kachestvo: "Впишете датата на пълномощното" } });
  expect(v("2026-12-24")).toMatchObject({ ok: true });
});
