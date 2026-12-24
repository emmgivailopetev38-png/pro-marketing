import { afterEach, describe, expect, it } from "vitest";
import { sledZaklyuchvaniyata, zaklyuchiSkrola } from "./zaklyuchi-skrol";

const zaklyucheno = () => document.documentElement.hasAttribute("data-pm-zaklyucheno");

afterEach(() => {
  document.body.style.overflow = "";
  document.documentElement.removeAttribute("data-pm-zaklyucheno");
});

describe("zaklyuchiSkrola", () => {
  it("слага атрибута на <html> и връща предишния overflow", () => {
    const otklyuchi = zaklyuchiSkrola();
    expect(document.body.style.overflow).toBe("hidden");
    expect(zaklyucheno()).toBe(true);
    otklyuchi();
    expect(document.body.style.overflow).toBe("");
    expect(zaklyucheno()).toBe(false);
  });

  it("при два прозореца отключва чак след последния, в какъвто и да е ред", () => {
    const parvi = zaklyuchiSkrola();
    const vtori = zaklyuchiSkrola();
    parvi();
    parvi(); // повторно извикване не брои два пъти
    expect(zaklyucheno()).toBe(true);
    vtori();
    expect(zaklyucheno()).toBe(false);
    expect(document.body.style.overflow).toBe("");
  });

  it("следи чуждо заключване направо по body (Cal.com)", async () => {
    const spri = sledZaklyuchvaniyata();
    document.body.style.overflow = "hidden";
    await Promise.resolve();
    expect(zaklyucheno()).toBe(true);
    document.body.style.overflow = "";
    await Promise.resolve();
    expect(zaklyucheno()).toBe(false);
    spri();
  });
});
