"use client";

import { Otchet } from "./obshti";
import type { Im } from "./useImoti";
import e from "./ekrani.module.css";

/* Краят на демото: отчетът в понеделник в 8:00 с числата от Вашите избори в симулацията. */

export function EkranOtchet({ d }: { d: Im }) {
  const s = { odobreni: d.odobreni, ogledi: d.ogledi, nauchi: d.nauchi };
  return (
    <div className={e.otchetEkran}>
      <Otchet key={`${d.odobreni.join()}-${d.ogledi}-${d.nauchi}`} s={s} malkoDvizhenie={d.malkoDvizhenie} />
    </div>
  );
}
