import type { FollowupState } from "@/lib/contacts/followup";
import type { ContactRow } from "@/lib/contacts/types";
import { broi, dataKratka, denNomer, denOtNomer, dni, preDni } from "@/lib/viz/format";
import { denSData, imeNa, kadeEMaks, suma, type Tablica } from "./obshto";

export type ProsledenRed = Pick<ContactRow, "full_name" | "company" | "next_followup_at"> & { state: FollowupState };

const KOFI = [
  { ime: "1–3 дни", do: 3 },
  { ime: "4–7 дни", do: 7 },
  { ime: "8–30 дни", do: 30 },
  { ime: "над 30 дни", do: Infinity },
];

/** Просрочените обещани обаждания по давност. Просрочен е този, който и списъкът долу брои за просрочен. */
export function prosrocheni(rows: readonly ProsledenRed[], dnes: number) {
  const vs = rows
    .filter((r) => r.state === "overdue")
    .flatMap((r) => {
      const d = denNomer(r.next_followup_at);
      return d === null ? [] : [{ ime: imeNa(r), dni: Math.max(1, dnes - d), den: d }];
    })
    .sort((a, b) => b.dni - a.dni);
  const kofi = KOFI.map((k, i) => ({ ime: k.ime, stoinost: vs.filter((v) => v.dni <= k.do && v.dni > (KOFI[i - 1]?.do ?? 0)).length }));
  const zaglavie = vs.length
    ? `${broi(vs.length, "обещано обаждане закъснява", "обещани обаждания закъсняват")}, най-старото с ${dni(vs[0].dni)}`
    : "Няма закъснели обаждания";
  const tablica: Tablica = { kolony: ["Човек", "Обещано за", "Закъснява"], redove: vs.slice(0, 40).map((v) => [v.ime, dataKratka(denOtNomer(v.den)), dni(v.dni)]) };
  return { kofi, zaglavie, broi: vs.length, naiStar: vs[0] ?? null, tablica };
}

/** Обещаните обаждания от днес за следващите дни. */
export function napredPoDni(rows: readonly ProsledenRed[], dnes: number, kolko = 14) {
  const vs = rows
    .filter((r) => r.state === "due_today" || r.state === "future")
    .flatMap((r) => {
      const d = denNomer(r.next_followup_at);
      return d !== null && d >= dnes ? [{ ime: imeNa(r), den: d }] : [];
    });
  const dniTe = Array.from({ length: kolko }, (_, i) => {
    const den = dnes + i;
    const hora = vs.filter((v) => v.den === den).map((v) => v.ime);
    return { den, hora };
  });
  const broiki = dniTe.map((d) => d.hora.length);
  const obshto = suma(broiki);
  const naj = kadeEMaks(broiki);
  const poKasno = vs.length - obshto;
  const zaglavie = obshto
    ? `${broi(obshto, "обаждане", "обаждания")} за следващите ${dni(kolko)}, най-много са ${naj === 0 ? "днес" : naj === 1 ? "утре" : `на ${dataKratka(denOtNomer(dnes + naj))}`} (${broiki[naj]})`
    : `Няма обещани обаждания за следващите ${dni(kolko)}`;
  const pod = [`Днес: ${broiki[0]}.`, poKasno ? `За по-късно: ${poKasno}.` : ""].filter(Boolean).join(" ");
  return {
    stalbove: dniTe.map((d) => ({ ime: `${denSData(d.den)}, ${preDni(dnes - d.den)}`, kratko: d.den === dnes ? "днес" : dataKratka(denOtNomer(d.den)), stoinosti: [d.hora.length] })),
    zaglavie, pod, obshto, dnesBroi: broiki[0],
    tablica: {
      kolony: ["Ден", "Брой", "Хора"],
      redove: dniTe.filter((d) => d.hora.length).map((d) => [denSData(d.den), d.hora.length, d.hora.slice(0, 5).join(", ") + (d.hora.length > 5 ? ` и още ${d.hora.length - 5}` : "")]),
    } as Tablica,
  };
}
