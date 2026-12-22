import type { CSSProperties } from "react";
import { ExternalLink } from "lucide-react";
import { PULS_TEMA_INFO, type PulsDnes, type PulsOblast, type PulsTema } from "@/lib/puls/types";
import { chasOt, denEtiket } from "./vreme";

const SASTOYANIE: Record<PulsOblast["sastoyanie"], string> = { ok: "Наред", vnimanie: "Виж го", problem: "Проблем", nyama: "Няма данни" };

function obobshti(o: PulsOblast[]): string {
  const problem = o.filter((x) => x.sastoyanie === "problem").length;
  const vnimanie = o.filter((x) => x.sastoyanie === "vnimanie").length;
  const nyama = o.filter((x) => x.sastoyanie === "nyama").length;
  if (o.length > 0 && nyama === o.length) return "Още няма данни от нито една област.";
  const chasti = [problem && `${problem} с проблем`, vnimanie && `${vnimanie} за преглед`, nyama && `${nyama} без данни`].filter(Boolean);
  return chasti.length ? `${o.length} области: ${chasti.join(", ")}, останалото е наред.` : "Всичко е наред.";
}

export function EkranBiznes({ demo, dnes, sega, kamTema, saobshti }: { demo: boolean; dnes: PulsDnes; sega: string; kamTema: (t: PulsTema) => void; saobshti: (t: string) => void }) {
  return (
    <>
      <header className="puls-glava"><div><h1>Целият бизнес</h1><p>{obobshti(dnes.oblasti)}</p></div></header>
      <ul className="puls-oblasti">
        {dnes.oblasti.map((o) => {
          const t = PULS_TEMA_INFO[o.tema];
          const crm = <>Отвори в CRM<ExternalLink aria-hidden="true" /></>;
          return (
            <li key={o.tema} className="puls-oblast" data-s={o.sastoyanie} style={{ "--tema": t.cviat } as CSSProperties}>
              <button type="button" className="puls-oblast-buton" onClick={() => kamTema(o.tema)}>
                <span className="puls-oblast-gore">
                  <span className="puls-znak" aria-hidden="true">{t.emoji}</span>
                  <span className="puls-oblast-ime">{t.ime}</span>
                  <span className="puls-sastoyanie">{SASTOYANIE[o.sastoyanie]}</span>
                </span>
                <span className="puls-oblast-chislo">{o.red}</span>
                <span className="puls-oblast-posledno">
                  {o.posledno ? <>{denEtiket(o.posledno.created_at, sega)} {chasOt(o.posledno.created_at)}: {o.posledno.zaglavie}</> : "Още няма събития"}
                </span>
              </button>
              <div className="puls-oblast-dolu">
                {o.neprocheteni > 0 ? <span className="puls-novi">{o.neprocheteni} {o.neprocheteni === 1 ? "непрочетено" : "непрочетени"}</span> : <span />}
                {demo
                  ? <button type="button" onClick={() => saobshti("В истинското приложение отваря CRM-а на фирмата.")}>{crm}</button>
                  : <a href={t.crmUrl}>{crm}</a>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
