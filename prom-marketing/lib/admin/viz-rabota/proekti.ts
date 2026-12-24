import { izvodSrokove, type VremeLenta } from "@/components/admin/viz/VremeLiniya";
import type { ProjectRow, ProjectTaskRow } from "@/lib/crm/types";
import { dataKratka, denNomer, denOtNomer } from "@/lib/viz/format";
import { imeNa, type Tablica } from "./obshto";

type Proekt = Pick<ProjectRow, "id" | "contact_id" | "title" | "status" | "started_at" | "due_date" | "created_at">;
type Zadacha = Pick<ProjectTaskRow, "project_id" | "status">;
type Hora = ReadonlyMap<string, { full_name: string | null; company: string | null; email: string | null }>;

const AKTIVNI = new Set(["planned", "in_progress", "waiting_client"]);

/** Активните проекти около „днес“: закъснелите и най-близките до срок са първи. */
export function proektiPoSrok(projects: readonly Proekt[], tasks: readonly Zadacha[], hora: Hora, dnes: number, maks = 10) {
  const broiki = new Map<string, { gotovi: number; vsichki: number }>();
  for (const t of tasks) {
    const b = broiki.get(t.project_id) ?? { gotovi: 0, vsichki: 0 };
    broiki.set(t.project_id, { gotovi: b.gotovi + (t.status === "done" ? 1 : 0), vsichki: b.vsichki + 1 });
  }
  const vsichki: (VremeLenta & { ime: string })[] = projects
    .filter((p) => AKTIVNI.has(p.status))
    .map((p) => {
      const b = broiki.get(p.id);
      const klient = p.contact_id && hora.has(p.contact_id) ? imeNa(hora.get(p.contact_id)) : "";
      return {
        ime: p.title,
        pod: [klient, b ? `${b.gotovi} от ${b.vsichki} задачи` : "", p.status === "waiting_client" ? "чака клиента" : ""].filter(Boolean).join(" · ") || undefined,
        nachalo: p.started_at ?? p.created_at,
        srok: p.due_date,
        href: `#proekt-${p.id}`,
      };
    })
    .sort((a, b) => (denNomer(a.srok) ?? Infinity) - (denNomer(b.srok) ?? Infinity) || a.ime.localeCompare(b.ime, "bg"));
  const bezSrok = vsichki.filter((l) => denNomer(l.srok) === null).length;
  const samoBezSrok = vsichki.length > 0 && bezSrok === vsichki.length;
  const dnesDen = denOtNomer(dnes);
  const pod = [
    "Лентата тръгва от началото на проекта и свършва на срока.",
    bezSrok && !samoBezSrok ? `Без срок: ${bezSrok}.` : "",
    vsichki.length > maks ? `Показани са ${maks} от ${vsichki.length}, най-близките до срок.` : "",
  ].filter(Boolean).join(" ");
  return {
    lenti: vsichki.slice(0, maks),
    zaglavie: samoBezSrok ? `${izvodSrokove(vsichki, dnesDen).split(",")[0]}, нито един няма срок` : izvodSrokove(vsichki, dnesDen),
    pod,
    tablica: {
      kolony: ["Проект", "Начало", "Срок", "Подробности"],
      redove: vsichki.map((l) => [l.ime, dataKratka(l.nachalo), l.srok ? dataKratka(l.srok) : "без срок", l.pod ?? ""]),
    } as Tablica,
  };
}
