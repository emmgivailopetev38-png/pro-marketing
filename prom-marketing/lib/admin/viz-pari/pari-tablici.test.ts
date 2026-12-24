/** /admin/pari зарежда годината, но таблиците трябва да виждат точно това, което виждаха при loadPari(6). */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type Red = Record<string, unknown>;
const baza = vi.hoisted(() => ({ debts: [] as Red[], cash_movements: [] as Red[] }));
/* Като базата: сортира, отрязва по дата и връща най-много 1 000 реда. */
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: () => ({
    from: (t: "debts" | "cash_movements") => {
      let r = [...baza[t]];
      const q = {
        select: () => q,
        neq: () => q,
        gte: (k: string, v: string) => ((r = r.filter((x) => String(x[k]) >= v)), q),
        order: (k: string, o?: { ascending: boolean }) => (o?.ascending === false && t === "cash_movements" && r.sort((a, b) => String(b[k]).localeCompare(String(a[k]))), q),
        limit: () => q,
        then: (f: (x: { data: Red[] }) => unknown) => Promise.resolve({ data: r.slice(0, 1000) }).then(f),
      };
      return q;
    },
  }),
}));

import { loadPari } from "@/lib/crm/pari-data";
import { meseciZaZarezhdane, zaTablicite } from "./pari";

const NOW = new Date("2026-12-24T10:00:00Z");
const KATEGORII = ["client", "ads", "software", "loan", "cash_withdrawal", "loan_payment"];
/* Еднакви суми към един и същ получател и в старите месеци: точно те биха вдигнали нов сигнал. */
const dvizhenia = (naMesec: number): Red[] =>
  Array.from({ length: 12 }, (_, m) =>
    Array.from({ length: naMesec }, (_, i) => ({
      id: `${m}-${i}`, occurred_on: `2026-${String(m + 1).padStart(2, "0")}-${String((i % 23) + 1).padStart(2, "0")}`, owner: "company", account: "ОББ", account_type: i % 5 ? "bank" : "credit_card",
      direction: i % 3 ? "out" : "in", amount: String(100 + (i % 4) * 50), category: KATEGORII[i % 6], counterparty: `Фирма ${i % 4}`, description: null,
    })),
  ).flat();

describe("таблиците на /admin/pari", () => {
  for (const naMesec of [0, 1, 40, 120, 260]) {
    it(`същите таблици, числа и сигнали при ${naMesec} движения на месец`, async () => {
      baza.cash_movements = dvizhenia(naMesec);
      baza.debts = [{ id: "d", name: "Кредит", direction: "payable", owner: "company", kind: "loan", status: "active", balance: "9000", installment: "300", due_day: 28, next_due_date: "2026-12-28", interest_rate: "7.5" }];
      const n = meseciZaZarezhdane(NOW);
      expect(n).toBe(12);
      expect(zaTablicite(await loadPari(n, NOW))).toEqual(await loadPari(6, NOW));
    });
  }
});
