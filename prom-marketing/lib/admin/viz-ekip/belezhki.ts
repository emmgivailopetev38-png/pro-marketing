/** „Бележки от екипа“ → смогваме ли и в коя област чакат. */
import type { SystemNote } from "@/lib/team/system-notes";
import { broi, chislo } from "@/lib/viz/format";
import { poSedmici, type Grafika } from "./obshto";

type Red = Pick<SystemNote, "area" | "status" | "created_at" | "resolved_at">;

const chaka = (n: Pick<Red, "status">) => n.status === "new" || n.status === "seen";

export function chakashti(notes: Red[], areas: ReadonlyArray<{ key: string; label: string }>) {
  const s = areas
    .map((a) => {
      const tuk = notes.filter((n) => n.area === a.key && chaka(n));
      return { ime: a.label, obshto: tuk.length, novi: tuk.filter((n) => n.status === "new").length };
    })
    .filter((a) => a.obshto > 0)
    .sort((a, b) => b.obshto - a.obshto);
  const obshto = s.reduce((a, r) => a + r.obshto, 0);
  const novi = s.reduce((a, r) => a + r.novi, 0);
  const zaglavie = obshto
    ? `${broi(obshto, "бележка чака", "бележки чакат")} решение, ${chislo(novi)} още непогледнати`
    : "Няма чакащи бележки";
  const lenti = s.map((r) => ({
    ime: r.ime,
    stoinost: r.obshto,
    vtora: r.novi ? broi(r.novi, "нова", "нови") : "видени",
    href: "#spisak",
  }));
  const out: Grafika & { lenti: typeof lenti } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    lenti,
    tablica: { kolony: ["Област", "Чакат", "От тях нови"], redove: s.map((r) => [r.ime, r.obshto, r.novi]) },
    prazno: obshto ? null : "Всичко е прегледано и решено.",
  };
  return out;
}

export function temp(notes: Array<Pick<Red, "created_at" | "resolved_at">>, now: Date) {
  const s = poSedmici(notes, now);
  const novi = s.reduce((a, r) => a + r.novi, 0);
  const gotovi = s.reduce((a, r) => a + r.priklyucheni, 0);
  const zaglavie = `За 8 седмици: ${broi(novi, "получена", "получени")}, ${broi(gotovi, "приключена", "приключени")}`;
  const stalbove = s.map((r) => ({ ime: r.ime, kratko: r.kratko, stoinosti: [r.novi, r.priklyucheni] }));
  const out: Grafika & { stalbove: typeof stalbove } = {
    zaglavie,
    izvod: `${zaglavie}.`,
    stalbove,
    tablica: { kolony: ["Седмица от", "Получени", "Приключени"], redove: s.map((r) => [r.kratko, r.novi, r.priklyucheni]) },
    prazno: novi + gotovi ? null : "Няма получени и приключени бележки в последните 8 седмици.",
  };
  return out;
}
