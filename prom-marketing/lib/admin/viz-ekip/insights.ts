/** „Оптимизация“ → къде гори (област × приоритет) и дали препоръките се затварят. */
import type { InsightRow } from "@/lib/crm/types";
import { broi, chislo } from "@/lib/viz/format";
import { poSedmici, type Grafika } from "./obshto";

const PRIORITETI = ["high", "medium", "low"] as const;
export const PRIORITET_IME = ["Висок", "Среден", "Нисък"];

type Red = Pick<InsightRow, "category" | "severity" | "status" | "created_at" | "resolved_at">;

const otvorena = (r: Pick<Red, "status">) => r.status === "new" || r.status === "in_progress";

export function kade(rows: Red[], imena: Record<string, string>) {
  const po = new Map<string, number[]>();
  for (const r of rows.filter(otvorena)) {
    const red = po.get(r.category) ?? [0, 0, 0];
    const i = PRIORITETI.indexOf(r.severity as (typeof PRIORITETI)[number]);
    red[i < 0 ? 2 : i] += 1;
    po.set(r.category, red);
  }
  const sbor = (a: number[]) => a[0] + a[1] + a[2];
  const s = [...po.entries()].sort((a, b) => b[1][0] - a[1][0] || sbor(b[1]) - sbor(a[1]));
  const ime = (k: string) => imena[k] ?? k;
  const parvi = s[0];
  const zaglavie = parvi
    ? parvi[1][0]
      ? `Най-спешно е в „${ime(parvi[0])}“: ${chislo(parvi[1][0])} с висок приоритет от ${broi(sbor(parvi[1]), "отворена", "отворени")}`
      : `Най-много чакат в „${ime(parvi[0])}“: ${broi(sbor(parvi[1]), "отворена", "отворени")}`
    : "Няма отворени препоръки";
  const out: Grafika & { redove: string[]; stoinosti: number[][] } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    redove: s.map(([k]) => ime(k)),
    stoinosti: s.map(([, v]) => v),
    tablica: { kolony: ["Област", ...PRIORITET_IME], redove: s.map(([k, v]) => [ime(k), ...v]) },
    prazno: parvi ? null : "Няма отворени препоръки за показване.",
  };
  return out;
}

/** Нови срещу приключени по седмици; приключена = готова или отхвърлена (`resolved_at`). */
export function temp(rows: Array<Pick<Red, "created_at" | "resolved_at">>, now: Date) {
  const s = poSedmici(rows, now);
  const novi = s.reduce((a, r) => a + r.novi, 0);
  const gotovi = s.reduce((a, r) => a + r.priklyucheni, 0);
  const zaglavie = `За 8 седмици: ${broi(novi, "нова", "нови")}, ${broi(gotovi, "приключена", "приключени")}`;
  const stalbove = s.map((r) => ({ ime: r.ime, kratko: r.kratko, stoinosti: [r.novi, r.priklyucheni] }));
  const out: Grafika & { stalbove: typeof stalbove } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    stalbove,
    tablica: { kolony: ["Седмица от", "Нови", "Приключени"], redove: s.map((r) => [r.kratko, r.novi, r.priklyucheni]) },
    prazno: novi + gotovi ? null : "Няма нови и приключени препоръки в последните 8 седмици.",
  };
  return out;
}
