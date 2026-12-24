/** Абонаменти, разходи, счетоводство, лични финанси, плащания: засичат се с числата на страниците. */
import { describe, expect, it } from "vitest";
import { computeAccountingMetrics, resolvePeriod, type ExpenseLike, type PaymentLike } from "@/lib/crm/accounting-metrics";
import { NBSP } from "@/lib/viz/format";
import { abonamenti, naMesec } from "./abonamenti";
import { lichni } from "./lichni";
import { plashtania } from "./plashtania";
import { razhodi } from "./razhodi";
import { schetovodno } from "./schetovodno";

const bez = (s: string) => s.replaceAll(NBSP, " ");

describe("abonamenti", () => {
  type U = Parameters<typeof abonamenti>[0][number];
  const u = (id: string, contact: string, amount: number | null, billing_period: string, active = true) => ({ id, contact_id: contact, contact_name: `Клиент ${contact}`, service_type: "gps", amount, billing_period, active }) as U;
  it("годишното е на 12 части, еднократното не е месечно", () => {
    expect(naMesec(1200, "yearly")).toBe(100);
    expect(naMesec(300, "monthly")).toBe(300);
    expect(naMesec(999, "one_time")).toBeNull();
    expect(naMesec(null, "monthly")).toBe(0);
  });
  it("събира активните по клиент и казва какво липсва", () => {
    const d = abonamenti([u("1", "a", 1000, "monthly"), u("2", "a", 1200, "yearly"), u("3", "b", 400, "monthly"), u("4", "c", 900, "one_time"), u("5", "d", null, "monthly"), u("6", "e", 5000, "monthly", false)]);
    expect(d).toMatchObject({ naMesec: 1500, klienti: 2 });
    expect(bez(d.zaglavieCel)).toBe("До целта остават 13 500 € на месец");
    expect(bez(d.zaglavieKlienti)).toBe("Клиент a носи 73 % от месечния приход");
    const t = bez(d.kakvoVliza.join(" "));
    expect(t).toContain("GPS устройства не са тук");
    expect(t).toContain("1 еднократна услуга за 900 €");
    expect(t).toContain("1 активен абонамент е без сума");
    expect(d.lenti.reduce((s, l) => s + l.stoinost, 0)).toBe(d.naMesec);
  });
  it("празно и целта мината", () => {
    expect(abonamenti([])).toMatchObject({ naMesec: 0, klienti: 0, lenti: [] });
    expect(abonamenti([u("1", "a", 20000, "monthly")]).zaglavieCel).toBe("Месечната цел е мината");
  });
});

describe("razhodi", () => {
  type R = Parameters<typeof razhodi>[0][number];
  const r = (d: string | null, amount_gross: number, category: string, x: Partial<R> = {}) => ({ expense_date: d, created_at: "2026-12-10T10:00:00Z", amount_gross, category, status: "paid", is_personal: false, ...x }) as R;
  const ROWS = [r("2026-10-03", 500, "ads"), r("2026-11-03", 900, "ads"), r("2026-11-05", 100, "software"), r(null, 60, "hosting"), r("2025-02-01", 40, "ads"), r("2026-11-08", 999, "ads", { status: "cancelled" }), r("2026-11-09", 70, "other", { is_personal: true })];
  it("показаното и извън периода дават числото в главата", () => {
    const d = razhodi(ROWS, false, "2026-12");
    const glava = ROWS.filter((x) => x.status !== "cancelled" && !x.is_personal).reduce((s, x) => s + Number(x.amount_gross), 0);
    expect(d.obshto + d.izvanPerioda).toBe(glava);
    expect(d.izvanPerioda).toBe(40);
    expect(d.karta.kolonyPalni).toEqual(["октомври 2026", "ноември 2026", "декември 2026"]);
    expect(d.karta.stoinosti[0]).toEqual([500, 900, 0]);
    expect(bez(d.karta.zaglavie)).toBe("Най-скъп месец е ноември: 1 000 €, най-много за „Реклами“".replace("Реклами", d.karta.redove[0]));
    expect(d.kategorii.lenti[0].href).toBe("/admin/accounting?from=2026-10-01&to=2027-01-01");
  });
  it("личните са отделно; празното казва какво няма", () => {
    expect(razhodi(ROWS, true, "2026-12")).toMatchObject({ obshto: 70, prazno: null });
    expect(razhodi([], false, "2026-12").prazno).toBe("Няма бизнес разходи през 2026");
    expect(razhodi([], true, "2027-01").prazno).toBe("Няма лични покупки за последните 12 месеца");
  });
  it("един ред", () => {
    expect(bez(razhodi([r("2026-12-02", 10, "ads")], false, "2026-12").karta.zaglavie)).toBe("10 € бизнес разходи през декември дотук");
  });
});

