"use client";

import { useState, type CSSProperties } from "react";
import st from "./zayavki.module.css";

function chasove(x: number): string {
  const r = Math.round(x * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1).replace(".", ",");
}

function chasDuma(x: number): string {
  return Math.round(x * 10) / 10 === 1 ? "час" : "часа";
}

function Plazgach({
  id,
  ime,
  min,
  max,
  v,
  ed,
  set,
}: {
  id: string;
  ime: string;
  min: number;
  max: number;
  v: number;
  ed: string;
  set: (n: number) => void;
}) {
  const p = ((v - min) / (max - min)) * 100;
  return (
    <div className={st.plazgach}>
      <label htmlFor={id} className={st.plazgachIme}>
        <span>{ime}</span>
        <b>
          {v} {ed}
        </b>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={v}
        onChange={(e) => set(Number(e.target.value))}
        aria-valuetext={`${v} ${ed}`}
        style={{ "--p": `${p}%` } as CSSProperties}
      />
      <span className={st.plazgachGranici} aria-hidden="true">
        <span>{min}</span>
        <span>{max}</span>
      </span>
    </div>
  );
}

/** „Сметни го с твоите числа“: само аритметика от неговите числа, без пари. */
export function Smetka() {
  const [klienti, setKlienti] = useState(30);
  const [minuti, setMinuti] = useState(3);
  const [dni, setDni] = useState(22);

  const naDen = (klienti * minuti) / 60;
  const naMesec = naDen * dni;

  return (
    <section
      className={`${st.sekcia} ${st.sekciaByala}`}
      aria-labelledby="smetka-z"
    >
      <div className={st.obvivka}>
        <h2 id="smetka-z" className={st.h2}>
          Сметни го с твоите числа
        </h2>
        <p className={st.sekciaPod}>
          Колко време на телефона поема агентът, ако звъни вместо вас. Числата
          са примерни. Сложи твоите.
        </p>
        <div className={st.smetka}>
          <div className={st.plazgachi}>
            <Plazgach
              id="pl-klienti"
              ime="Клиенти за обаждане на ден"
              min={5}
              max={150}
              v={klienti}
              ed="клиента"
              set={setKlienti}
            />
            <Plazgach
              id="pl-minuti"
              ime="Минути на разговор"
              min={1}
              max={6}
              v={minuti}
              ed="мин"
              set={setMinuti}
            />
            <Plazgach
              id="pl-dni"
              ime="Работни дни в месеца"
              min={18}
              max={26}
              v={dni}
              ed="дни"
              set={setDni}
            />
          </div>
          <div className={st.smetkaRezultat} aria-live="polite">
            <p className={st.smetkaGolyamo}>
              <b>{chasove(naDen)}</b> {chasDuma(naDen)} на ден
            </p>
            <p className={st.smetkaMesec}>
              <b>{chasove(naMesec)}</b> {chasDuma(naMesec)} на месец на
              телефона, които поема агентът
            </p>
            <p className={st.smetkaKak}>
              {klienti} клиента по {minuti} мин са {klienti * minuti} минути на
              ден. По {dni} работни дни.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** „Това вече работи при други“: само двете разрешени видеа. */
export function Dokazatelstva() {
  return (
    <section className={st.sekcia} aria-labelledby="raboti-z">
      <div className={st.obvivka}>
        <h2 id="raboti-z" className={st.h2}>
          Това вече работи при други
        </h2>
        <p className={st.sekciaPod}>
          Агент, който звъни по телефона, и система за заявките вече сме правили
          за други фирми.
        </p>
        <div className={st.videa}>
          <figure className={st.video} data-format="kv">
            <video
              controls
              preload="none"
              playsInline
              poster="/otzivi/video/ivo.jpg"
              src="/otzivi/video/ivo.mp4"
            >
              Браузърът ти не пуска видео.
            </video>
            <figcaption>
              <b>Иво · кредитен консултант, Плевен</b>
              <span>AI система за заявките му</span>
              <span className={st.videoKuka}>
                „Договор с клиент за под 2 минути“
              </span>
            </figcaption>
          </figure>
          <figure className={st.video} data-format="45">
            <video
              controls
              preload="none"
              playsInline
              poster="/videa/eli-zvani.jpg"
              src="/videa/eli-zvani.mp4"
            >
              Браузърът ти не пуска видео.
            </video>
            <figcaption>
              <b>Ново запитване в 21:14. Ели звъни в 21:16.</b>
              <span className={st.aiEtiket}>🤖 Ели е AI асистентка</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
