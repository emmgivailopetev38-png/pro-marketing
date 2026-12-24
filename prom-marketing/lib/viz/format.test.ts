import { describe, expect, it } from "vitest";

import {
  broi, chasSofia, chislo, dataKratka, denNomer, denOtNomer, denSofia, dni, dyal, evro, formatirai, formatOs, kratko, mesec, MINUS, NBSP, preDni, procent, DELITEL,
} from "./format";

describe("числа", () => {
  it("хилядите са с неразделяща шпация, единицата с неразделяща", () => {
    expect(evro(44_700)).toBe(`44${DELITEL}700${NBSP}€`);
    expect(chislo(1_234_567)).toBe(`1${DELITEL}234${DELITEL}567`);
  });
  it("дребната сума е със стотинки, голямата закръглена", () => {
    expect(evro(4.34)).toBe(`4,34${NBSP}€`);
    expect(evro(4.5)).toBe(`4,50${NBSP}€`);
    expect(evro(5)).toBe(`5${NBSP}€`);
    expect(evro(412.4)).toBe(`412${NBSP}€`);
    expect(evro(412.4, 2)).toBe(`412,40${NBSP}€`);
  });
  it("нула, минус и липса", () => {
    expect(evro(0)).toBe(`0${NBSP}€`);
    expect(chislo(-0.2)).toBe("0");
    expect(chislo(-1500)).toBe(`${MINUS}1${DELITEL}500`);
    expect(evro(null)).toBe("няма");
    expect(evro(NaN)).toBe("няма");
  });
  it("проценти и дялове", () => {
    expect(procent(4.3)).toBe(`4,3${NBSP}%`);
    expect(procent(47)).toBe(`47${NBSP}%`);
    expect(dyal(1, 4)).toBe(25);
    expect(dyal(3, 0)).toBe(0);
  });
  it("късият вид за оси", () => {
    expect(kratko(8700)).toBe(`8,7${NBSP}хил.`);
    expect(kratko(15_000)).toBe(`15${NBSP}хил.`);
    expect(kratko(1_200_000)).toBe(`1,2${NBSP}млн.`);
    expect(kratko(-15_000)).toBe(`${MINUS}15${NBSP}хил.`);
    expect(kratko(0)).toBe("0");
    expect(formatOs("evro", 5000)).toBe(`5${DELITEL}000`);
    expect(formatOs("evro", 150_000)).toBe(`150${NBSP}хил.`);
  });
  it("готовите видове и своя функция", () => {
    expect(formatirai("dni", 1)).toBe(`1${NBSP}ден`);
    expect(formatirai("evro2", 4)).toBe(`4,00${NBSP}€`);
    expect(formatirai(undefined, 7.26)).toBe("7,3");
    expect(formatirai((n) => `${n} ч`, 3)).toBe("3 ч");
    expect(formatirai("evro", null)).toBe("няма");
  });
});

describe("дни и думи", () => {
  it("единствено и множествено число", () => {
    expect(dni(1)).toBe(`1${NBSP}ден`);
    expect(dni(12)).toBe(`12${NBSP}дни`);
    expect(dni(0)).toBe(`0${NBSP}дни`);
    expect(broi(1, "лийд", "лийда")).toBe(`1${NBSP}лийд`);
  });
  it("кога беше", () => {
    expect([0, 1, -1].map(preDni)).toEqual(["днес", "вчера", "утре"]);
    expect(preDni(9)).toBe(`преди 9${NBSP}дни`);
    expect(preDni(-4)).toBe(`след 4${NBSP}дни`);
  });
});

describe("дати в София", () => {
  it("късно вечер в UTC вече е следващият ден в София", () => {
    expect(denSofia("2026-12-23T22:30:00Z")).toBe("2026-12-24");
    expect(chasSofia("2026-12-24T11:20:00Z")).toBe("13:20");
    expect(chasSofia("2026-07-01T11:20:00Z")).toBe("14:20");
    expect(chasSofia("боза")).toBe("");
  });
  it("номерът на деня се връща обратно", () => {
    expect(denOtNomer(denNomer("2026-12-24") ?? 0)).toBe("2026-12-24");
    expect((denNomer("2027-01-01") ?? 0) - (denNomer("2026-12-24") ?? 0)).toBe(8);
    expect(denNomer(null)).toBeNull();
    expect(denNomer("не е дата")).toBeNull();
  });
  it("кратка дата и месец", () => {
    expect(dataKratka("2026-12-24")).toBe(`24${NBSP}дек`);
    expect(dataKratka("2027-01-05", true)).toBe(`5${NBSP}яну${NBSP}2027`);
    expect(dataKratka(null)).toBe("няма");
    expect(mesec("2026-12")).toBe("дек");
    expect(mesec("2026-03-05", true)).toBe("март");
  });
});