const PAY = [
  { amount: 1000, match_status: "matched", paid_at: "2026-01-01", created_at: "2026-01-02T08:00:00Z" },
  { amount: 2500.55, match_status: "unmatched", paid_at: "2026-11-30", created_at: "2026-12-01T08:00:00Z" },
  { amount: 300, match_status: "ambiguous", paid_at: null, created_at: "2026-12-05T08:00:00Z" },
  { amount: 7777, match_status: "ignored", paid_at: "2026-11-15", created_at: "2026-11-15T08:00:00Z" },
] as unknown as PaymentLike[];
const EXP = [
  { amount_gross: 1200, amount_net: 1000, vat_amount: 200, category: "ads", status: "paid", is_personal: false, expense_date: "2026-01-31", created_at: "2026-01-31T08:00:00Z" },
  { amount_gross: 90, amount_net: 90, vat_amount: 0, category: "other", status: "paid", is_personal: true, expense_date: "2026-11-02", created_at: "2026-11-02T08:00:00Z" },
] as unknown as ExpenseLike[];
const GODINA = resolvePeriod({ from: "2026-01-01", to: "2027-01-01" });

describe("schetovodno", () => {
  it("12-те месеца заедно са метриката на страницата за същия период", () => {
    const v = { invoices: [], payments: PAY, expenses: EXP };
    const cyalo = computeAccountingMetrics({ ...v, period: GODINA });
    const d = schetovodno(v, "2026-12");
    expect(d.ogledalo.vlezli).toBeCloseTo(cyalo.payments_received, 2);
    expect(d.ogledalo.izlezli).toBeCloseTo(cyalo.business_expenses_gross, 2);
    expect(d.ogledalo.ostanali).toBeCloseTo(cyalo.profit_cash, 2);
    expect(d.ogledalo.stalbove).toHaveLength(12);
    expect(d.ogledalo.stalbove[0].stoinosti).toEqual([1000, 1200]);
  });
  it("празно", () => expect(schetovodno({ invoices: [], payments: [], expenses: [] }, "2026-12").ogledalo.prazno).toBe(true));
});

describe("plashtania", () => {
  it("същото получено като счетоводното табло, без игнорираните", () => {
    const d = plashtania(PAY, "2026-12");
    expect(d.edro.suma).toBeCloseTo(computeAccountingMetrics({ invoices: [], payments: PAY, expenses: [], period: GODINA }).payments_received, 2);
    expect(d.meseci.sredno).toBeCloseTo(3500.55 / 11, 2);
    expect(bez(d.meseci.zaglavie)).toMatch(/^Най-много влезе през ноември: 2 50[01] €$/);
    expect(bez(d.svarzani.zaglavie)).toMatch(/^2 плащания чакат фактура: 2 80[01] €$/);
    expect(d.svarzani.lenti.map((l) => l.stoinost).sort((a, b) => a - b)).toEqual([300, 1000, 2500.55, 7777]);
  });
  it("празно и едно плащане този месец", () => {
    expect(plashtania([], "2026-12")).toMatchObject({ edro: { suma: 0 }, meseci: { prazno: "Няма получени плащания през 2026", sredno: null }, svarzani: { lenti: [] } });
    expect(bez(plashtania([PAY[2]], "2026-12").meseci.zaglavie)).toBe("Декември дотук: 300 €");
  });
});

describe("lichni", () => {
  const m = (month: string, income: number, expense: number, k = "food") => ({ month, income, expense, net: income - expense, byCategory: expense ? [{ category: k, kind: "expense" as const, amount: expense }] : [] });
  it("лентите са точно личните разходи", () => {
    const personal = [m("2026-11", 1000, 400), m("2026-12", 0, 100, "непозната")] as unknown as Parameters<typeof lichni>[0]["personal"];
    const d = lichni({ months: ["2026-11", "2026-12"], personal });
    expect(d.edro).toEqual({ predi: "Останаха ти", suma: 500, sled: `за 2${NBSP}месеца` });
    expect(d.kade.lenti.reduce((s, l) => s + l.stoinost, 0)).toBe(500);
    expect(d.kade.lenti[1].ime).toBe("непозната");
  });
  it("празно", () => {
    const d = lichni({ months: ["2026-12"], personal: [m("2026-12", 0, 0)] as unknown as Parameters<typeof lichni>[0]["personal"] });
    expect(d.ogledalo.prazno).toBe(true);
    expect(d.kade.lenti).toEqual([]);
  });
});
