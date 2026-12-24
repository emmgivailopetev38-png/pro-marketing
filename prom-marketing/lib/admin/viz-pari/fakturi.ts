/** /admin/invoices: колко закъсняват парите и кой дължи най-много. Дължимото е остатъкът по фактурата. */
import type { Kofa } from "@/components/admin/viz/Kofi";
import type { Lenta } from "@/components/admin/viz/Lenti";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import { invoiceOutstanding, isUnpaidInvoice } from "@/lib/crm/accounting-metrics";
import type { InvoiceRow } from "@/lib/crm/types";
import { broi, denNomer, dni, dyal, evro, procent } from "@/lib/viz/format";
import { sbor } from "./obshto";

export const FILTRI_FAKTURI = ["all", "unpaid", "awaiting", "overdue", "paid_month", "proformas", "gps", "review"] as const;
export type FiltarFakturi = (typeof FILTRI_FAKTURI)[number];

/** ?filter= в адреса → готовият филтър на таблицата; непознатото е „Всички“. */
export const filtarOtAdres = (v: string | string[] | undefined): FiltarFakturi => {
  const x = Array.isArray(v) ? v[0] : v;
  return (FILTRI_FAKTURI as readonly string[]).includes(x ?? "") ? (x as FiltarFakturi) : "all";
};
const link = (f: FiltarFakturi) => `/admin/invoices?filter=${f}#fakturi`;

type Faktura = Pick<InvoiceRow, "id" | "contact_id" | "client_name" | "client_email" | "invoice_type" | "status" | "due_date" | "amount_gross">;
type Dalg = { f: Faktura; ostatak: number; /** дни закъснение; 0 = в срок или без падеж */ kasni: number };

const GRANICI = [
  { ime: "още в срок", ot: -Infinity, do: 0, href: link("unpaid") },
  { ime: "1–14 дни", ot: 1, do: 14, href: link("overdue") },
  { ime: "15–30 дни", ot: 15, do: 30, href: link("overdue") },
  { ime: "над 30 дни", ot: 31, do: Infinity, href: link("overdue") },
];

export type FakturiViz = {
  obshto: number;
  davnost: { zaglavie: string; pod: string; kofi: Kofa[]; tablica: VizTablica };
  dlazhnitsi: { zaglavie: string; pod: string; lenti: Lenta[]; tablica: VizTablica };
};

export function vzemaniya(rows: readonly Faktura[], paid: Map<string, number>, dnes: string): FakturiViz {
  const dnesN = denNomer(dnes) ?? 0;
  const neplateni = rows.filter(isUnpaidInvoice);
  const dalgove: Dalg[] = neplateni.flatMap((f) => {
    const ostatak = invoiceOutstanding(f, paid);
    if (ostatak <= 0) return [];
    const d = denNomer(f.due_date);
    const kasni = d === null ? 0 : Math.max(0, dnesN - d);
    /* Отбелязана ръчно като просрочена, но без минал падеж: пак е закъсняла. */
    return [{ f, ostatak, kasni: f.status === "overdue" ? Math.max(1, kasni) : kasni }];
  });
  const obshto = sbor(dalgove, (d) => d.ostatak);
  const kofi = GRANICI.map((g) => {
    const v = dalgove.filter((d) => d.kasni >= g.ot && d.kasni <= g.do);
    return { ime: g.ime, stoinost: sbor(v, (d) => d.ostatak), pod: v.length ? broi(v.length, "фактура", "фактури") : "нищо", href: g.href, n: v.length };
  });
  const bezPadezh = dalgove.filter((d) => !d.f.due_date && d.kasni === 0).length;
  const pokriti = neplateni.length - dalgove.length;
  const kasneli = dalgove.filter((d) => d.kasni > 0);
  const klyuch = (f: Faktura) => f.contact_id ?? (f.client_name || f.client_email || "").trim().toLowerCase();

  const poKlient = new Map<string, Dalg[]>();
  for (const d of dalgove) poKlient.set(klyuch(d.f), [...(poKlient.get(klyuch(d.f)) ?? []), d]);
  const klienti = [...poKlient.values()]
    .map((v) => ({
      ime: v.find((d) => d.f.client_name)?.f.client_name || v[0].f.client_email || "без име",
      dalzhi: sbor(v, (d) => d.ostatak),
      kasni: Math.max(...v.map((d) => d.kasni)),
      broi: v.length,
      contact: v[0].f.contact_id,
    }))
    .sort((a, b) => b.dalzhi - a.dalzhi || b.kasni - a.kasni);
  const parvi = klienti[0];
  const stari = kofi[3];

  return {
    obshto,
    davnost: {
      zaglavie: stari.stoinost > 0
        ? `${evro(stari.stoinost)} закъсняват с повече от 30 дни`
        : kasneli.length
          ? `${evro(sbor(kasneli, (d) => d.ostatak))} са с минал падеж`
          : obshto > 0
            ? `${evro(obshto)} чакат плащане, всичко е в срок`
            : "Никой не дължи по фактура",
      pod: [
        obshto > 0 ? `По ${broi(dalgove.length, "фактура", "фактури")}, според дните след падежа. Проформите и кредитните известия не влизат.` : "",
        bezPadezh ? `${broi(bezPadezh, "е", "са")} без записан падеж и ${bezPadezh === 1 ? "стои" : "стоят"} „в срок“.` : "",
        pokriti ? `${broi(pokriti, "фактура е покрита", "фактури са покрити")} с плащания, но още не ${pokriti === 1 ? "е отбелязана" : "са отбелязани"} „Платена“.` : "",
      ].filter(Boolean).join(" "),
      kofi: kofi.map(({ ime, stoinost, pod, href }) => ({ ime, stoinost, pod, href })),
      tablica: { kolony: ["Закъснение", "Фактури", "Дължимо"], redove: [...kofi.map((k) => [k.ime, k.n, evro(k.stoinost, 2)]), ["Общо", dalgove.length, evro(obshto, 2)]] },
    },
    dlazhnitsi: {
      zaglavie: !parvi ? "Няма длъжници" : klienti.length === 1 ? `Дължи само ${parvi.ime}: ${evro(parvi.dalzhi)}` : `Най-много дължи ${parvi.ime}: ${evro(parvi.dalzhi)}`,
      pod: klienti.length > 1 ? `${procent(dyal(parvi.dalzhi, obshto), 0)} от всичко неплатено. Натисни реда за картона.` : "Натисни реда за картона.",
      lenti: klienti.slice(0, 40).map((k) => ({
        ime: k.ime,
        pod: k.kasni > 0 ? `закъснява ${dni(k.kasni)}` : "в срок",
        stoinost: k.dalzhi,
        cvyat: k.kasni > 30 ? "var(--viz-trevoga)" : "var(--viz-neutral)",
        href: k.contact ? `/admin/clients/${k.contact}` : link("review"),
      })),
      tablica: { kolony: ["Клиент", "Фактури", "Най-дълго закъснение", "Дължи"], redove: klienti.map((k) => [k.ime, k.broi, k.kasni > 0 ? dni(k.kasni) : "в срок", evro(k.dalzhi, 2)]) },
    },
  };
}
