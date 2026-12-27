import { describe, expect, it } from "vitest";
import { umen } from "@/lib/chatbot/gotovi/umen";
import { imeNaKluch, kandOt, kandSDumi, patOt } from "./chat-dumi";

describe("имената на ключовете", () => {
  it.each([
    ["nerazbran", "Не разбра"],
    ["glasov-agent:cena", "Гласов AI агент: цена"],
    ["bolka:salon:glasov-agent", "Салон: Гласов AI агент"],
    ["vodach:salon:telefon:malko", "Водачът: Салон, Пропускам обаждания, Няколко на седмица"],
    ["neshto-novo", "neshto-novo"],
    ["constructor", "constructor"],
  ])("%s → %s", (kluch, ime) => expect(imeNaKluch(kluch)).toBe(ime));

  it("два въпроса: двете имена", () => {
    expect(imeNaKluch("ceni+srok")).toBe(`${imeNaKluch("ceni")} + ${imeNaKluch("srok")}`);
  });

  it("всеки ключ на чата има име", () => {
    expect(umen.kluchove.filter((k) => imeNaKluch(k) === k)).toEqual([]);
  });
});

describe("полетата от дневника", () => {
  it("непознат или липсващ път е null", () => {
    expect([undefined, null, 5, "neshto", "toString", "blizki"].map(patOt)).toEqual([null, null, null, null, null, "blizki"]);
  });

  it("чете и „ключ:точки“, и обекти, а счупеното отпада", () => {
    expect(kandOt(["ceni:2.5", "glasov-agent:cena:1", "ceni", "ceni:", ":3", 7, null, { kluch: "srok", tochki: 1 }, { kluch: "srok" }])).toEqual([
      { kluch: "ceni", tochki: 2.5 },
      { kluch: "glasov-agent:cena", tochki: 1 },
      { kluch: "srok", tochki: 1 },
    ]);
    expect(kandOt("ceni:2")).toEqual([]);
    expect(kandSDumi(undefined)).toBe("");
    expect(kandSDumi(["ceni:2.5"])).toBe(`${imeNaKluch("ceni")} 2,5`);
  });
});
