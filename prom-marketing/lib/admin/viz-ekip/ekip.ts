/** „Хората с личен вход“ → кой получава новите лийдове и кой колко задачи носи. */
import { broi, chislo, procent } from "@/lib/viz/format";
import { parvoIme, type Grafika } from "./obshto";

export interface EkipChovek {
  id: string;
  full_name: string;
  active: boolean;
}

export interface Zadachi {
  open: number;
  overdue: number;
}

/**
 * Дяловете на ротацията: `intake` са хората, които поемат нови; останалите от
 * `pool` пазят само своите. Същата сметка като изречението в главата на страницата.
 */
export function noviLiidove(pool: EkipChovek[], intake: Array<{ id: string }>) {
  const poemat = new Set(intake.map((m) => m.id));
  const dyal = intake.length ? Math.round(100 / intake.length) : 0;
  const lenti = [...pool]
    .sort((a, b) => Number(poemat.has(b.id)) - Number(poemat.has(a.id)))
    .map((m) => ({
      ime: m.full_name,
      pod: poemat.has(m.id) ? "получава нови" : "пази само своите",
      stoinost: poemat.has(m.id) ? dyal : 0,
      href: `/ekip?as=${m.id}`,
    }));
  const parvi = pool.find((m) => poemat.has(m.id));
  const zaglavie = !parvi
    ? "Никой не получава новите лийдове"
    : intake.length === 1
      ? `Всички нови лийдове отиват при ${parvoIme(parvi.full_name)}`
      : `Новите лийдове се делят на ${broi(intake.length, "човек", "души")}, по ${procent(dyal, 0)}`;
  const out: Grafika & { lenti: typeof lenti } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    lenti,
    tablica: { kolony: ["Кой", "Дял от новите"], redove: lenti.map((l) => [l.ime, procent(l.stoinost, 0)]) },
    prazno: lenti.length ? null : "Няма активен човек с модул „Звънене“, който да поема нови лийдове.",
  };
  return out;
}

/** Отворените задачи по човек, разделени на „в срок“ и „просрочени“. */
export function natovarvane(members: EkipChovek[], counts: Map<string, Zadachi>) {
  const redove = [
    { id: "owner", ime: "Ивайло" },
    ...members.filter((m) => m.active).map((m) => ({ id: m.id, ime: m.full_name })),
  ]
    .map((r) => ({ ...r, ...(counts.get(r.id) ?? { open: 0, overdue: 0 }) }))
    .sort((a, b) => b.open - a.open || b.overdue - a.overdue);
  const obshto = redove.reduce((s, r) => s + r.open, 0);
  const kasni = redove.reduce((s, r) => s + r.overdue, 0);
  const zaglavie = !obshto
    ? "Няма отворени задачи"
    : kasni
      ? `${broi(kasni, "задача е просрочена", "задачи са просрочени")} от ${chislo(obshto)} отворени`
      : `${broi(obshto, "отворена задача", "отворени задачи")}, няма просрочени`;
  const maks = Math.max(1, ...redove.map((r) => r.open));
  const lenti = redove.map((r) => {
    const kasnyat = Math.min(r.open, Math.max(0, r.overdue));
    return {
      id: r.id,
      ime: r.ime,
      otvoreni: r.open,
      prosrocheni: kasnyat,
      vSrokProtsent: ((r.open - kasnyat) / maks) * 100,
      prosrocheniProtsent: (kasnyat / maks) * 100,
      href: `/admin/zadachi?who=${r.id}`,
    };
  });
  const out: Grafika & { lenti: typeof lenti } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    lenti,
    tablica: { kolony: ["Кой", "Отворени", "Просрочени"], redove: redove.map((r) => [r.ime, r.open, r.overdue]) },
    prazno: obshto ? null : "Никой няма отворена задача.",
  };
  return out;
}
