/**
 * Какво СЪРВЪРЪТ приема от кого (30.11.2026, след ревизията — С3). Бутоните са
 * скрити по ролята, но ID-тата на server actions-ите са в публичния JS, затова
 * всяко пишещо действие в /ekip проверява и тук. Какво се вижда — не се променя.
 *
 * - Ивайло (owner) — всичко.
 * - Консултантът (org konsultant, Стефчо) — само гледа: нищо пишещо в CRM-а.
 * - „Напомняне“ (Росенка) — само изходите на напомнянията.
 * - Останалите — по ролята, както са бутоните в UI-а (+ модулът, където го има).
 */
import { canSee } from "./roles";
import { isKonsultant, type TeamMember, type TeamModule } from "./types";

export type EkipDeistvie =
  /** ekipAction — изходите на обажданията и „Записах среща“ (опашката, лийдовете) */
  | "zvanene"
  /** изходът на среща: Затворена / Оферта / DQ / Не се яви / Отменена от мен */
  | "izhod_sreshta"
  /** „🕐 Премести“ */
  | "premesti"
  /** „Изпратих“ / „❌ Отказа срещата“ / 🎥 линкът от записа */
  | "sreshta"
  /** „🧠 Поискай анализ“ в /ekip/razgovori */
  | "analiz"
  /** изходите в /ekip/napomnyaniya */
  | "napomnyane"
  /** „🔥 Затоплящи материали“ — добавя линк (07.12.2026) */
  | "zatoplyane"
  /** „🔥 Затоплящи материали“ — скрива линк: само мениджърът и Ивайло */
  | "zatoplyane_skrii"
  /** „🎥 Оперативки“ — добавя, поправя и скрива запис (11.12.2026): само мениджърът и Ивайло */
  | "operativki"
  /** „Отчет EOD“ — записва дневния отчет (11.12.2026): своя — сетърът и клоузърът; на всеки — мениджърът */
  | "otchet"
  /** „➕ Нов лийд“ на ръка (11.12.2026): сетърът, клоузърът и мениджърът; не консултантът и не „напомняне“ */
  | "nov_liid"
  /** „📝 Договори“ (24.12.2026): който има модула. Чий е договорът се проверява в lib/dogovori/dostap.ts */
  | "dogovori";

export type Kto = { kind: "owner" } | { kind: "member"; member: Pick<TeamMember, "role" | "permissions" | "org"> };

const ROLI: Record<Exclude<EkipDeistvie, "napomnyane" | "analiz" | "dogovori">, readonly string[]> = {
  zvanene: ["setter", "sales", "manager"],
  izhod_sreshta: ["setter", "sales", "manager"],
  premesti: ["setter", "sales", "manager"],
  sreshta: ["setter", "sales", "manager"],
  zatoplyane: ["setter", "sales", "manager"],
  zatoplyane_skrii: ["manager"],
  operativki: ["manager"],
  otchet: ["setter", "sales", "manager"],
  nov_liid: ["setter", "sales", "manager"],
};

const MODUL: Partial<Record<EkipDeistvie, TeamModule>> = {
  analiz: "razgovori",
  napomnyane: "napomnyaniya",
  dogovori: "dogovori",
};

/** Действия, за които освен ролята трябва и модулът (мениджър с изключени „Оперативки“ не пише там). */
const I_MODUL: Partial<Record<EkipDeistvie, TeamModule>> = {
  operativki: "operativki",
  otchet: "otchet",
};

/** null = може; иначе — грешката на български за екрана. */
export function pravoNa(kto: Kto, d: EkipDeistvie): string | null {
  if (kto.kind === "owner") return null;
  const m = kto.member;
  if (isKonsultant(m)) return "Профилът ти е само за преглед — това действие го прави екипът.";
  if (m.role === "napomnyane") return d === "napomnyane" ? null : "Профилът ти е само за напомнянията за уебинара.";
  const modul = MODUL[d];
  if (modul) return canSee(m, modul) ? null : "Нямаш достъп до това действие.";
  const roli = ROLI[d as keyof typeof ROLI];
  const iModul = I_MODUL[d];
  if (iModul && !canSee(m, iModul)) return "Нямаш достъп до това действие.";
  if (roli.includes(m.role)) return null;
  // Профил с включена опашка / лийдове / продажби (отметка в /admin/ekip) — звъни, пише срещи
  // и праща затоплящи материали (затова може и да добави линк към тях).
  if ((d === "zvanene" || d === "sreshta" || d === "zatoplyane") && (["zvanene", "liidove", "prodazhbi"] as const).some((x) => canSee(m, x))) return null;
  return "Нямаш права за това действие.";
}

/**
 * Ролята „napomnyane“ (Росенка) — затворена за ВСЯКО действие в /ekip освен
 * изходите на напомнянията (01.12.2026, прегледът на достъпа). Действията, които
 * нямат своя проверка по модул (оферти, проекти, задачи, съобщения, бележки,
 * продажби, студени), я викат първа. За другите роли нищо не се променя.
 */
export function eSamoNapomnyane(kto: { kind: "owner" } | { kind: "member"; member: Pick<TeamMember, "role"> } | null | undefined): boolean {
  return !!kto && kto.kind === "member" && kto.member.role === "napomnyane";
}

/** Кой решава какво вижда клиентът от нишката на картона си: Ивайло, изпълнението и маркетингът (26.12.2026). */
export function mozheKlientskiSaobshtenia(kto: { kind: "owner" } | { kind: "member"; member: Pick<TeamMember, "role"> }): boolean {
  return kto.kind === "owner" || kto.member.role === "delivery" || kto.member.role === "marketing";
}

/** Кой показва задача на клиента в портала му: Ивайло и изпълнението (26.12.2026). */
export function mozheKlientskiZadachi(kto: { kind: "owner" } | { kind: "member"; member: Pick<TeamMember, "role"> }): boolean {
  return kto.kind === "owner" || kto.member.role === "delivery";
}

/** Кой променя задача: изпълнителят ѝ, човекът на проекта, изпълнението и Ивайло (26.12.2026). */
export function mozheZadacha(
  kto: { kind: "owner" } | { kind: "member"; member: Pick<TeamMember, "id" | "role"> },
  t: { assignee_id: string | null; project_owner_id: string | null }
): boolean {
  if (kto.kind === "owner" || kto.member.role === "delivery") return true;
  return t.assignee_id === kto.member.id || t.project_owner_id === kto.member.id;
}
