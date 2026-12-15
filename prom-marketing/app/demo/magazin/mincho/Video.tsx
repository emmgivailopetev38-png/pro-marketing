"use client";

import { useEffect, useRef, useState } from "react";
import st from "./mincho.module.css";
import { VIDEO } from "./danni";

function Kutiya() {
  return (
    <span className={st.kutiya} aria-hidden>
      <span className={st.kutiyaKapak} />
      <span className={st.kutiyaEtiket}>
        <b>PUMP 3G</b>
        <small>375 g</small>
      </span>
    </span>
  );
}

/* Стъпка 6: видео от снимката на продукта, като раскадровка. */
export function VideoEkran({ odobreno, odobri }: { odobreno: boolean; odobri: () => void }) {
  const [akt, setAkt] = useState<number | null>(null);
  const timeri = useRef<number[]>([]);

  useEffect(() => () => timeri.current.forEach((t) => window.clearTimeout(t)), []);

  function pusni() {
    timeri.current.forEach((t) => window.clearTimeout(t));
    VIDEO.kadri.forEach((_, i) => timeri.current.push(window.setTimeout(() => setAkt(i), i * 1300)));
    timeri.current.push(window.setTimeout(() => setAkt(null), VIDEO.kadri.length * 1300));
  }

  return (
    <div className={st.video}>
      <div className={st.videoIzvor}>
        <span className={st.snimka}>
          <Kutiya />
        </span>
        <div>
          <b>Снимката от магазина</b>
          <small>Applied Nutrition Pump 3G Pre-Workout, 375 g</small>
          <small>→ {VIDEO.format}</small>
        </div>
      </div>
      <ol className={st.kadri} aria-label="Кадрите на видеото">
        {VIDEO.kadri.map((k, i) => (
          <li key={k.t} className={st.kadar} data-vid={k.vid} data-akt={akt === i ? "" : undefined} data-tih={akt !== null && akt !== i ? "" : undefined}>
            <span className={st.aiZnak}>🤖 AI видео</span>
            {k.vid !== "kuka" && <Kutiya />}
            {k.vid === "kuka" && <span className={st.kukaSiluet} aria-hidden />}
            <b className={st.kadarNadpis}>{k.nadpis}</b>
            <small className={st.kadarT}>{k.t}</small>
          </li>
        ))}
      </ol>
      <p className={st.videoTekst}>
        <small>Текст под видеото:</small> Pump 3G от Applied Nutrition, 375 g. Поръчай на fitnesdobavki.bg. 🤖 Видеото е генерирано с AI.
      </p>
      <div className={st.dvaBtn}>
        <button type="button" className={`${st.btn} ${st.btnTih}`} onClick={pusni}>
          ▶ Пусни кадрите
        </button>
        <button type="button" className={`${st.btn} ${st.btnDa} ${odobreno ? "" : st.puls}`} onClick={odobri} disabled={odobreno}>
          {odobreno ? "Одобрено за качване ✓" : "✓ Одобри за качване"}
        </button>
      </div>
    </div>
  );
}
