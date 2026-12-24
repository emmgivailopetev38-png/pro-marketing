// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { OBRAZCI } from "./obrazci";
import { heshNaObrazec } from "./hesh";

afterEach(() => {
  vi.doUnmock("./stoinosti");
  vi.resetModules();
});

it.each(["GRANICI", "GRANICI_MESECHNO", "GRANICI_VNEDRYAVANE", "GRANICI_HOSTING", "GRANICI_ZAPIS_DNI", "PODDRAZHKA_CENI"] as const)("сменена граница (%s) иска ново одобрение", async (klyuch) => {
  vi.resetModules();
  vi.doMock("./stoinosti", async (original) => {
    const s = await original<typeof import("./stoinosti")>();
    return { ...s, [klyuch]: { ...s[klyuch], smeneno: 1 } };
  });
  const { heshNaObrazec: drug } = await import("./hesh");
  expect(drug(OBRAZCI.sistema)).not.toBe(heshNaObrazec(OBRAZCI.sistema));
});
