import type { OfferRow } from "@/lib/crm/types";
import { broi, dataKratka, denNomer, dni, evro } from "@/lib/viz/format";
import { imeNa, pari, suma, type Tablica } from "./obshto";

export type OfertaRed = Pick<OfferRow, "id" | "contact_id" | "title" | "status" | "amount_gross" | "sent_at" | "created_at" | "valid_until">;
type Hora = ReadonlyMap<string, { full_name: string | null; company: string | null; email: string | null }>;

/** Оферта без отговор над толкова дни иска обаждане. */
export const PRAG_OFERTA = 7;

const STATUSI = [
  { kluch: "draft", ime: "Чернова" },
  { kluch: "sent", ime: "Изпратена" },
  { kluch: "viewed", ime: "Видяна" },
  { kluch: "accepted", ime: "Приета" },
  { kluch: "rejected", ime: "Отказана" },
  { kluch: "expired", ime: "Изтекла" },
] as const;

const eOtvorena = (o: Pick<OfertaRed, "status">) => o.status === "sent" || o.status === "viewed";

/** Къде са офертите сега: по статус, с брой и сума. */
export function lentaOferti(rows: readonly OfertaRed[]) {
  const vs = STATUSI.map((s) => {
    const r = rows.filter((o) => o.status === s.kluch);
    return { ...s, broi: r.length, suma: suma(r.map((o) => pari(o.amount_gross))) };
  });
  const [, izpr, vid, pr, otk, izt] = vs;
  const otv = { broi: izpr.broi + vid.broi, suma: izpr.suma + vid.suma };
  const zaglavie = !rows.length
    ? "Още няма оферти"
    : otv.broi
      ? `${broi(otv.broi, "оферта", "оферти")} за ${evro(otv.suma)} ${otv.broi === 1 ? "чака" : "чакат"} отговор`
      : pr.broi
        ? `${broi(pr.broi, "приета оферта", "приети оферти")} за ${evro(pr.suma)}, никоя не чака отговор`
        : "Никоя оферта не чака отговор";
  const zatvoreni = [otk.broi ? `Отказани: ${otk.broi}.` : "", izt.broi ? `Изтекли: ${izt.broi}.` : ""].filter(Boolean).join(" ");
  return {
    etapi: vs.slice(0, 4).map((s) => ({ kluch: s.kluch as string, ime: s.ime, broi: s.broi, suma: s.broi ? s.suma : null, pod: "няма", href: "#oferti-spisak" })),
    zaglavie,
    pod: `Къде е всяка оферта в момента. ${zatvoreni}`.trim(),
    tablica: { kolony: ["Статус", "Оферти", "Сума"], redove: vs.map((s) => [s.ime, s.broi, evro(s.suma)]) } as Tablica,
  };
}

/** Отворените оферти по дни чакане, най-старите първи. */
export function chakashtiOferti(rows: readonly OfertaRed[], hora: Hora, dnes: number, maks = 5) {
  const vs = rows
    .filter(eOtvorena)
    .map((o) => {
      const krai = denNomer(o.valid_until);
      return {
        o,
        dni: Math.max(0, dnes - (denNomer(o.sent_at ?? o.created_at) ?? dnes)),
        ime: o.contact_id && hora.has(o.contact_id) ? imeNa(hora.get(o.contact_id)) : o.title,
        iztekla: krai !== null && krai < dnes,
      };
    })
    .sort((a, b) => b.dni - a.dni || pari(b.o.amount_gross) - pari(a.o.amount_gross));
  const nad = vs.filter((v) => v.dni > PRAG_OFERTA).length;
  const zaglavie = !vs.length
    ? "Няма оферта, която чака отговор"
    : nad
      ? `${broi(nad, "оферта чака", "оферти чакат")} над ${dni(PRAG_OFERTA)}, най-дълго ${vs[0].ime}: ${dni(vs[0].dni)}`
      : vs[0].dni === 0 ? "Всички чакащи оферти са пратени днес" : `Най-дълго чака ${vs[0].ime}: ${dni(vs[0].dni)}`;
  return {
    zaglavie, nad, broi: vs.length,
    lenti: vs.slice(0, maks).map((v) => ({
      ime: v.ime,
      pod: v.iztekla ? "срокът ѝ мина" : v.o.status === "viewed" ? "видяна" : "изпратена",
      stoinost: v.dni,
      vtora: evro(pari(v.o.amount_gross)),
      href: v.o.contact_id ? `/admin/clients/${v.o.contact_id}` : "#oferti-spisak",
      cvyat: v.dni > PRAG_OFERTA ? "var(--viz-trevoga)" : "var(--viz-neutral)",
    })),
    pod: vs.length > maks ? `Дни от изпращането. Показани са ${maks} от ${vs.length}.` : "Дни от изпращането.",
    tablica: { kolony: ["Клиент", "Чака", "Сума", "Важи до"], redove: vs.slice(0, 40).map((v) => [v.ime, dni(v.dni), evro(pari(v.o.amount_gross)), v.o.valid_until ? dataKratka(v.o.valid_until) : "няма"]) } as Tablica,
  };
}
