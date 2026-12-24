/** /admin/lichni-finansi: личният приход и разход по месеци и къде отиват парите. Готовите сборове от loadFinance. */
import type { Lenta } from "@/components/admin/viz/Lenti";
import type { FinanceOverview } from "@/lib/crm/personal-finance-data";
import { PF_CATEGORY_LABEL } from "@/lib/crm/personal-finance";
import { broi, dyal, evro, procent } from "@/lib/viz/format";
import { edroOstanali, ogledalo, r2, type Edro, type Ogledalo } from "./obshto";

export type LichniViz = { edro: Edro; pod: string; ogledalo: Ogledalo; kade: { zaglavie: string; pod: string; lenti: Lenta[] } };

export function lichni(d: Pick<FinanceOverview, "months" | "personal">): LichniViz {
  const og = ogledalo(
    d.personal.map((p) => ({ mesec: p.month, vlezli: p.income, izlezli: p.expense, prazen: p.byCategory.length === 0 })),
    { vlezli: "Приходи", izlezli: "Разходи", ostatak: "Остатък" },
    () => "#zapisi",
  );
  const po = new Map<string, number>();
  for (const p of d.personal) for (const c of p.byCategory) if (c.kind === "expense") po.set(c.category, (po.get(c.category) ?? 0) + c.amount);
  const kategorii = [...po.entries()].map(([k, s]) => ({ ime: (PF_CATEGORY_LABEL[k] ?? k).split(" · "), s: r2(s) })).sort((a, b) => b.s - a.s);
  const parva = kategorii[0];
  const n = d.months.length;
  return {
    edro: edroOstanali(og.ostanali, `за ${broi(n, "месец", "месеца")}`, "Останаха ти"),
    pod: `Лични приходи ${evro(og.vlezli)}, лични разходи ${evro(og.izlezli)}. Фирмата не влиза тук.`,
    ogledalo: og,
    kade: {
      zaglavie: parva ? `Най-много отива за „${parva.ime[0]}“: ${evro(parva.s)}` : "Още няма лични разходи",
      pod: `Личните разходи за последните ${broi(n, "месец", "месеца")}`,
      lenti: kategorii.map((k) => ({ ime: k.ime[0], pod: k.ime[1], stoinost: k.s, vtora: procent(dyal(k.s, og.izlezli), 0), href: "#zapisi" })),
    },
  };
}
