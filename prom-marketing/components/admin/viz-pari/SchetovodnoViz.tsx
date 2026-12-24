import type { JSX } from "react";

import type { ExpenseLike, InvoiceLike, PaymentLike } from "@/lib/crm/accounting-metrics";
import { opitay } from "@/lib/admin/viz-pari/obshto";
import { schetovodno } from "@/lib/admin/viz-pari/schetovodno";

import { NeStana, OgledaloPanel } from "./Obshto";

/** /admin/accounting: получено срещу бизнес разход по месеци. */
export function SchetovodnoViz({ mesec, ...v }: { invoices: InvoiceLike[]; payments: PaymentLike[]; expenses: ExpenseLike[]; mesec: string }): JSX.Element {
  const d = opitay("schetovodno", () => schetovodno(v, mesec));
  if (!d) return <NeStana />;
  return <OgledaloPanel edro={d.edro} pod={d.pod} d={d.ogledalo} imena={{ vlezli: "Получени", izlezli: "Бизнес разходи", ostatak: "Печалба" }} prazno="Още няма плащания и разходи за периода" visochina={190} />;
}
