/** „Кандидати · Играта“ → кой продава най-добре (среден резултат). */
import { broi, chislo } from "@/lib/viz/format";
import type { Grafika } from "./obshto";

export interface Kandidat {
  id: string;
  display_name: string | null;
  progress: { avg_score: number | null; best_score: number | null; missions_completed: number | null } | null;
}

export function klasatsia(candidates: Kandidat[], kolko = 5) {
  const s = candidates
    .flatMap((c) =>
      c.progress?.avg_score == null
        ? []
        : [{ id: c.id, ime: c.display_name || "Без име", sreden: Math.round(c.progress.avg_score), nay: c.progress.best_score, misii: c.progress.missions_completed ?? 0 }]
    )
    .sort((a, b) => b.sreden - a.sreden || b.misii - a.misii);
  const gore = s.slice(0, kolko);
  const zaglavie = gore[0]
    ? `Най-силен кандидат: ${gore[0].ime}, среден резултат ${chislo(gore[0].sreden)}`
    : "Още никой кандидат няма резултат";
  const lenti = gore.map((r) => ({
    ime: r.ime,
    pod: broi(r.misii, "мисия", "мисии"),
    stoinost: r.sreden,
    vtora: r.nay == null ? "" : `най-добър ${chislo(r.nay)}`,
    href: `/admin/igra/${r.id}`,
  }));
  const out: Grafika & { lenti: typeof lenti; sRezultat: number; bezRezultat: number } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    lenti,
    sRezultat: s.length,
    bezRezultat: candidates.length - s.length,
    tablica: { kolony: ["Кандидат", "Среден", "Най-добър", "Мисии"], redove: s.map((r) => [r.ime, r.sreden, r.nay ?? "няма", r.misii]) },
    prazno: s.length ? null : "Още никой кандидат няма изиграна мисия с резултат.",
  };
  return out;
}
