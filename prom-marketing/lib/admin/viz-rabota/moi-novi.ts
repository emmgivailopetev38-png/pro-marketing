import type { MoiNoviGroup } from "@/lib/team/moi-novi-rules";
import { broi, denNomer, dni, preDni } from "@/lib/viz/format";
import { imeNa, poDniIIztochnik, type Tablica } from "./obshto";
import { tablicaPoIztochnik } from "./liidove";

export type MoiNov = {
  group: MoiNoviGroup;
  /** Ивайло звънял ли му е вече. */
  zvanyan: boolean;
  lead: { full_name: string | null; company: string | null; email: string | null; source: string | null; created_at: string };
};

const KOFI = [
  { ime: "днес", do: 0 },
  { ime: "1–2 дни", do: 2 },
  { ime: "3–7 дни", do: 7 },
  { ime: "над 7 дни", do: Infinity },
];
const CHAKAT: ReadonlySet<MoiNoviGroup> = new Set(["eli_talked", "eli_no_answer", "not_called"]);

/** Кой още чака първото обаждане от Ивайло и от колко дни. Имащите среща и приключените не чакат. */
export function chakatParvo(vsichki: readonly MoiNov[], dnes: number) {
  const vs = vsichki
    .filter((x) => CHAKAT.has(x.group) && !x.zvanyan)
    .map((x) => ({ ime: imeNa(x.lead), group: x.group, dni: Math.max(0, dnes - (denNomer(x.lead.created_at) ?? dnes)) }))
    .sort((a, b) => b.dni - a.dni);
  const parvaGrupa = (["eli_talked", "eli_no_answer", "not_called"] as const).find((g) => vs.some((v) => v.group === g));
  return {
    broi: vs.length,
    href: parvaGrupa ? `#grupa-${parvaGrupa}` : undefined,
    zaglavie: vs.length
      ? `${broi(vs.length, "човек чака", "души чакат")} първото ти обаждане, ${vs[0].dni === 0 ? "всички са от днес" : `най-старият от ${dni(vs[0].dni)}`}`
      : "Никой не чака първо обаждане от теб",
    kofi: KOFI.map((k, i) => ({ ime: k.ime, stoinost: vs.filter((v) => v.dni <= k.do && v.dni > (i ? KOFI[i - 1].do : -1)).length })),
    tablica: { kolony: ["Човек", "Дошъл"], redove: vs.slice(0, 40).map((v) => [v.ime, preDni(v.dni)]) } as Tablica,
  };
}

/** Новите на Ивайло по ден и източник. */
export function moiPoDni(vsichki: readonly MoiNov[], dnes: number, kolko = 14) {
  const d = poDniIIztochnik(vsichki.map((x) => ({ den: denNomer(x.lead.created_at) ?? -1, source: x.lead.source })), dnes - kolko + 1, dnes);
  const naj = d.serii[0];
  return {
    ...d,
    zaglavie: d.obshto
      ? `${broi(d.obshto, "твой нов", "твои нови")} за ${dni(kolko)}${d.serii.length > 1 ? `, най-много от ${naj.ime} (${naj.broi})` : `, източник: ${naj.ime}`}`
      : `Няма нови за ${dni(kolko)}`,
    pod: `Днес: ${d.poDni[kolko - 1]}.`,
    tablica: tablicaPoIztochnik(d),
  };
}
