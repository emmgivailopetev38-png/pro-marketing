"use client";

import { useState } from "react";
import { Broiki, Buton, DenKontroli, DveKoloni, Lenta, Panel, Znachka, type useDen } from "@/components/demo-kit";
import { LIPSVAT, PRIEMANE, RAZLIKI, SABITIA, smetni } from "./smetki";
import s from "./prestizh.module.css";

/* „Магазинът днес“: денят тече, горе са броячите, вляво е какво става в момента и приемането с разликите в червено. */

type DenMagazin = ReturnType<typeof useDen<(typeof SABITIA)[number]>>;

export function Magazinat({ den }: { den: DenMagazin }) {
  const b = smetni(den.minali);
  const sega = den.posledno;
  return (
    <>
      <DenKontroli den={den} />
      <Broiki
        chisla={[{ n: b.vlezli, t: "клиенти" }, { n: b.zayavki, t: "заявки" }, { n: b.razliki, t: "разлики" }, { n: b.zadachi, t: "задачи" }]}
      />
      <DveKoloni>
        <div className={s.kolona}>
          <div className={s.sega} data-vid={sega?.vid} aria-live="polite">
            {sega ? (
              <div key={sega.chas}>
                <span className={s.segaIkona} aria-hidden="true">{sega.ikona}</span>
                <p>
                  <b>{sega.chas} · {sega.koi}</b>
                  {sega.tekst}
                </p>
              </div>
            ) : (
              <p>Натисни ▶ и за под 30 секунди минава един ден от магазина.</p>
            )}
          </div>
          <Priemane stana={den.minali.some((x) => x.razliki)} />
        </div>
        <Lenta redove={den.minali} prazno="Още нищо не е станало. Първи в 22:05 започва агентът." />
      </DveKoloni>
    </>
  );
}

function Priemane({ stana }: { stana: boolean }) {
  const [natisnato, setNatisnato] = useState(false);
  const sravneno = stana || natisnato;
  return (
    <Panel zaglavie="Приемане на стока" desno={<Znachka vid="primerno" />} id="den-priemane">
      <table className={s.priemane}>
        <thead>
          <tr>
            <th scope="col">Артикул</th>
            <th scope="col">Фактура</th>
            <th scope="col">Прочетено</th>
          </tr>
        </thead>
        <tbody>
          {PRIEMANE.map((r) => {
            const razlika = r.procheteno - r.faktura;
            return (
              <tr key={r.ime} data-cherveno={(sravneno && razlika !== 0) || undefined}>
                <td>{r.ime}</td>
                <td>{r.faktura}</td>
                <td>{r.procheteno}{sravneno && razlika ? ` (−${-razlika})` : null}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {sravneno ? (
        <p className={s.izvod} role="status">
          {RAZLIKI.length} реда с разлика, липсват {LIPSVAT} бр. Документът чака офиса да потвърди.
        </p>
      ) : (
        <Buton vid="vtori" onClick={() => setNatisnato(true)}>
          Сравни с фактурата
        </Buton>
      )}
    </Panel>
  );
}
