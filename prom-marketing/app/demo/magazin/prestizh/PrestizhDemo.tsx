"use client";

import { useState } from "react";
import { DemoStranica, OtchetChat, OtchetMini, useDen } from "@/components/demo-kit";
import { DANNI, FIRMA } from "./danni";
import { Dannite } from "./Dannite";
import { Kameri } from "./Kameri";
import { Magazinat } from "./Magazinat";
import { Promociya, usePromo } from "./Promociya";
import { KADRI, LIPSVAT, SABITIA, VSICHKO } from "./smetki";

/* Сглобката: състоянието на демото и съдържанието на 5-те екрана. */

const V = VSICHKO;
const OTCHET = [
  { ikona: "🧍", tekst: `Влезли клиенти: ${V.vlezli}.` },
  { ikona: "✅", tekst: `Одобрени заявки: ${V.zayavki}.` },
  { ikona: "🔴", tekst: `При приемане: ${V.pri} реда с разлика, липсват ${LIPSVAT} бр.` },
  { ikona: "🏷️", tekst: `Промоцията на кашкавала: продадени ${V.prodadeni} бр.` },
  { ikona: "🧀", tekst: `Ревизия „Млечни“: ${V.reviziya} разлики, задачата е при офиса.` },
  { ikona: "🚚", tekst: `Днес идват ${V.utre} доставчици. Заявките за тях чакат твоето „Одобри“.` },
];

export function PrestizhDemo() {
  const den = useDen(SABITIA);
  const promo = usePromo();
  const [moment, setMoment] = useState(KADRI[1].chas);
  /* Денят е на втория екран, затова часовникът му влиза през данните. */
  const chasove: Record<string, string> = { den: den.chas, kameri: moment };
  const danni = { ...DANNI, ekrani: DANNI.ekrani.map((e) => ({ ...e, chas: chasove[e.id] ?? e.chas })) };

  return (
    <DemoStranica
      danni={danni}
      tema="zelena"
      priPusni={promo.pusni}
      priOtnachalo={() => {
        den.otnachalo();
        promo.nanovo();
        setMoment(KADRI[1].chas);
      }}
      kartina={
        <OtchetMini
          ime={FIRMA}
          chas="08:00"
          chisla={[{ n: V.vlezli, t: "влезли клиенти" }, { n: V.zayavki, t: "одобрени заявки" }, { n: V.razliki, t: "хванати разлики" }]}
          red={`Промоцията на кашкавала: продадени ${V.prodadeni} бр.`}
        />
      }
      ekrani={{
        promo: <Promociya promo={promo} />,
        den: <Magazinat den={den} />,
        kameri: <Kameri moment={moment} setMoment={setMoment} />,
        danni: <Dannite />,
        otchet: <OtchetChat ime={FIRMA} pod="🤖 AI агент · 14.01, 08:00" pozdrav="Добро утро, Емо. Вчера в магазина:" redove={OTCHET} />,
      }}
    />
  );
}
