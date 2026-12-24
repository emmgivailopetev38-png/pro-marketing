import type { ProspectStats } from "@/lib/team/prospects";
import { broi, dyal, procent } from "@/lib/viz/format";
import { suma } from "./obshto";

export type NaChovek = { id: string; name: string; open: number; overdue: number; done: number };

type ZadachaChiya = { assignee_id: string | null; project_id: string | null; assignee_name?: string | null };

/**
 * При кого се брои задачата: изрично дадена, иначе отговорникът на проекта, иначе Ивайло.
 * Същото правило като openTaskCounts (/admin/ekip), за да излиза едно и също число на двете страници.
 * Отговорникът на проекта идва по име, вече намерен от loadAllTasks, затова няма нова заявка.
 * null = човек извън подадените (неактивен) или две еднакви имена.
 */
export function chiyaZadacha(hora: readonly { id: string; full_name: string }[]): (r: ZadachaChiya) => string | null {
  const poIme = new Map<string, string | null>();
  for (const h of hora) poIme.set(h.full_name, poIme.has(h.full_name) ? null : h.id);
  return (r) => {
    if (r.assignee_id) return r.assignee_id;
    if (!r.project_id || r.assignee_name === "Ивайло") return "owner";
    return poIme.get(r.assignee_name ?? "") ?? null;
  };
}

/** Отворените задачи по човек. Първият ред („всички“) е сборът и не се рисува като човек. */
export function zadachiPoHora(perPerson: readonly NaChovek[]) {
  const vsichki = perPerson.find((p) => p.id === "");
  const hora = perPerson.filter((p) => p.id !== "" && (p.open > 0 || p.done > 0)).sort((a, b) => b.open - a.open || b.overdue - a.overdue);
  const open = vsichki?.open ?? 0, overdue = vsichki?.overdue ?? 0;
  const kasnyat = [...hora].sort((a, b) => b.overdue - a.overdue)[0];
  /* Задачите на човек извън списъка: без този ред лентите не биха стигали до сбора в заглавието. */
  const ostanali = (k: "open" | "overdue" | "done") => Math.max(0, (vsichki?.[k] ?? 0) - suma(hora.map((p) => p[k])));
  const drugi = { open: ostanali("open"), overdue: ostanali("overdue"), done: ostanali("done") };
  const vSrok = (kasni: number) => (kasni ? `${kasni} ${kasni === 1 ? "закъснява" : "закъсняват"}` : "в срок");
  return {
    zaglavie: !open
      ? "Няма отворени задачи"
      : overdue
        ? `${overdue} от ${broi(open, "отворена задача", "отворени задачи")} ${overdue === 1 ? "закъснява" : "закъсняват"}${kasnyat?.overdue && kasnyat.overdue >= drugi.overdue ? `, най-много при ${kasnyat.name} (${kasnyat.overdue})` : ""}`
        : `${broi(open, "отворена задача", "отворени задачи")}, никоя не закъснява`,
    pod: "Отворени по човек. Натисни име и долу остават само неговите.",
    lenti: [
      ...hora.map((p) => ({
        ime: p.name,
        stoinost: p.open,
        vtora: vSrok(p.overdue),
        href: `/admin/zadachi?who=${p.id}`,
        cvyat: "var(--viz-voda)",
      })),
      ...(drugi.open ? [{ ime: "Други", pod: "хора без активен вход", stoinost: drugi.open, vtora: vSrok(drugi.overdue), cvyat: "var(--viz-neutral)" }] : []),
    ],
    tablica: { kolony: ["Човек", "Отворени", "Закъсняват", "Готови за 14 дни"], redove: [...hora.map((p) => [p.name, p.open, p.overdue, p.done]), ...(drugi.open || drugi.done ? [["Други", drugi.open, drugi.overdue, drugi.done]] : [])] },
  };
}

/** Пътят на студените фирми до картон и къде има още свободни. */
export function studeni(s: Pick<ProspectStats, "total" | "withPhone" | "byStatus" | "byCity" | "byMember">) {
  const razdadeni = suma(s.byMember.map((m) => m.assigned));
  const kartoni = s.byStatus.converted ?? 0;
  const svobodni = Math.max(0, s.total - razdadeni);
  const gradove = [...s.byCity].filter((c) => c.free > 0).sort((a, b) => b.free - a.free);
  const etapi = [
    { kluch: "vsichki", ime: "Всички", broi: s.total, href: "/admin/studeni" },
    { kluch: "telefon", ime: "С телефон", broi: s.withPhone },
    { kluch: "razdadeni", ime: "Раздадени", broi: razdadeni },
    { kluch: "karton", ime: "Станаха картон", broi: kartoni, href: "/admin/studeni?status=converted" },
  ];
  return {
    etapi: etapi.map((e, i) => ({ ...e, pod: i ? `${procent(dyal(e.broi, s.total), e.broi && dyal(e.broi, s.total) < 10 ? 1 : 0)} от всички` : undefined })),
    zaglavie: svobodni ? `${broi(svobodni, "фирма още не е дадена", "фирми още не са дадени")} на никого` : `Всичките ${broi(s.total, "фирма е раздадена", "фирми са раздадени")}`,
    pod: `${broi(kartoni, "фирма стана", "фирми станаха")} картон в CRM-а.`,
    svobodni,
    tablica: { kolony: ["Стъпка", "Фирми"], redove: etapi.map((e) => [e.ime, e.broi]) },
    gradove: {
      zaglavie: gradove.length ? `Най-много свободни има в ${gradove[0].city}: ${gradove[0].free}` : "Няма свободни фирми по градове",
      pod: "Свободни фирми по град. Натисни град и таблицата долу показва само него.",
      lenti: gradove.slice(0, 5).map((c) => ({ ime: c.city, stoinost: c.free, vtora: `от ${c.total}`, href: `/admin/studeni?city=${encodeURIComponent(c.city)}` })),
    },
  };
}
