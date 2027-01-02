"use client";

import { useState } from "react";
import { DveKoloni, Lenta, Nastroika, PredadenoNaChovek } from "@/components/demo-kit";
import { DNEVNIK, PRAVA, ROLI, VSICHKO, type Rolya } from "./smetki";
import s from "./prestizh.module.css";

/* „Данните“: пътят на информацията, кой какво вижда и какво не става без човек. */

const PAT = [
  { ikona: "🏪", ime: "Магазинът", t: "Камерите и малък компютър до тях. Видеото остава тук.", sled: "🔒 шифрована връзка" },
  { ikona: "🗄️", ime: "Сървър във Франкфурт, Германия (ЕС)", t: "Базата на „Престиж“, отделна, само твоя. Резервно копие всяка нощ.", sled: "🔑 име и парола" },
  { ikona: "👤", ime: "Ти и офисът", t: "Всеки влиза със своето име и вижда каквото му позволява ролята." },
];

const VIZHDA: Record<Rolya, string> = {
  ti: "Ти виждаш всичко.",
  ofis: "Офисът работи с магазина. Маржовете, камерите и другите ти фирми са скрити.",
  kasa: "Касиерът знае какво е на промоция и какво има на топлата точка.",
};

export function Dannite() {
  const [rolya, setRolya] = useState<Rolya>("ti");
  return (
    <>
      <ol className={s.pat} id="danni-shema" aria-label="Къде стои информацията">
        {PAT.map((x) => (
          <li key={x.ime}>
            <div>
              <b><span aria-hidden="true">{x.ikona}</span> {x.ime}</b>
              <p>{x.t}</p>
            </div>
            {x.sled ? <em>{x.sled}</em> : null}
          </li>
        ))}
      </ol>
      <DveKoloni>
        <div id="danni-roli">
          <Nastroika vid="izbor" ime="Виж системата като" stoinost={rolya} smeni={(x) => setRolya(x as Rolya)} izbori={ROLI} efekt={VIZHDA[rolya]} />
          <ul className={s.prava}>
            {PRAVA.map((p) => {
              const da = p.koi.includes(rolya);
              return (
                <li key={p.ime} data-da={da || undefined}>
                  <span>{p.ime}</span>
                  <b>{da ? "✓ вижда" : "скрито"}</b>
                </li>
              );
            })}
          </ul>
        </div>
        <div className={s.kolona}>
          <Lenta redove={DNEVNIK} zaglavie="Всяко действие се записва с име и час" prazno="Още няма действия." />
          <PredadenoNaChovek koi={`${VSICHKO.zayavki} заявки, в 07:00.`} na="на теб" zashto="Агентът ги подготви през нощта." kontekst="В програмата влязоха чак след твоето „Одобри“ в 07:12." />
        </div>
      </DveKoloni>
    </>
  );
}
