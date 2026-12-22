import { CheckCheck } from "lucide-react";
import { PULS_TEMA_INFO, PULS_TEMI, type PulsOblast, type PulsSabitie } from "@/lib/puls/types";
import { SabitieRed } from "./SabitieRed";
import { poDni, type Filtar } from "./spisak";

interface Props {
  demo: boolean; sabitia: PulsSabitie[]; vsichki: PulsSabitie[]; neprocheteni: number; oblasti: PulsOblast[]; sega: string; novi: ReadonlySet<string>;
  filtar: Filtar; izberi: (f: Filtar) => void; otvoreno: string | null; razgani: (s: PulsSabitie) => void;
  prochtiVsichki: () => void; imaOshte: boolean; oshte: () => void; zarezhda: boolean;
}

export function EkranLenta(p: Props) {
  const broi = (f: Filtar) => (f === "vsichki" ? p.neprocheteni : p.oblasti.find((o) => o.tema === f)?.neprocheteni ?? 0);
  return (
    <>
      <header className="puls-glava">
        <h1>Лента</h1>
        <button type="button" className="puls-tih-buton" disabled={p.neprocheteni === 0} onClick={p.prochtiVsichki}>
          <CheckCheck aria-hidden="true" />{p.neprocheteni === 0 ? "Всичко е прочетено" : "Отбележи прочетени"}
          {p.neprocheteni > 0 && <span className="puls-skrit">, всички наведнъж</span>}
        </button>
      </header>
      <div className="puls-lenta">
        <div className="puls-chipove" role="group" aria-label="Покажи само">
          {(["vsichki", ...PULS_TEMI] as Filtar[]).map((f) => (
            <button key={f} type="button" className="puls-chip" aria-pressed={p.filtar === f}
              onClick={(e) => { p.izberi(f); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center" }); }}>
              {f !== "vsichki" && <span aria-hidden="true">{PULS_TEMA_INFO[f].emoji}</span>}
              {f === "vsichki" ? "Всички" : PULS_TEMA_INFO[f].ime}
              {broi(f) > 0 && <b>{broi(f)}<span className="puls-skrit"> непрочетени</span></b>}
            </button>
          ))}
        </div>
        <div className="puls-dni">
          {poDni(p.sabitia, p.sega).map((d) => (
            <section key={d.etiket}>
              <h2>{d.etiket}</h2>
              <ul>{d.sabitia.map((s) => <SabitieRed key={s.id} s={s} demo={p.demo} nov={p.novi.has(s.id)} razganato={p.otvoreno === s.id} onClick={() => p.razgani(s)} />)}</ul>
            </section>
          ))}
          {p.sabitia.length === 0 && (
            <div className="puls-prazno">
              <p>{p.filtar === "vsichki" ? "Още няма събития. Щом нещо се случи, ще го видиш тук." : `Няма нищо в „${PULS_TEMA_INFO[p.filtar].ime}“.`}</p>
              {p.filtar !== "vsichki" && <button type="button" className="puls-buton" onClick={() => p.izberi("vsichki")}>Покажи всички</button>}
            </div>
          )}
          {p.imaOshte && p.sabitia.length > 0 && <button type="button" className="puls-buton puls-oshte" disabled={p.zarezhda} onClick={p.oshte}>{p.zarezhda ? "Зареждам…" : "Покажи още"}</button>}
        </div>
      </div>
    </>
  );
}
