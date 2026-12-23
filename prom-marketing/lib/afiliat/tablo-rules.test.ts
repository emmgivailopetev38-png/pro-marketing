// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { tabloAfiliati, type TabloAfiliatVhod, type TabloPregled } from "./tablo-rules";

const NOW = new Date("2026-12-23T12:00:00Z");
const PRESNO = "2026-12-22T09:00:00Z";
const STARO = "2026-12-01T09:00:00Z";

const prof = (id: string, o: Partial<TabloAfiliatVhod["profili"][number]> = {}) => ({
  id, full_name: id, city: null, enabled: true, test: false, last_seen_at: null, created_at: STARO, ...o,
});
const kl = (created_at: string, status = "chaka", sastoyanie: "priet" | "dublikat" = "priet") => ({ created_at, status, sastoyanie });
const pregled = (klienti: TabloPregled["klienti"], zaIzplashtane = 0, vPregovori = 0): TabloPregled => ({ klienti, vPregovori, smetka: { zaIzplashtane } });

const vhod: TabloAfiliatVhod = {
  profili: [
    prof("yan", { full_name: "Янчо", city: "Варна", created_at: PRESNO, last_seen_at: PRESNO }),
    prof("geo", { full_name: "Георги", city: "Варна", created_at: STARO }),
    prof("nov", { full_name: "Нов", created_at: "2026-12-23T08:00:00Z", enabled: false }),
    prof("proba", { full_name: "Проба", test: true, created_at: PRESNO }),
  ],
  linkove: [
    { afiliat_id: "yan", clicks: 3 },
    { afiliat_id: "yan", clicks: 4 },
    { afiliat_id: "geo", clicks: 1 },
    { afiliat_id: "proba", clicks: 100 },
  ],
  pregled: new Map([
    ["geo", pregled([kl(PRESNO), kl(STARO, "zatvoren"), kl(STARO, "dublikat", "dublikat")], 150.5, 1)],
    ["yan", pregled([kl(PRESNO, "zatvoren")], 200.25)],
    ["proba", pregled([kl(PRESNO, "zatvoren"), kl(PRESNO, "dublikat", "dublikat")], 9999, 5)],
  ]),
};

describe("таблото: афилиейтите", () => {
  const t = tabloAfiliati(vhod, NOW);

  it("редовете: най-много записани, после най-новите; пробните ги няма", () => {
    expect(t.redove.map((r) => r.id)).toEqual(["geo", "yan", "nov"]);
    const bezZapisi = tabloAfiliati({ ...vhod, pregled: new Map() }, NOW);
    expect(bezZapisi.redove.map((r) => r.id)).toEqual(["nov", "yan", "geo"]);
  });

  it("числата на човек идват от прегледа и от линковете", () => {
    expect(t.redove[0]).toEqual({
      id: "geo", ime: "Георги", grad: "Варна", spryan: false, klikove: 1, zapisani7: 1, zapisani: 3,
      zaPregled: 1, vPregovori: 1, zatvoreni: 1, zaIzplashtane: 150.5, posledno: null,
    });
    expect(t.redove[1]).toMatchObject({ klikove: 7, posledno: PRESNO });
    expect(t.redove[2]).toMatchObject({ spryan: true, klikove: 0, zapisani: 0, zaIzplashtane: 0 });
  });

  it("сборовете са без пробните профили", () => {
    expect(t.obshto).toEqual({ profili: 3, novi7: 2, klikove: 8, zapisani7: 2, zapisani: 4, zaPregled: 1, zatvoreni: 2, zaIzplashtane: 350.75 });
  });

  it("без профили (или само пробни) → празно, но с нули, не изчезва", () => {
    const p = tabloAfiliati({ ...vhod, profili: [prof("proba", { test: true })] }, NOW);
    expect(p.redove).toEqual([]);
    expect(p.obshto).toEqual({ profili: 0, novi7: 0, klikove: 0, zapisani7: 0, zapisani: 0, zaPregled: 0, zatvoreni: 0, zaIzplashtane: 0 });
  });

  it("⛔ секцията е сървърна и не стига до AdminShell", () => {
    const root = path.resolve(__dirname, "../..");
    const comp = readFileSync(path.join(root, "app/admin/(protected)/afiliati/TabloAfiliati.tsx"), "utf8");
    expect(comp).not.toMatch(/^\s*["']use client["']/m);
    expect(comp).not.toMatch(/partnyor|partner_/i);
  });
});
