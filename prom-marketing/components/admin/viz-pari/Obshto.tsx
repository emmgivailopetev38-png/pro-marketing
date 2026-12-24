import type { JSX, ReactNode } from "react";

import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { Edro as EdroDanni, Ogledalo } from "@/lib/admin/viz-pari/obshto";
import { evro } from "@/lib/viz/format";

/** Едрото число над графиката: „Останаха 44 700 € през 2026“. На минус е в корал и с думата „минус“. */
export function Edro({ d }: { d: EdroDanni }): JSX.Element {
  return (
    <h2 className="flex flex-wrap items-baseline gap-x-3 text-xl font-semibold">
      <span>{d.predi}</span>
      <span className="viz-cifra whitespace-nowrap text-5xl leading-none md:text-6xl" style={{ color: d.losho ? "var(--adm-trevoga-tekst)" : "var(--adm-zlato-tekst)" }}>
        {evro(d.suma)}
      </span>
      {d.sled ? <span>{d.sled}</span> : null}
    </h2>
  );
}

/** Панел с графика: един и същ навсякъде в „Пари“. */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }): JSX.Element {
  return <section className={`cc-panel min-w-0 p-5 md:p-6 ${className}`}>{children}</section>;
}

/** Два панела един до друг от 1024 px нагоре, един под друг на телефон. */
export function Dvoyka({ children }: { children: ReactNode }): JSX.Element {
  return <div className="grid gap-5 lg:grid-cols-2">{children}</div>;
}

/** Графиката не можа да се сметне: казва се, а страницата под нея работи. */
export function NeStana(): JSX.Element {
  return (
    <Panel>
      <p className="text-sm text-[var(--color-text-secondary)]">Не можах да сметна графиката. Числата долу са си верни.</p>
    </Panel>
  );
}

/** Приход нагоре, разход надолу, остатък като линия; последният месец още тече и е с шарка. */
export function OgledaloPanel(props: {
  edro: EdroDanni;
  pod: string;
  d: Ogledalo;
  imena: { vlezli: string; izlezli: string; ostatak: string };
  prazno: string;
  visochina?: number;
}): JSX.Element {
  const { edro, pod, d, imena, prazno, visochina = 280 } = props;
  return (
    <Panel>
      {d.prazno ? null : (
        <div className="mb-6 flex flex-wrap items-end gap-x-9 gap-y-3">
          <Edro d={edro} />
          <p className="max-w-[72ch] flex-[1_1_15rem] text-[15px] text-[var(--color-text-secondary)]">{pod}</p>
        </div>
      )}
      <VizRamka
        zaglavie={d.prazno ? "Приход и разход по месеци" : d.zaglavie}
        legenda={[
          { ime: imena.vlezli, cvyat: "var(--viz-zlato)" },
          { ime: imena.izlezli, cvyat: "var(--viz-razhod)" },
          { ime: imena.ostatak, cvyat: "var(--viz-ink)", forma: "liniya" },
        ]}
        tablica={d.tablica}
        prazno={d.prazno ? prazno : null}
      >
        <Stalbove
          izvod={`${d.zaglavie}. Общо влезли ${evro(d.vlezli)}, излезли ${evro(d.izlezli)}.`}
          vid="ogledalni"
          serii={[
            { ime: imena.vlezli, cvyat: "var(--viz-zlato)" },
            { ime: imena.izlezli, cvyat: "var(--viz-razhod)", posoka: "dolu" },
          ]}
          stalbove={d.stalbove}
          liniya={{ ime: imena.ostatak, stoinosti: d.ostatak }}
          nezavarshen
          format="evro"
          visochina={visochina}
        />
      </VizRamka>
    </Panel>
  );
}
