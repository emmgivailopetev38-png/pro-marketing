/** /admin/payments: получено по месеци и колко още чака фактура. Игнорираните не са приход (както в счетоводното табло). */
import type { Lenta } from "@/components/admin/viz/Lenti";
import type { Stalb } from "@/components/admin/viz/Stalbove";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import type { PaymentLike } from "@/lib/crm/accounting-metrics";
import { PAYMENT_MATCH_STATUS_LABEL } from "@/lib/crm/labels";
import { broi, evro, mesec } from "@/lib/viz/format";
import { glavna, imeMesec, linkMesec, prozorec, sbor, suma, type Edro, type MesecKl } from "./obshto";
import { metrikiMesec } from "./schetovodno";

export type PlashtaniaViz = {
  edro: Edro;
  meseci: { zaglavie: string; pod: string; stalbove: Stalb[]; sredno: number | null; tablica: VizTablica; prazno: string | null };
  svarzani: { zaglavie: string; pod: string; lenti: Lenta[] };
};

const CVYAT: Record<string, string> = { matched: "var(--viz-ok)", unmatched: "var(--adm-vnimanie)", ambiguous: "var(--adm-vnimanie)", ignored: "var(--viz-neutral)" };
const LINK: Record<string, string> = { matched: "/admin/invoices", unmatched: "#plashtania", ambiguous: "/admin/manual-review", ignored: "#plashtania" };

export function plashtania(payments: PaymentLike[], posleden: MesecKl): PlashtaniaViz {
  const p = prozorec(posleden);
  const vs = p.meseci.map((m) => ({ m, x: metrikiMesec({ invoices: [], payments, expenses: [] }, m) }));
  const obshto = sbor(vs, (v) => v.x.payments_received);
  /* Средното е от първия месец с плащане и без текущия, който още тече. */
  const ot = vs.findIndex((v) => v.x.counts.payments > 0);
  const palni = ot < 0 ? [] : vs.slice(ot, -1);
  const sredno = palni.length > 1 ? sbor(palni, (v) => v.x.payments_received) / palni.length : null;
  const nay = palni.length ? palni.reduce((a, b) => (b.x.payments_received > a.x.payments_received ? b : a)) : null;
  const posl = vs[vs.length - 1];

  const grupi = Object.keys(PAYMENT_MATCH_STATUS_LABEL).map((k) => {
    const v = payments.filter((x) => x.match_status === k);
    return { k, n: v.length, s: sbor(v, (x) => suma(x.amount)) };
  });
  const chakat = grupi.filter((g) => g.k === "unmatched" || g.k === "ambiguous");
  const nChakat = chakat.reduce((a, g) => a + g.n, 0);
  return {
    edro: { predi: "Получени", suma: obshto, sled: p.koga },
    meseci: {
      zaglavie: nay && nay.x.payments_received > 0 ? `Най-много влезе през ${mesec(nay.m, true)}: ${evro(nay.x.payments_received)}` : `${glavna(mesec(posl.m, true))} дотук: ${evro(posl.x.payments_received)}`,
      pod: "По датата на плащане. Игнорираните не се броят. Натисни месец за разбивката му.",
      stalbove: vs.map((v) => ({ ime: imeMesec(v.m), kratko: mesec(v.m), stoinosti: [v.x.payments_received], href: linkMesec(v.m) })),
      sredno,
      prazno: vs.every((v) => v.x.counts.payments === 0) ? `Няма получени плащания ${p.koga}` : null,
      tablica: { kolony: ["Месец", "Плащания", "Получени"], redove: [...vs.map((v, i) => [imeMesec(v.m) + (i === vs.length - 1 ? ", дотук" : ""), v.x.counts.payments, evro(v.x.payments_received, 2)]), ["Общо", vs.reduce((a, v) => a + v.x.counts.payments, 0), evro(obshto, 2)]] },
    },
    svarzani: {
      zaglavie: nChakat ? `${broi(nChakat, "плащане чака", "плащания чакат")} фактура: ${evro(sbor(chakat, (g) => g.s))}` : payments.length ? "Всички плащания са подредени" : "Още няма плащания",
      pod: "Всички плащания досега, по това дали са свързани с фактура",
      lenti: grupi.filter((g) => g.n > 0).map((g) => ({ ime: PAYMENT_MATCH_STATUS_LABEL[g.k], pod: broi(g.n, "плащане", "плащания"), stoinost: g.s, cvyat: CVYAT[g.k], href: LINK[g.k] })),
    },
  };
}
