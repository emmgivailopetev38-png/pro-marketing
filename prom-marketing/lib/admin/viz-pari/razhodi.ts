/** /admin/expenses: къде отиват парите, категория по месец. Анулираните не влизат (както в главата на страницата). */
import type { Lenta } from "@/components/admin/viz/Lenti";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import { EXPENSE_CATEGORY_LABEL } from "@/lib/crm/labels";
import type { ExpenseRow } from "@/lib/crm/types";
import { denSofia, dyal, evro, mesec, procent } from "@/lib/viz/format";
import { glavna, imeMesec, imePeriod, linkPeriod, prozorec, r2, sbor, suma, type MesecKl } from "./obshto";

type Razhod = Pick<ExpenseRow, "amount_gross" | "category" | "expense_date" | "created_at" | "status" | "is_personal">;

export type RazhodiViz = {
  lichni: boolean;
  /** Сборът на показаните месеци + извънПериода = числото в главата на страницата. */
  obshto: number;
  izvanPerioda: number;
  karta: { zaglavie: string; pod: string; redove: string[]; kolony: string[]; kolonyPalni: string[]; stoinosti: number[][]; tablica: VizTablica };
  kategorii: { zaglavie: string; pod: string; lenti: Lenta[] };
  prazno: string | null;
};

export function razhodi(rows: readonly Razhod[], lichni: boolean, posleden: MesecKl): RazhodiViz {
  const vid = lichni ? "лични покупки" : "бизнес разходи";
  const vs = rows
    .filter((r) => r.status !== "cancelled" && !!r.is_personal === lichni)
    .map((r) => ({ m: denSofia(r.expense_date ?? r.created_at).slice(0, 7), k: r.category || "other", s: suma(r.amount_gross) }));
  const p = prozorec(posleden);
  const parvi = p.meseci.find((m) => vs.some((v) => v.m === m));
  const meseci = parvi ? p.meseci.filter((m) => m >= parvi) : p.meseci;
  const vPerioda = vs.filter((v) => meseci.includes(v.m));
  const obshto = sbor(vPerioda, (v) => v.s);
  const izvanPerioda = r2(sbor(vs, (v) => v.s) - obshto);

  const kategorii = [...new Set(vPerioda.map((v) => v.k))]
    .map((k) => ({ k, ime: EXPENSE_CATEGORY_LABEL[k] ?? k, poMesec: meseci.map((m) => sbor(vPerioda.filter((v) => v.k === k && v.m === m), (v) => v.s)), s: sbor(vPerioda.filter((v) => v.k === k), (v) => v.s) }))
    .sort((a, b) => b.s - a.s);
  const poMesec = meseci.map((m, i) => ({ m, s: sbor(kategorii, (k) => k.poMesec[i]), k: [...kategorii].sort((a, b) => b.poMesec[i] - a.poMesec[i])[0] }));
  const palni = poMesec.filter((x) => x.m !== posleden && x.s > 0);
  const naiSkap = palni.length ? palni.reduce((a, b) => (b.s > a.s ? b : a)) : null;
  const parva = kategorii[0];

  return {
    lichni,
    obshto,
    izvanPerioda,
    prazno: obshto > 0 ? null : `Няма ${vid} ${p.koga}`,
    karta: {
      zaglavie: naiSkap ? `Най-скъп месец е ${mesec(naiSkap.m, true)}: ${evro(naiSkap.s)}, най-много за „${naiSkap.k.ime}“` : `${evro(obshto)} ${vid} през ${mesec(posleden, true)} дотук`,
      pod: `${imePeriod(meseci)}, общо ${evro(obshto)}. ${glavna(mesec(posleden, true))} още тече.${izvanPerioda ? ` Извън тези месеци има още ${evro(izvanPerioda)}.` : ""}`,
      redove: kategorii.map((k) => k.ime),
      kolony: meseci.map((m) => mesec(m)),
      kolonyPalni: meseci.map(imeMesec),
      stoinosti: kategorii.map((k) => k.poMesec),
      tablica: {
        kolony: ["Месец", ...kategorii.map((k) => k.ime), "Общо"],
        redove: [...poMesec.map((x, i) => [imeMesec(x.m) + (x.m === posleden ? ", дотук" : ""), ...kategorii.map((k) => evro(k.poMesec[i], 2)), evro(x.s, 2)]), ["Общо", ...kategorii.map((k) => evro(k.s, 2)), evro(obshto, 2)]],
      },
    },
    kategorii: {
      zaglavie: parva ? `„${parva.ime}“ е ${procent(dyal(parva.s, obshto), 0)} от всичко` : "Още няма категории",
      pod: lichni ? "Личните покупки през фирмата, без бизнеса" : "Само бизнес разходи, личните са отделно",
      lenti: kategorii.map((k) => ({ ime: k.ime, stoinost: k.s, vtora: procent(dyal(k.s, obshto), 0), href: lichni ? undefined : linkPeriod(meseci[0], posleden) })),
    },
  };
}
