/** /admin/accounting: получено срещу бизнес разход по месеци. Всеки месец е готовата сметка computeAccountingMetrics. */
import { computeAccountingMetrics, resolvePeriod, type ExpenseLike, type InvoiceLike, type PaymentLike } from "@/lib/crm/accounting-metrics";
import { evro } from "@/lib/viz/format";
import { edroOstanali, linkMesec, ogledalo, plusMeseci, prozorec, type Edro, type MesecKl, type Ogledalo } from "./obshto";

type Vhod = { invoices: InvoiceLike[]; payments: PaymentLike[]; expenses: ExpenseLike[] };

/** Метриките на страницата за точно един месец. */
export function metrikiMesec(v: Vhod, m: MesecKl) {
  return computeAccountingMetrics({ ...v, period: resolvePeriod({ from: `${m}-01`, to: `${plusMeseci(m, 1)}-01` }) });
}

export type SchetovodnoViz = { edro: Edro; pod: string; ogledalo: Ogledalo };

export function schetovodno(v: Vhod, posleden: MesecKl): SchetovodnoViz {
  const p = prozorec(posleden);
  const vs = p.meseci.map((m) => ({ m, x: metrikiMesec(v, m) }));
  const og = ogledalo(
    vs.map(({ m, x }) => ({ mesec: m, vlezli: x.payments_received, izlezli: x.business_expenses_gross, prazen: x.counts.payments + x.counts.expenses === 0 })),
    { vlezli: "Получени", izlezli: "Бизнес разходи", ostatak: "Печалба" },
    linkMesec,
  );
  return {
    edro: edroOstanali(og.ostanali, p.koga),
    pod: `Получени плащания ${evro(og.vlezli)}, бизнес разходи ${evro(og.izlezli)}, с ДДС. Личните покупки не влизат. Натисни месец, за да го отвориш.`,
    ogledalo: og,
  };
}
