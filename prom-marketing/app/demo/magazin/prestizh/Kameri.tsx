"use client";

import type { ReactNode } from "react";
import { Broyach, HvanataGreshka, Nastroika, Znachka } from "@/components/demo-kit";
import { KADRI, PO_CHASOVE, type Kadar } from "./smetki";
import s from "./prestizh.module.css";

/* „Камерите“: 4 схеми отгоре. Рафтовете и касите са правоъгълници, хората са точки. Без кадри и без лица. */

const ZONI: Kadar["zona"][] = ["Хляб", "Топла точка", "Плодове"];
const MNOGO = Math.max(...PO_CHASOVE);

export function Kameri({ moment, setMoment }: { moment: string; setMoment: (x: string) => void }) {
  const k = KADRI.find((x) => x.chas === moment) ?? KADRI[0];
  const chas = Number(k.chas.slice(0, 2));
  return (
    <>
      <Nastroika vid="izbor" ime="Виж магазина в" stoinost={moment} smeni={setMoment} izbori={KADRI.map((x) => ({ id: x.chas, ime: x.chas }))} />
      <div className={s.kameri}>
        <Plochka ime="Вход" chislo={<Broyach n={k.vlezli} />} kakvo="влезли до момента, по часове">
          {PO_CHASOVE.map((n, i) => (
            <rect key={i} x={6 + i * 11.5} y={84 - (n / MNOGO) * 72} width="9" height={(n / MNOGO) * 72} rx="2" className={i + 7 <= chas ? s.hora : s.raft}>
              <title>{`${i + 7} ч: ${n} влезли`}</title>
            </rect>
          ))}
        </Plochka>
        <Plochka ime="Каси" chislo={<Broyach n={k.opashka} />} kakvo={k.opashka > 5 ? "чакат. До управителя: „Отвори каса 3“" : "чакат сега, 2 каси стигат"} vnimanie={k.opashka > 5}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={14 + i * 50} y="10" width="34" height="14" rx="3" className={i < 2 ? s.kasa : s.zatvoreno} />
          ))}
          {Array.from({ length: k.opashka }, (_, i) => (
            <circle key={i} cx={31 + (i % 2) * 50} cy={35 + Math.floor(i / 2) * 15} r="5" className={s.hora} />
          ))}
        </Plochka>
        <Plochka ime="Рампа" chislo={k.dostavka ? "Да" : "Не"} kakvo={k.dostavka ? "дойде доставка, приемането е отворено" : "в момента няма доставка"}>
          <rect x="8" y="8" width="46" height="76" rx="4" className={s.raft} />
          <rect x="54" y="30" width="6" height="32" className={s.kasa} />
          {k.dostavka ? (
            <>
              <rect x="64" y="28" width="58" height="36" rx="4" className={s.kasa} />
              <rect x="125" y="33" width="20" height="26" rx="5" className={s.hora} />
            </>
          ) : (
            <rect x="64" y="28" width="81" height="36" rx="4" className={s.zatvoreno} />
          )}
        </Plochka>
        <Plochka ime="Зала" chislo={k.zona} kakvo="тук има най-много хора сега">
          {ZONI.map((z, i) => (
            <g key={z} transform={`translate(${5 + i * 51} 5)`}>
              {z === k.zona ? <rect width="48" height="82" rx="5" className={s.zona} /> : null}
              <rect x="5" y="8" width="8" height="64" rx="2" className={s.raft} />
              <rect x="35" y="8" width="8" height="64" rx="2" className={s.raft} />
              {Array.from({ length: z === k.zona ? 9 : 2 }, (_, n) => (
                <circle key={n} cx={19 + (n % 2) * 10} cy={14 + n * 7} r="4" className={s.hora} />
              ))}
            </g>
          ))}
        </Plochka>
      </div>
      <p className={s.yasno}>
        Камерата дава число или събитие. Видеото остава на сървъра в магазина. <Znachka vid="primerno" />
      </p>
      <div id="kameri-greshka">
        <HvanataGreshka
          greshka="Камерата преброи служител със стока като клиент."
          hvanata="Офисът видя числото и го поправи с едно натискане."
          otgovor="Униформата не е клиент"
          veche="Хората с униформа вече не влизат в броя на клиентите."
        />
      </div>
    </>
  );
}

function Plochka({ ime, chislo, kakvo, vnimanie, children }: { ime: string; chislo: ReactNode; kakvo: string; vnimanie?: boolean; children: ReactNode }) {
  return (
    <section className={s.plochka} data-vnimanie={vnimanie || undefined} aria-label={ime}>
      <h4>{ime}</h4>
      <svg viewBox="0 0 160 92" aria-hidden="true">
        {children}
      </svg>
      <p>
        <strong>{chislo}</strong> {kakvo}
      </p>
    </section>
  );
}
