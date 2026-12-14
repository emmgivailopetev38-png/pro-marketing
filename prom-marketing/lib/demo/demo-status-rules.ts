/**
 * Какво е станало с едно лично демо — направено, пратено (кога, от кого, по кой канал),
 * отваряно ли е (колко дни и кога последно). Чисто — от записите в картона.
 *
 * Отварянията идват от маяка (activity_type demo_view, по един ред на ден на човек):
 * metadata.paths — всички страници за деня (от 15.12.2026), metadata.path — първата
 * (по-старите редове имат само нея).
 */
import { normalizePath, type DemoZapis } from "./registar";

export interface DemoAktRed {
  activity_type: string;
  occurred_at: string;
  created_by: string | null;
  metadata: Record<string, unknown> | null;
}

export const DEMO_KANALI = ["viber", "email", "whatsapp", "drugo"] as const;
export type DemoKanal = (typeof DEMO_KANALI)[number];
export const DEMO_KANAL_LABEL: Record<DemoKanal, string> = {
  viber: "Viber",
  email: "имейл",
  whatsapp: "WhatsApp",
  drugo: "друго",
};

export function kanalOt(v: unknown): DemoKanal {
  return (DEMO_KANALI as readonly string[]).includes(String(v)) ? (v as DemoKanal) : "drugo";
}

export interface DemoStatus {
  path: string;
  /** записано ли е вече в картона (demo_created) */
  vKartona: boolean;
  prateno: Array<{ at: string; by: string | null; kanal: DemoKanal }>;
  /** дните, в които е отварян (най-новият първи) */
  otvaryano: string[];
  posledno: string | null;
}

function vDemoto(path: string, demoPath: string): boolean {
  const p = normalizePath(path);
  return p === demoPath || p.startsWith(`${demoPath}/`);
}

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Отварянето от маяка засяга ли това демо (по пътищата за деня). */
export function viewZaDemo(meta: Record<string, unknown> | null, demoPath: string): boolean {
  if (!meta) return false;
  const paths = [...strArr(meta.paths), ...(typeof meta.path === "string" ? [meta.path] : [])];
  return paths.some((p) => vDemoto(p, demoPath));
}

export function demoStatus(z: Pick<DemoZapis, "path">, akt: readonly DemoAktRed[]): DemoStatus {
  const prateno: DemoStatus["prateno"] = [];
  const dni: Array<{ at: string }> = [];
  let vKartona = false;
  for (const a of akt) {
    const m = a.metadata ?? {};
    if (a.activity_type === "demo_created" && m.demo_path === z.path) vKartona = true;
    else if (a.activity_type === "demo_sent" && m.demo_path === z.path) prateno.push({ at: a.occurred_at, by: a.created_by, kanal: kanalOt(m.kanal) });
    else if (a.activity_type === "demo_view" && m.kind !== "otzivi" && viewZaDemo(m, z.path)) dni.push({ at: a.occurred_at });
  }
  prateno.sort((a, b) => b.at.localeCompare(a.at));
  dni.sort((a, b) => b.at.localeCompare(a.at));
  return { path: z.path, vKartona, prateno, otvaryano: dni.map((d) => d.at), posledno: dni[0]?.at ?? null };
}

/** Записът „📤 Пратих демото“ (бутонът в картона) — заглавието носи линка, ключът е demo_path. */
export function demoPratenoAkt(a: { path: string; url: string; kanal: DemoKanal; tema?: string | null; kakvo?: string | null }) {
  const belezhka = (a.kakvo ?? "").trim().slice(0, 500);
  return {
    activity_type: "demo_sent",
    title: `📤 Пратено демо (${DEMO_KANAL_LABEL[a.kanal]}): ${a.tema ? `${a.tema} · ` : ""}${a.url}`,
    body: belezhka || null,
    metadata: { demo_path: a.path, url: a.url, kanal: a.kanal, tema: a.tema ?? null },
  };
}
