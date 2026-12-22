import { Panel3D } from "@/components/scena3d/Glava3D";
import type { Vid3D } from "@/components/scena3d/Scena3D";
import { ModelPage, type SekciaModel } from "./ModelPage";

/* 22.12.2026 — страницата е сървърна само заради 3D макетите: рисуват се в HTML-а,
   а клиентският ModelPage ги получава готови и не ги носи в своя JS. */
const VID: Record<SekciaModel, Vid3D> = {
  geroy: "softuer",
  vrazki: "integracii",
  sloeve: "niva",
  yadro: "crm",
  dobavki: "podarak",
  sistema: "protses",
  paketi: "klienti",
  vnedryavane: "spisak",
  templeyti: "sadarjanie",
  logika: "filtar",
  plan: "marketing",
  imena: "narachnik",
};

export default function Page() {
  const sceni = Object.fromEntries(
    (Object.keys(VID) as SekciaModel[]).map((k) => [k, <Panel3D key={k} vid={VID[k]} ton="tamno" />]),
  ) as Record<SekciaModel, React.ReactNode>;
  return <ModelPage sceni={sceni} />;
}
