"use client";

import { useRef, useState } from "react";
import st from "./kameri.module.css";
import k from "./klipove.module.css";

/* Стокови клипове с нашия AI анализ върху тях (същите като в components/landing/v2/KameriDemo.tsx).
   Надписите „РЕАЛЕН КАДЪР“, произходът и подписът са вътре в самите клипове. Теглят се чак при натискане. */

interface Klip {
  src: string;
  poster: string;
  opisanie: string;
  len: string;
  klas: string;
}

const KLIPOVE: readonly Klip[] = [
  {
    src: "/videa/ai-kameri-opashka.mp4",
    poster: "/videa/ai-kameri-opashka.jpg",
    opisanie: "AI вижда опашка на касата и праща известие „Отвори втора каса“",
    len: "0:12",
    klas: "shirok",
  },
  { src: "/videa/ai-kameri-kasa.mp4", poster: "/videa/ai-kameri-kasa.jpg", opisanie: "AI следи касата", len: "0:10", klas: "samoKomp" },
  { src: "/videa/ai-kameri-kasa-9x16.mp4", poster: "/videa/ai-kameri-kasa-9x16.jpg", opisanie: "AI следи касата", len: "0:10", klas: "samoTel" },
];

function Video({ v }: { v: Klip }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [varvi, setVarvi] = useState(false);
  const pusni = () => {
    setVarvi(true);
    void ref.current?.play().catch(() => setVarvi(false));
  };
  return (
    <figure className={`${k.klip} ${k[v.klas]}`}>
      <div className={k.ekran}>
        <video ref={ref} src={v.src} poster={v.poster} preload="none" muted loop playsInline controls={varvi} aria-label={v.opisanie} />
        {varvi ? null : (
          <button type="button" className={k.pusni} onClick={pusni} aria-label={`Пусни демото: ${v.opisanie}`}>
            <span>▶ Виж демото, {v.len}</span>
          </button>
        )}
      </div>
      <figcaption>
        <b>Демо</b> {v.opisanie}
      </figcaption>
    </figure>
  );
}

export function IstinskiKadri() {
  return (
    <section className={st.sekcia} aria-labelledby="istinski-z">
      <div className={st.obvivka}>
        <h2 id="istinski-z" className={st.h2}>
          Така изглежда върху истински кадри
        </h2>
        <div className={k.klipove}>
          {KLIPOVE.map((v) => (
            <Video key={v.src} v={v} />
          ))}
        </div>
        <p className={k.proizhod}>📍 Реален кадър от магазин (стоково видео, Pexels). Записът е обработен предварително. 🤖 AI анализът е наш.</p>
      </div>
    </section>
  );
}
