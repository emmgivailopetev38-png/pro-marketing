import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { KLIENTI_BRANSHOVE, broiPoVid } from "./targovci-klienti";
import { KAT_KLIENT, KAT_TI, VAPROSI_KLIENT, VAPROSI_TI } from "./targovci-vaprosi";

const vsichko = () =>
  [
    ...KLIENTI_BRANSHOVE.flatMap((b) => [b.ime, b.primeri, b.boli, b.predlagash]),
    ...VAPROSI_TI.flatMap((q) => [q.v, q.o, q.koi ?? ""]),
    ...VAPROSI_KLIENT.flatMap((q) => [q.v, q.o, q.koi ?? ""]),
  ].join("\n");

describe("/targovci · кои са клиентите", () => {
  it("всеки бранш е с уникален id и истински етикет", () => {
    const ids = KLIENTI_BRANSHOVE.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    const b = broiPoVid();
    expect(b.klient + b.demo + b.podhodyasht).toBe(KLIENTI_BRANSHOVE.length);
    expect(b.klient).toBeGreaterThanOrEqual(8);
  });

  it("линк само към общо демо, което съществува (без лични демота с име)", () => {
    for (const b of KLIENTI_BRANSHOVE) {
      if (!b.demo) continue;
      expect(b.demo, b.id).toMatch(/^\/demo\/[a-z0-9-]+$/);
      expect(existsSync(join(process.cwd(), "app", b.demo, "page.tsx")), b.demo).toBe(true);
    }
  });
});

describe("/targovci · всичко за работата", () => {
  it("всеки въпрос е в своя категория и няма повторения", () => {
    for (const q of VAPROSI_TI) expect(Object.keys(KAT_TI), q.v).toContain(q.kat);
    for (const q of VAPROSI_KLIENT) expect(Object.keys(KAT_KLIENT), q.v).toContain(q.kat);
    const v = VAPROSI_TI.map((q) => q.v);
    expect(new Set(v).size).toBe(v.length);
    expect(VAPROSI_TI.length).toBeGreaterThanOrEqual(15);
    expect(VAPROSI_KLIENT.length).toBeGreaterThanOrEqual(30);
  });

  it("⛔ старите цени и забраненото не излизат", () => {
    const t = vsichko();
    expect(t).not.toMatch(/7 ?900|4 ?900|480 €|199 €|500 € \+|Командн/);
    expect(t).not.toMatch(/—|Petev\.ai|обадете ми се/i);
    expect(t).not.toMatch(/гарантира(м|ме|н доход)|сигурен доход/i);
  });

  it("без имена на клиенти и търговци (само ролята)", () => {
    const t = vsichko();
    expect(t).not.toMatch(/Камелия|Роси|Георги|Жор|XS GYM|Ниш|БУЛСТРОЙ|Homers|Екологика|Белцов|Alineé/);
  });
});
