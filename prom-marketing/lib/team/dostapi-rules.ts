/**
 * „Кой какво вижда“ — проверката на достъпите срещу това, за което човекът е тук
 * (11.12.2026). Случаят: на 10.12 модулът „Маркетинг“ беше обявен за Ридван
 * (NR Scaled), но профилът му беше в „Консултант“ (6 модула, отметка не добавя
 * друг) — на срещата 11.12 той не го намери в менюто. Ролята обещаваше, профилът не.
 *
 * Чисти функции — без база. Задачата за CRM-а (【06:05】Системите, ЧАСТ D) им подава
 * редовете от `team_members` и така хваща разминаването, преди човекът да го каже.
 */
import { visibleModules } from "./roles";
import { isKonsultant, type TeamMember, type TeamModule } from "./types";

export type DostapRow = Pick<TeamMember, "full_name" | "role" | "permissions"> & {
  org?: string | null;
  title?: string | null;
  active?: boolean | null;
};

export interface DostapProverka {
  ime: string;
  vizhda: TeamModule[];
  preduprezhdenia: string[];
}

/** Длъжността говори за маркетинг (VSL, реклами, фунии) — „Маркетинг“ трябва да се вижда. */
function eMarketing(r: DostapRow): boolean {
  return r.role === "marketing" || /маркетинг|marketing/i.test(r.title ?? "");
}

export function proveriDostap(r: DostapRow): DostapProverka {
  const vizhda = visibleModules(r);
  const p: string[] = [];
  if (eMarketing(r) && !vizhda.includes("marketing")) {
    p.push("длъжността е маркетинг, а модулът „Маркетинг“ не се вижда");
  }
  if (isKonsultant(r) && !/консултант/i.test(r.title ?? "")) {
    p.push(`в „Консултант“ (само ${vizhda.length} модула, отметка не добавя), а длъжността е „${r.title ?? "—"}“ — така ли е решено?`);
  }
  if ((r.role === "manager" || r.role === "sales" || r.role === "setter") && !isKonsultant(r)) {
    for (const m of ["dashboard", "kalendar", "liidove"] as const) {
      if (!vizhda.includes(m)) p.push(`в екипа по продажбите е, а не вижда „${m}“ (изключено с отметка)`);
    }
  }
  return { ime: r.full_name, vizhda, preduprezhdenia: p };
}

/** Само активните — спрените не влизат изобщо. */
export function proveriDostapi(rows: DostapRow[]): DostapProverka[] {
  return rows.filter((r) => r.active !== false).map(proveriDostap);
}
