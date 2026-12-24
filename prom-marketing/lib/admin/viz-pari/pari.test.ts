import { describe, expect, it, vi } from "vitest";
import { monthSummary, optimizationSignals, type Debt, type Movement } from "@/lib/crm/pari";
import type { PariOverview } from "@/lib/crm/pari-data";
import { NBSP } from "@/lib/viz/format";
import { plusMeseci, sbor } from "./obshto";
import { meseciZaZarezhdane, padezhi, pariMeseci, zaTablicite } from "./pari";

const bez = (s: string) => s.replaceAll(NBSP, " ");
let n = 0;
const dv = (occurred_on: string, direction: "in" | "out", amount: number, category: string): Movement =>
  ({ id: `m${++n}`, occurred_on, owner: "company", account: "ОББ", account_type: "bank", direction, amount, category, counterparty: "X", description: null });
const pregled = (broi: number, movements: Movement[], posleden = "2026-12"): PariOverview => {
  const months = Array.from({ length: broi }, (_, i) => plusMeseci(posleden, i - broi + 1));
  return { today: `${posleden}-24`, months, summaries: months.map((m) => monthSummary(movements, m)), debts: [], totals: {} as PariOverview["totals"], upcoming: [], signals: optimizationSignals([], movements, `${posleden}-24`), movements };
};
const GODINA = Array.from({ length: 12 }, (_, i) => plusMeseci("2026-01", i)).flatMap((m, i) => [dv(`${m}-05`, "in", 3000 + i * 100, "client"), dv(`${m}-07`, "out", 1200, "ads"), dv(`${m}-09`, "in", 5000, "loan")]);

describe("прозорецът", () => {
  it("зарежда годината, но никога под 6 месеца", () => {
    expect(meseciZaZarezhdane(new Date("2026-12-24T10:00:00Z"))).toBe(12);
    expect(meseciZaZarezhdane(new Date("2026-04-24T10:00:00Z"))).toBe(6);
    expect(meseciZaZarezhdane(new Date("2027-01-02T10:00:00Z"))).toBe(12);
  });
  it("грешка в сметките не спира страницата: зарежда се както досега, а таблиците получават всичко", () => {
    const greshki = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(meseciZaZarezhdane(new Date(NaN))).toBe(6);
    const schupen = { ...pregled(12, GODINA), movements: null as never };
    expect(zaTablicite(schupen)).toBe(schupen);
    expect(greshki).toHaveBeenCalledTimes(2);
    greshki.mockRestore();
  });
  it("таблиците получават точно това, което даваше loadPari(6)", () => {
    const shest = pregled(6, GODINA.filter((m) => m.occurred_on >= "2026-07-01"));
    const got = zaTablicite(pregled(12, GODINA));
    expect(got.months).toEqual(shest.months);
    expect(got.summaries).toEqual(shest.summaries);
    expect(got.movements).toEqual(shest.movements);
    expect(got.signals).toEqual(shest.signals);
  });
  it("при 6 месеца не пипа нищо", () => {
    const d = pregled(6, GODINA);
    expect(zaTablicite(d)).toBe(d);
  });
});

describe("pariMeseci", () => {
  it("сборът на графиката е сборът на готовите месечни числа; кредитът не е приход", () => {
    const d = pregled(12, GODINA);
    const g = pariMeseci(d);
    expect(g.ogledalo.vlezli).toBe(sbor(d.summaries, (s) => s.clientIncome));
    expect(g.ogledalo.izlezli).toBe(sbor(d.summaries, (s) => s.out));
    expect(g.ogledalo.ostanali).toBe(sbor(d.summaries, (s) => s.net));
    expect(g.edro).toEqual({ predi: "Останаха", suma: 42600 - 14400, sled: "през 2026" });
    expect(g.ogledalo.stalbove[0].href).toBe("/admin/accounting?from=2026-01-01&to=2026-02-01");
  });
  it("започва от първия месец с данни и го казва", () => {
    const g = pariMeseci(pregled(12, GODINA.filter((m) => m.occurred_on >= "2026-08-01")));
    expect(g.ogledalo.stalbove).toHaveLength(5);
    expect(g.edro.sled).toBe("от август насам");
    expect(g.pod).toContain("Преди август няма пълни извлечения");
  });
  it("непълният най-стар месец при ударен таван отпада", () => {
    const mnogo = Array.from({ length: 1000 }, (_, i) => dv(i < 500 ? "2026-12-03" : i < 900 ? "2026-11-03" : "2026-10-03", "in", 1, "client"));
    const g = pariMeseci(pregled(12, mnogo));
    expect(g.ogledalo.stalbove.map((s) => s.kratko)).toHaveLength(2);
    expect(g.ogledalo.vlezli).toBe(900);
  });
  it("само един месец, празно и минус", () => {
    expect(pariMeseci(pregled(12, [dv("2026-12-02", "in", 500, "client")])).edro).toEqual({ predi: "Останаха", suma: 500, sled: "през декември" });
    expect(pariMeseci(pregled(12, [])).ogledalo.prazno).toBe(true);
    expect(pariMeseci(pregled(12, [dv("2026-12-02", "out", 500, "ads")])).edro.losho).toBe(true);
  });
});

describe("padezhi", () => {
  const d = (name: string, owner = "company") => ({ id: name, name, owner } as unknown as Debt);
  it("сборът е сборът на страницата; закъснелите излизат в заглавието", () => {
    const u = [{ debt: d("Лизинг"), date: "2026-12-20", amount: 300, daysLeft: -4 }, { debt: d("Наем"), date: "2026-12-28", amount: 700.5, daysLeft: 4 }];
    const p = padezhi(u);
    expect(p.obshto).toBe(1000.5);
    expect(bez(p.zaglavie)).toBe("1 падеж е минал: 300 €");
    expect(p.tochki.map((t) => t.losho)).toEqual([true, false]);
    expect(bez(p.pod)).toContain("Най-близо: Наем е");
  });
  it("без закъснели и празно", () => {
    expect(bez(padezhi([{ debt: d("Наем"), date: "2026-12-24", amount: 700, daysLeft: 0 }]).zaglavie)).toBe("700 € за плащане до 31 дни");
    expect(padezhi([])).toMatchObject({ obshto: 0, tochki: [], zaglavie: "Няма падежи до 31 дни" });
  });
});
