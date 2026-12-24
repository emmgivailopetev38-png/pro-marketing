/** /admin/recurring: месечният приход от активните абонаменти към целта. */
import type { Lenta } from "@/components/admin/viz/Lenti";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import { RECURRING_SERVICE_TYPE_LABEL } from "@/lib/crm/labels";
import type { RecurringServiceRow } from "@/lib/crm/types";
import { broi, dyal, evro, procent } from "@/lib/viz/format";
import { r2, sbor, suma } from "./obshto";

/** Целта на бизнеса: 10 клиента × 1 500 € на месец. */
export const CEL_MESEC = 15_000;
export const CEL_KLIENTI = 10;

type Usluga = Pick<RecurringServiceRow, "id" | "contact_id" | "service_type" | "amount" | "active"> & { billing_period: string | null; contact_name?: string | null };

/** На месец: годишното е на 12 части (както на таблото). Еднократното не се повтаря, затова е null. */
export function naMesec(amount: number | null, period: string | null): number | null {
  const a = suma(amount);
  if (period === "one_time") return null;
  return period === "yearly" ? a / 12 : a;
}

export type AbonamentiViz = {
  naMesec: number;
  klienti: number;
  zaglavieCel: string;
  /** Какво влиза в числото, изречение по изречение. */
  kakvoVliza: string[];
  zaglavieKlienti: string;
  lenti: Lenta[];
  tablica: VizTablica;
};

export function abonamenti(services: readonly Usluga[]): AbonamentiViz {
  const aktivni = services.filter((s) => s.active !== false);
  const ednokratni = aktivni.filter((s) => s.billing_period === "one_time");
  const mesechni = aktivni.flatMap((s) => {
    const m = naMesec(s.amount, s.billing_period);
    return m === null ? [] : [{ s, m }];
  });
  const bezSuma = mesechni.filter((x) => x.m <= 0).length;
  const godishni = mesechni.filter((x) => x.s.billing_period === "yearly" && x.m > 0).length;
  const po = new Map<string, typeof mesechni>();
  for (const x of mesechni) if (x.m > 0) po.set(x.s.contact_id ?? x.s.id, [...(po.get(x.s.contact_id ?? x.s.id) ?? []), x]);
  const klienti = [...po.values()]
    .map((v) => ({
      ime: v[0].s.contact_name || "без име",
      m: r2(v.reduce((a, x) => a + x.m, 0)),
      uslugi: [...new Set(v.map((x) => RECURRING_SERVICE_TYPE_LABEL[x.s.service_type] ?? x.s.service_type))].join(", "),
      id: v[0].s.contact_id,
    }))
    .sort((a, b) => b.m - a.m || a.ime.localeCompare(b.ime, "bg"));
  const obshto = r2(mesechni.reduce((a, x) => a + x.m, 0));
  const ostavat = r2(CEL_MESEC - obshto);
  const parvi = klienti[0];
  const dyalParvi = parvi ? dyal(parvi.m, obshto) : 0;
  return {
    naMesec: obshto,
    klienti: klienti.length,
    zaglavieCel: ostavat > 0 ? `До целта остават ${evro(ostavat)} на месец` : "Месечната цел е мината",
    kakvoVliza: [
      `Влизат само активните абонаменти от списъка долу${godishni ? ", годишните на 12 части" : ""}.`,
      "Таксите по GPS устройства не са тук, те са на страница „GPS“. Таблото събира двете.",
      ednokratni.length ? `Не влизат и ${broi(ednokratni.length, "еднократна услуга", "еднократни услуги")} за ${evro(sbor(ednokratni, (s) => suma(s.amount)))}.` : "",
      bezSuma ? `${broi(bezSuma, "активен абонамент е", "активни абонамента са")} без сума.` : "",
    ].filter(Boolean),
    zaglavieKlienti: !parvi
      ? "Още няма клиент с месечна такса"
      : klienti.length === 1
        ? `Целият месечен приход е от ${parvi.ime}`
        : dyalParvi >= 40
          ? `${parvi.ime} носи ${procent(dyalParvi, 0)} от месечния приход`
          : `${broi(klienti.length, "клиент носи", "клиента носят")} ${evro(obshto)} на месец`,
    lenti: klienti.slice(0, 40).map((k) => ({ ime: k.ime, pod: k.uslugi, stoinost: k.m, vtora: procent(dyal(k.m, obshto), 0), href: k.id ? `/admin/clients/${k.id}` : undefined })),
    tablica: { kolony: ["Клиент", "Услуги", "На месец"], redove: [...klienti.map((k) => [k.ime, k.uslugi, evro(k.m, 2)]), ["Общо", "", evro(obshto, 2)]] },
  };
}
