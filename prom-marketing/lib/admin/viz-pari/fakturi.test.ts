import { describe, expect, it } from "vitest";
import { invoiceOutstanding, isUnpaidInvoice, paidByInvoice } from "@/lib/crm/accounting-metrics";
import { NBSP } from "@/lib/viz/format";
import { filtarOtAdres, vzemaniya } from "./fakturi";

const bez = (s: string) => s.replaceAll(NBSP, " ");
type F = Parameters<typeof vzemaniya>[0][number];
const f = (id: string, amount_gross: number, due_date: string | null, x: Partial<F> = {}): F =>
  ({ id, contact_id: `c-${id}`, client_name: `Клиент ${id}`, client_email: null, invoice_type: "standard", status: "sent", due_date, amount_gross, ...x }) as F;
const DNES = "2026-12-24";
const ROWS: F[] = [
  f("1", 1000, "2026-12-30"), f("2", 500, "2026-12-24"), f("3", 300, "2026-12-23"), f("4", 200, "2026-12-10"), f("5", 100, "2026-12-09"),
  f("6", 50, "2026-11-24"), f("7", 25, "2026-11-23"), f("8", 700, null), f("9", 80, null, { status: "overdue" }),
  f("p", 9999, "2026-10-01", { invoice_type: "proforma" }), f("k", -400, "2026-10-01", { invoice_type: "credit_note" }), f("d", 5000, "2026-10-01", { status: "draft" }), f("z", 777, "2026-10-01", { status: "paid" }),
  f("x", 150, "2026-12-01", { status: "partially_paid", contact_id: "c-1" }),
];
const PAID = paidByInvoice([{ invoice_id: "1", amount: 400, match_status: "matched" }, { invoice_id: "x", amount: 150, match_status: "matched" }, { invoice_id: "2", amount: 500, match_status: "ignored" }]);

describe("vzemaniya", () => {
  const d = vzemaniya(ROWS, PAID, DNES);
  it("сборът е точно числото в главата на страницата", () => {
    const naStranicata = ROWS.filter(isUnpaidInvoice).reduce((s, r) => s + invoiceOutstanding(r, PAID), 0);
    expect(d.obshto).toBe(naStranicata);
    expect(d.davnost.kofi.reduce((s, k) => s + k.stoinost, 0)).toBe(naStranicata);
    expect(d.dlazhnitsi.lenti.reduce((s, k) => s + k.stoinost, 0)).toBe(naStranicata);
  });
  it("границите: днес е в срок, 14 / 15 и 30 / 31 дни", () => {
    expect(d.davnost.kofi.map((k) => k.stoinost)).toEqual([600 + 500 + 700, 300 + 200 + 80, 100 + 50, 25]);
  });
  it("казва кои са без падеж и кои са покрити", () => {
    expect(bez(d.davnost.pod)).toContain("1 е без записан падеж");
    expect(bez(d.davnost.pod)).toContain("1 фактура е покрита с плащания");
    expect(bez(d.davnost.zaglavie)).toBe("25 € закъсняват с повече от 30 дни");
  });
  it("длъжниците са по картон, най-големият е първи и води към картона", () => {
    expect(d.dlazhnitsi.lenti[0]).toMatchObject({ ime: "Клиент 8", stoinost: 700, href: "/admin/clients/c-8" });
    const dva = vzemaniya([f("1", 100, null, { contact_id: "a" }), f("2", 100, null, { contact_id: "a" }), f("3", 150, null, { contact_id: null, client_name: "Без картон" })], new Map(), DNES);
    expect(dva.dlazhnitsi.lenti.map((l) => [l.stoinost, l.href])).toEqual([[200, "/admin/clients/a"], [150, "/admin/invoices?filter=review#fakturi"]]);
  });
  it("празно, един ред", () => {
    expect(vzemaniya([], new Map(), DNES)).toMatchObject({ obshto: 0, davnost: { zaglavie: "Никой не дължи по фактура" } });
    expect(bez(vzemaniya([f("1", 120, "2027-01-05")], new Map(), DNES).davnost.zaglavie)).toBe("120 € чакат плащане, всичко е в срок");
  });
});

it("филтърът от адреса приема само готовите ключове", () => {
  expect(filtarOtAdres("overdue")).toBe("overdue");
  expect(filtarOtAdres(["unpaid", "x"])).toBe("unpaid");
  expect(filtarOtAdres("измислен")).toBe("all");
  expect(filtarOtAdres(undefined)).toBe("all");
});
