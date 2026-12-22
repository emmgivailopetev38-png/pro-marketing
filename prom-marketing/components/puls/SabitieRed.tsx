import type { CSSProperties } from "react";
import { PULS_TEMA_INFO, type PulsSabitie } from "@/lib/puls/types";
import { chasOt } from "./vreme";

/** Един ред от лентата. С `razganato` е разгъваем; без него е просто бутон към събитието. */
export function SabitieRed({ s, nov, razganato, demo, onClick }: { s: PulsSabitie; nov?: boolean; razganato?: boolean; demo?: boolean; onClick: () => void }) {
  const t = PULS_TEMA_INFO[s.tema];
  const vanshen = s.url?.startsWith("http");
  return (
    <li id={razganato === undefined ? undefined : `puls-${s.id}`} className="puls-red" data-nov={nov || undefined} data-neprocheteno={!s.procheteno_at || undefined} data-razganat={razganato || undefined} style={{ "--tema": t.cviat } as CSSProperties}>
      <div className="puls-red-vatre">
        <button type="button" className="puls-red-buton" aria-expanded={razganato} onClick={onClick}>
          <span className="puls-znak" aria-hidden="true">{t.emoji}</span>
          <span className="puls-red-tekst">
            <span className="puls-red-gore">
              <span className="puls-red-tema">{t.ime}</span>
              {s.vazhnost === "vazhno" && <span className="puls-vazhno">Важно</span>}
              <time dateTime={s.created_at}>{chasOt(s.created_at)}</time>
            </span>
            <span className="puls-red-zaglavie">
              {!s.procheteno_at && <span className="puls-tochka"><span className="puls-skrit">Непрочетено: </span></span>}
              {s.zaglavie}
            </span>
            {s.tekst && <span className="puls-red-opis">{s.tekst}</span>}
          </span>
        </button>
        {razganato && s.url && (
          <div className="puls-red-otvori">
            {demo
              ? <p>В истинското приложение бутонът „Отвори“ отваря картона.</p>
              : <a className="puls-buton" href={s.url} {...(vanshen ? { target: "_blank", rel: "noopener noreferrer" } : {})}>Отвори</a>}
          </div>
        )}
      </div>
    </li>
  );
}
