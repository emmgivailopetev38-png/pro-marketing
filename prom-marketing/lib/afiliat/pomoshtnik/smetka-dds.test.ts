// @vitest-environment node
/* Сумата с ДДС и минимумът на сделка: точните числа, които човекът вижда. */
import { describe, expect, it } from "vitest";
import { evro } from "@/lib/site/targovci";
import { pomoshtnik as p } from "./index";
import { razberi, smetniGrupi } from "./smetni";
import { GOST, NACHALO, type Kontekst, type Rezultat } from "./tipove";

const pitai = (tekst: string): Rezultat => p.otgovori({ tekst }, NACHALO, GOST);
const redove = (r: Rezultat): string[] => r.blokove.flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "chisla" ? b.redove.map((x) => `${x.etiket}: ${x.stoinost}`) : []));

describe("сума с ДДС", () => {
  it("смята върху сумата без ДДС и го казва в първия ред", () => {
    const r = pitai("колко е комисионната от сделка за 4680 с ддс");
    expect(r.tema).toBe("smetachka");
    expect(redove(r)[0]).toBe(`${evro(4680)} с ДДС са ${evro(3900)} без ДДС, твоите 10 % са ${evro(390)}.`);
    expect(redove(r).join("\n")).toContain(evro(468)); // 12 % от 3 900
    expect(redove(r).join("\n")).not.toContain(evro(561.6));
  });
  it("3 000 € с ДДС дават 250 €", () => {
    expect(redove(pitai("колко взимам от 3000 с ДДС"))[0]).toBe(`${evro(3000)} с ДДС са ${evro(2500)} без ДДС, твоите 10 % са ${evro(250)}.`);
  });
  it.each([
    ["3 сделки по 4680 с ДДС", 1170],
    ["3 сделки за общо 14040 с ддс", 1170],
    ["4680 с включен ДДС", 390],
    ["4680 s dds", 390],
    ["3900 без ДДС", 390],
    ["маркетинг 2160 с ддс на месец", 180],
  ])("„%s“ → %i", (tekst, suma) => expect(smetniGrupi(razberi(tekst)).reduce((n, x) => n + x.komisiona, 0)).toBe(suma));
  it("„3900 без ДДС или 4680 с ДДС“: всяка сума е за себе си", () => {
    expect(smetniGrupi(razberi("3900 без ДДС или 4680 с ДДС")).map((x) => x.suma)).toEqual([3900, 3900]);
  });
  it("„4680 с ДДС и 50 на месец“: месечното остава, както е казано", () => {
    expect(razberi("4680 с ддс и 50 на месец").grupi.map((x) => x.suma)).toEqual([3900, 50]);
  });
  it("„с ДДС е 4680“", () => expect(razberi("с ддс е 4680").grupi[0].suma).toBe(3900));
  it("закръгля до цент", () => expect(razberi("5000 с ддс").grupi[0].suma).toBe(4166.67));
  it.each(["3 сделки по 4680 с ДДС", "3 сделки за общо 14040 с ддс", "колко взимам от 2160 с ддс на месец", "2000 с ддс", "колко взимам от 4680 с ддс и 50 на месец"])("„%s“: първият ред казва двете суми", (x) => {
    const r = pitai(x);
    expect(r.tema).toBe("smetachka");
    expect(redove(r)[0]).toMatch(/с ДДС са .* без ДДС/);
  });
  it("левове с ДДС: двете превръщания се виждат", () => {
    const x = redove(pitai("сделка за 10000 лв с ддс")).join("\n");
    expect(x).toContain(evro(5112.92));
    expect(x).toContain(evro(4260.77));
    expect(x).toContain(evro(426.08));
  });
});

describe("минимумът е на сделка", () => {
  it("4 сделки за общо 6 000 са под минимума", () => {
    const x = redove(pitai("4 сделки за общо 6000")).join("\n");
    expect(x).toContain(`Под ${evro(2500)} не продаваме, затова смятам от ${evro(2500)}.`);
    expect(x).toContain(`От 4 сделки комисионната е общо ${evro(1000)}.`);
    expect(x).not.toContain(evro(600));
  });
  it("4 сделки за общо 10 000 са точно на минимума", () => {
    expect(redove(pitai("4 сделки за общо 10000")).join("\n")).toContain(`твоите са ${evro(1000)}`);
  });
  it("5 сделки за общо 12 500 след 1 затворена: 3 по 10 % и 2 по 12 %", () => {
    const k: Kontekst = { ...GOST, vlyazal: true, chisla: { klienti: 4, vPregovori: 0, zatvoreni: 1, procent: 10, nachisleno: 0, izplateno: 0, zaIzplashtane: 0, posledni: [], linkove: 0, klikove: 0 } };
    const x = redove(p.otgovori({ tekst: "5 сделки за общо 12500" }, NACHALO, k));
    expect(x[0]).toBe(`От 5 сделки за общо ${evro(12500)} твоите са ${evro(1350)}.`);
    expect(x).toContain(`3 сделки по ${evro(2500)} на 10 %: ${evro(750)}`);
    expect(x).toContain(`2 сделки по ${evro(2500)} на 12 %: ${evro(600)}`);
  });
  it.each([
    ["5 сделки за общо 12500", 1, 1350],
    ["5 сделки по 2500", 1, 1350],
    ["5 сделки за общо 12500", 0, 1300],
    ["3 сделки за общо 12500", 6, 1500],
    ["3 сделки за общо 10000", 0, 1000],
    ["3 клиента за общо 5400 на месец", 0, 540],
  ])("„%s“ при %i затворени → %i", (tekst, zatvoreni, suma) => expect(smetniGrupi(razberi(tekst), zatvoreni).reduce((n, x) => n + x.komisiona, 0)).toBe(suma));
});
