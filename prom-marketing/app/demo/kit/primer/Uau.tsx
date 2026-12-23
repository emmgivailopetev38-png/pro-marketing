"use client";

import { Baloni, Broiki, DenKontroli, DveKoloni, Lenta, Panel, Telefon, type Balon, type Den } from "@/components/demo-kit";
import { CHASOVE, FIRMA, TEHNITSI, smetni, type Obazhdane } from "./danni";
import s from "./primer.module.css";

/* Уау-то: обаждането влиза в телефона, отговорът идва след него и часът светва в графика на свободния екип. */

export function Uau({ den, firma }: { den: Den & { minali: readonly Obazhdane[] }; firma: string }) {
  const b = smetni(den.minali);
  const baloni: Balon[] = den.minali.flatMap((x) => [
    { ot: "chovek" as const, ime: `${x.ot}, ${x.kvartal}`, tekst: x.replika },
    { ot: "ai" as const, tekst: x.otgovor, vid: x.vid, sled: 750 },
  ]);
  return (
    <>
      <DenKontroli den={den} />
      <Broiki
        chisla={[
          { n: b.obshto, t: "обаждания" },
          { n: b.vlezli, t: "в графика" },
          { n: b.predadeni, t: "при човек" },
        ]}
      />
      <DveKoloni>
        <Telefon ime={firma || FIRMA} pod="🤖 AI асистент · примерни разговори" chas={den.chas}>
          <Baloni baloni={baloni} pishe={den.faza === "varvi" && !den.broi} prazno="07:41. Телефонът още мълчи. Натисни ▶ и гледай как минава денят." />
        </Telefon>
        <div className={s.dyasno}>
          <Grafik minali={den.minali} />
          <Lenta redove={den.minali} prazno="Още няма обаждания. Асистентът вдига от първото." />
        </div>
      </DveKoloni>
    </>
  );
}

function Grafik({ minali }: { minali: readonly Obazhdane[] }) {
  return (
    <Panel zaglavie="Графикът за днес" id="uau-grafik">
      <div className={s.grafik}>
        {TEHNITSI.map((ime, ekip) => (
          <div key={ime}>
            <b>{ime}</b>
            <ul>
              {CHASOVE.map((chas) => {
                const x = minali.find((m) => m.vlize?.ekip === ekip && m.vlize.chas === chas);
                return (
                  <li key={chas} className={x ? (x.vid ? s.speshno : s.zaeto) : undefined}>
                    <time>{chas}</time>
                    {x ? (
                      <span>
                        {x.vlize?.rabota}
                        <small>{x.kvartal}</small>
                      </span>
                    ) : (
                      <span className={s.svobodno}>свободно</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  );
}
