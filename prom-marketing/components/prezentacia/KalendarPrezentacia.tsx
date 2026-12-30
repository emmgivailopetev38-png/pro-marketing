"use client";

import { useEffect, useState } from "react";
import type { PickerCloser } from "@/components/booking/CloserSlotPicker";
import type { DumiBooking } from "@/components/booking/FormaBooking";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import { FormaPrezentacia, PRIETO_SABITIE } from "./FormaPrezentacia";
import s from "./prezentacia.module.css";

/** Часът е записан: другият календар на страницата и лепкавият бутон вече не канят. */
const ZAPISAN_SABITIE = "pm-prezentacia-zapisan";

/** Тук идват и хора без фирма, за AI обучението: демо за фирмата не им се обещава. */
const DUMI: DumiBooking = {
  firma: "Фирма и дейност, или какво искаш да научиш",
  firmaPrimer: "Салон за красота, AI обучение",
  podgotovka: "запиши си 3 неща, които вършиш всяка седмица и които ти отнемат време. С тях започваме.",
};

/**
 * Календарът на /prezentacia (30.12.2026, Ивайло: „линковете да имат календар и да сетват срещи
 * директно“). Същият като на /booking: същите часове, същият запис. Под него остава формата за
 * телефон, а когато няма часове, тя е на мястото му.
 */
export function KalendarPrezentacia({ closers, greshka, myasto }: { closers: PickerCloser[]; greshka: boolean; myasto: "gore" | "dolu" }) {
  const [tuk, setTuk] = useState(false);
  const [drugade, setDrugade] = useState(false);
  useEffect(() => {
    const gotovo = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== myasto) setDrugade(true);
    };
    window.addEventListener(ZAPISAN_SABITIE, gotovo);
    return () => window.removeEventListener(ZAPISAN_SABITIE, gotovo);
  }, [myasto]);

  if (drugade) return <p className={s.prieto}>Часът ти е записан. Поканата с линка за срещата идва на имейла ти.</p>;
  const ima = closers.length > 0;
  return (
    <>
      <div className={s.kalendar} data-tel-forma>
        <div className={s.kalendarShapka}>
          <p>{ima ? "Избери ден и час" : "Остави телефона си"}</p>
          <p>Безплатна консултация · 60 минути · онлайн</p>
        </div>
        <RazgovorPicker
          closers={closers}
          ti
          svetla
          nov
          greshka={greshka}
          dumi={DUMI}
          onZapisan={() => {
            setTuk(true);
            window.dispatchEvent(new CustomEvent(ZAPISAN_SABITIE, { detail: myasto }));
            window.dispatchEvent(new Event(PRIETO_SABITIE));
          }}
          prazno={
            <div className={s.prazno}>
              <FormaPrezentacia myasto={myasto} />
            </div>
          }
        />
      </div>
      {ima && !tuk ? (
        <details className={s.telefon} open={myasto === "dolu"}>
          <summary>Никой час не ти е удобен? Остави телефон</summary>
          <FormaPrezentacia myasto={myasto} />
        </details>
      ) : null}
    </>
  );
}
