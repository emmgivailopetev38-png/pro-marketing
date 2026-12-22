import { ArrowDown, ArrowUp, RefreshCw } from "lucide-react";
import type { PulsChislo, PulsDnes, PulsSabitie } from "@/lib/puls/types";
import { DEMO_FIRMA } from "@/lib/puls/demo";
import { DemoIzvestie } from "./DemoIzvestie";
import { Pokana } from "./Pokana";
import { PulsLinia } from "./PulsLinia";
import { SabitieRed } from "./SabitieRed";
import { chasOt, dataDalga, pozdrav } from "./vreme";

interface Props {
  demo: boolean; dnes: PulsDnes; sabitia: PulsSabitie[]; sega: string; novi: ReadonlySet<string>; zarezhda: boolean;
  obnovi: () => void; kamSabitie: (s: PulsSabitie) => void; kamLenta: () => void; saobshti: (t: string) => void;
}

function Chislo({ c, demo, saobshti }: { c: PulsChislo; demo: boolean; saobshti: (t: string) => void }) {
  const posoka = c.promiana === "nagore" || c.promiana === "nadolu" ? c.promiana : null;
  const dobre = posoka && c.nagoreEDobre !== undefined ? (posoka === "nagore") === c.nagoreEDobre : null;
  const Strelka = posoka === "nagore" ? ArrowUp : ArrowDown;
  const vatre = (
    <>
      <span className="puls-chislo-etiket">{c.etiket}</span>
      <span className="puls-chislo-red">
        <strong data-dalgo={c.stoinost.length > 9 ? "mnogo" : c.stoinost.length > 6 ? "da" : undefined}>{c.stoinost}</strong>
        {posoka && (
          <span className="puls-strelka" data-dobre={dobre === null ? undefined : dobre ? "da" : "ne"}>
            <Strelka aria-hidden="true" /><span className="puls-skrit">{posoka === "nagore" ? "нагоре" : "надолу"}{dobre === null ? "" : dobre ? ", добре" : ", за внимание"}</span>
          </span>
        )}
      </span>
      {c.pod && <span className="puls-chislo-pod">{c.pod}</span>}
    </>
  );
  if (demo) return <button type="button" className="puls-chislo" onClick={() => saobshti("В истинското приложение числото отваря пълната справка.")}>{vatre}</button>;
  return c.url ? <a className="puls-chislo" href={c.url}>{vatre}</a> : <div className="puls-chislo">{vatre}</div>;
}

export function EkranDnes({ demo, dnes, sabitia, sega, novi, zarezhda, obnovi, kamSabitie, kamLenta, saobshti }: Props) {
  const vnimanie = sabitia.filter((s) => s.vazhnost === "vazhno" && !s.procheteno_at);
  return (
    <>
      <header className="puls-glava">
        <div>
          <h1>{pozdrav(sega)}{demo ? "" : ", Ивайло"}</h1>
          <p>{demo ? `${DEMO_FIRMA}, ${dataDalga(sega).split(", ")[1]}` : dataDalga(sega)}</p>
        </div>
        <button type="button" className="puls-obnovi" onClick={obnovi} disabled={zarezhda} data-varti={zarezhda || undefined} aria-label={`Обнови. Последно в ${chasOt(sega)}`}>
          <RefreshCw aria-hidden="true" />
        </button>
      </header>
      <div className="puls-dve">
        <div>
          <section className="puls-monitor" aria-label="Числата">
            <PulsLinia sabitia={sabitia} sega={sega} />
            {dnes.chisla.length > 0
              ? <div className="puls-chisla">{dnes.chisla.map((c) => <Chislo key={c.key} c={c} demo={demo} saobshti={saobshti} />)}</div>
              : <p className="puls-prazno">Числата още ги няма. Натисни стрелките горе вдясно, за да ги заредиш пак.</p>}
          </section>
          {vnimanie.length > 0 && (
            <section className="puls-vnimanie">
              <h2>Иска внимание</h2>
              <ul>{vnimanie.slice(0, 3).map((s) => <SabitieRed key={s.id} s={s} onClick={() => kamSabitie(s)} />)}</ul>
              {vnimanie.length > 3 && <button type="button" className="puls-tih-buton" onClick={kamLenta}>Още {vnimanie.length - 3} в Лентата</button>}
            </section>
          )}
        </div>
        <div>
          <section className="puls-posledno">
            <h2>Последно</h2>
            {sabitia.length > 0
              ? <ul>{sabitia.slice(0, 6).map((s) => <SabitieRed key={s.id} s={s} nov={novi.has(s.id)} onClick={() => kamSabitie(s)} />)}</ul>
              : <p className="puls-prazno">Още няма събития. Първото запитване, среща или плащане ще се появи тук.</p>}
            <button type="button" className="puls-tih-buton" onClick={kamLenta}>Виж цялата лента</button>
          </section>
          {demo && <DemoIzvestie />}
        </div>
      </div>
      {demo && <div className="puls-nakraya"><Pokana /></div>}
    </>
  );
}
