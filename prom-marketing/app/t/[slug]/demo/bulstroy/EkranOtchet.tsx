"use client";

import { Otchet } from "./obshti";
import type { Bs } from "./useBulstroy";
import e from "./ekrani.module.css";

/* Краят на демото: отчетът в понеделник в 8:00 с числата от Вашите избори в симулацията. */

export function EkranOtchet({ d }: { d: Bs }) {
  const s = d.sastoyanie;
  return (
    <div className={e.otchetEkran}>
      <Otchet key={`${s.izprateno}-${s.odobrena}-${s.prieta}-${s.ogledi}-${s.garancia}`} s={s} malkoDvizhenie={d.malkoDvizhenie} />
    </div>
  );
}
