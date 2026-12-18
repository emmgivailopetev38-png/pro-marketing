import { describe, expect, it } from "vitest";
import { chetiZatvoren, eWonAkt, plashtaneZaglavie, posledenWon, proveriPlashtane, wonMetaBezPari, wonZaglavieBezPari, zatvorenChip } from "./zatvoren-rules";

describe("начинът на плащане при затваряне (18.12.2026, Сезер)", () => {
  it("цялата сума → ок; без избор → цялата сума", () => {
    const a = proveriPlashtane({ plashtane: "cyalo", suma: 1500 });
    expect(a).toEqual({ ok: true, meta: { plashtane: "cyalo", depozit_eur: null, srok_meseci: null, vnoski: null } });
    const b = proveriPlashtane({ suma: 1500 });
    expect(b.ok && b.meta.plashtane).toBe("cyalo");
    expect(b.ok && plashtaneZaglavie(b.meta)).toBe("");
  });

  it("разсрочено без депозит → грешка", () => {
    expect(proveriPlashtane({ plashtane: "razsrocheno", srok: "6", suma: 1500 }).ok).toBe(false);
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "0", srok: "6", suma: 1500 }).ok).toBe(false);
  });

  it("депозит ≥ сумата → грешка", () => {
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "1500", srok: "6", suma: 1500 }).ok).toBe(false);
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "2000", srok: "6", suma: 1500 }).ok).toBe(false);
  });

  it("срок 0 или 40 → грешка", () => {
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "500", srok: "0", suma: 1500 }).ok).toBe(false);
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "500", srok: "40", suma: 1500 }).ok).toBe(false);
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "500", srok: "", suma: 1500 }).ok).toBe(false);
  });

  it("разсрочено вярно → метаданните и заглавието", () => {
    const r = proveriPlashtane({ plashtane: "razsrocheno", depozit: "500", srok: "6", suma: 1500 });
    expect(r).toEqual({ ok: true, meta: { plashtane: "razsrocheno", depozit_eur: 500, srok_meseci: 6, vnoski: null } });
    expect(r.ok && plashtaneZaglavie(r.meta)).toBe(" · разсрочено: депозит 500 € · 6 мес.");
    const v = proveriPlashtane({ plashtane: "razsrocheno", depozit: "500,5", srok: 6, vnoski: "6" });
    expect(v.ok && v.meta.vnoski).toBe(6);
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "500", srok: "6", vnoski: "0" }).ok).toBe(false);
  });
});

describe("панелът „✅ ЗАТВОРЕН“ от metadata", () => {
  it("стар запис без plashtane → „не е отбелязано“ (null), не „цялата сума“", () => {
    const z = chetiZatvoren({ at: "2026-12-01T10:00:00Z", by: "Джордж", metadata: { to: "won", service_type: "programa", amount: 1500 } });
    expect(z.plashtane).toBeNull();
    expect(z.suma).toBe(1500);
    expect(z.depozit).toBeNull();
    expect(z.ostatak).toBeNull();
  });

  it("разсрочено → депозит, остатък, срок, вноски", () => {
    const z = chetiZatvoren({
      at: "2026-12-18T10:00:00Z",
      by: "Джордж",
      metadata: { to: "won", service_type: "programa", amount: 1500, plashtane: "razsrocheno", depozit_eur: 500, srok_meseci: 6, vnoski: 6 },
    });
    expect(z).toMatchObject({ plashtane: "razsrocheno", suma: 1500, depozit: 500, ostatak: 1000, srok: 6, vnoski: 6, by: "Джордж" });
  });

  it("последната „🏆 Спечелен“ и чипът", () => {
    const rows = [
      { at: "2026-12-01T10:00:00Z", type: "stage_change", metadata: { to: "won", plashtane: "cyalo" } },
      { at: "2026-12-10T10:00:00Z", type: "stage_change", metadata: { to: "lost" } },
      { at: "2026-12-05T10:00:00Z", type: "stage_change", metadata: { to: "won", plashtane: "razsrocheno" } },
    ];
    expect(eWonAkt(rows[1])).toBe(false);
    expect(posledenWon(rows)?.at).toBe("2026-12-05T10:00:00Z");
    expect(zatvorenChip("won", { plashtane: "razsrocheno" })).toEqual({ razsrocheno: true });
    expect(zatvorenChip("won", null)).toEqual({ razsrocheno: false });
    expect(zatvorenChip("lost", { plashtane: "razsrocheno" })).toBeNull();
  });
});

describe("поправките след Fable (18.12.2026)", () => {
  it("депозит 1499,6 при сума 1500 → закръгля се на 1500 и е грешка", () => {
    expect(proveriPlashtane({ plashtane: "razsrocheno", depozit: "1499,6", srok: "6", suma: 1500 }).ok).toBe(false);
  });
  it("без активност „🏆 Спечелен“ панелът е без дата", () => {
    expect(chetiZatvoren({ at: null, by: null, metadata: null }).at).toBeNull();
  });
  it("заглавието без пари пази само услугата", () => {
    expect(wonZaglavieBezPari("🏆 Спечелен · Програма · 1500 € · разсрочено: депозит 500 € · 6 мес.")).toBe("🏆 Спечелен · Програма");
    expect(wonMetaBezPari({ to: "won", amount: 1500, depozit_eur: 500, plashtane: "razsrocheno" })).toEqual({ to: "won", plashtane: "razsrocheno" });
  });
});
