import { describe, expect, it } from "vitest";
import { TEMA_PO_PODRAZBIRANE, drugataTema, temaOt } from "./tema";

describe("tema: изгледът на /ekip", () => {
  it("бисквитката решава, когато е една от двете познати стойности", () => {
    expect(temaOt("svetla")).toBe("svetla");
    expect(temaOt("tamna")).toBe("tamna");
  });

  it("без бисквитка или с чужда стойност — изгледът по подразбиране", () => {
    expect(temaOt(undefined)).toBe(TEMA_PO_PODRAZBIRANE);
    expect(temaOt(null)).toBe(TEMA_PO_PODRAZBIRANE);
    expect(temaOt("")).toBe(TEMA_PO_PODRAZBIRANE);
    expect(temaOt("light")).toBe(TEMA_PO_PODRAZBIRANE);
    expect(temaOt("нещо", "svetla")).toBe("svetla");
  });

  it("по подразбиране е светлият изглед (от 10.12.2026, след проверката на живо)", () => {
    expect(TEMA_PO_PODRAZBIRANE).toBe("svetla");
  });

  it("бутонът „Смени изгледа“ обръща на другия", () => {
    expect(drugataTema("svetla")).toBe("tamna");
    expect(drugataTema("tamna")).toBe("svetla");
  });
});
