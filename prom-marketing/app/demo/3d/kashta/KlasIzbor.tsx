"use client";

import { KLASOVE } from "./danni";
import type { Demo } from "./obshti";
import tb from "./tablo.module.css";

/* Превключвателят Essential / Premium. Стои на „Марки“, до бюджета в „Сметка“
   и на таблото за брокера. Сменя vhod.klas, затова се вижда навсякъде. */

export function KlasIzbor({ d }: { d: Demo }) {
  return (
    <div className={tb.klas}>
      <div className={tb.klasButoni} role="group" aria-label="Клас на материалите">
        {KLASOVE.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={d.vhod.klas === k.id}
            onClick={() => d.promeni({ klas: k.id })}
          >
            <b>{k.ime}</b>
            <span>{k.opis}</span>
          </button>
        ))}
      </div>
      <p className={tb.klasBelezhka}>
        Подреждането по клас и съответствието с нивата ти са примерни. В системата ги задаваш ти.
      </p>
    </div>
  );
}
