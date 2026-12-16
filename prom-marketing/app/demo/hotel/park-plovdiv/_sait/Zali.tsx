"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Zali3DLazy } from "../_zali3d/Zali3DLazy";
import { PODREDBI, ZALI, type Ekstri, type PodredbaKey, type ZalaKey } from "../_zali3d/tipove";
import st from "./zali.module.css";
import { naiGolyama, proveriZala } from "./smetki";
import { ZalaForma } from "./ZalaForma";

/* Уау-то на сайта: гостът избира зала, подредба, гости и екстри и влиза в залата в 3D.
   После изпраща запитване (цени на залите няма на сайта, затова е запитване). */

const EKSTRI: { key: keyof Ekstri; ime: string; samoPuldin?: boolean }[] = [
  { key: "proektor", ime: "Проектор и екран 2,50 × 3,50 м" },
  { key: "mikrofoni", ime: "Озвучаване и микрофони", samoPuldin: true },
  { key: "flipchart", ime: "Флипчарт" },
  { key: "kafe", ime: "Кафе-пауза в конферентния бар" },
];

const MIN_G = 2;
const MAX_G = 120;

export function Zali({
  zala,
  setZala,
  vlez,
  setVlez,
}: {
  zala: ZalaKey;
  setZala: (z: ZalaKey) => void;
  vlez: number;
  setVlez: (f: (n: number) => number) => void;
}) {
  const [podredba, setPodredba] = useState<PodredbaKey>("kino");
  const [gosti, setGosti] = useState(45);
  const [ekstri, setEkstri] = useState<Ekstri>({ proektor: true, mikrofoni: false, flipchart: false, kafe: true });
  const [vatre, setVatre] = useState(false);
  const scena = useRef<HTMLDivElement>(null);

  // Влизането тръгва само веднъж, когато залата се покаже на екрана.
  useEffect(() => {
    const el = scena.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const nabl = new IntersectionObserver(
      (z) => {
        if (!z.some((x) => x.isIntersecting)) return;
        nabl.disconnect();
        setVlez((n) => (n === 0 ? 1 : n));
      },
      { threshold: 0.4 },
    );
    nabl.observe(el);
    return () => nabl.disconnect();
  }, [setVlez]);

  const z = ZALI[zala];
  const ekstriTuk: Ekstri = { ...ekstri, mikrofoni: zala === "puldin" && ekstri.mikrofoni };
  const proverka = proveriZala(zala, podredba, gosti);
  const golyama = naiGolyama();

  function izberi(nova: ZalaKey, p: PodredbaKey = podredba) {
    setZala(nova);
    setPodredba(p);
    setVatre(false);
    setVlez((n) => n + 1);
  }

  return (
    <section id="zali" className={st.zali} aria-labelledby="zali-z">
      <div className={st.vatreshno}>
        <h2 id="zali-z" className={st.zagl}>
          Влезте в залата, преди да я запазите
        </h2>
        <p className={st.uvod}>Изберете зала, подредба и брой гости. Залата се нарежда пред Вас.</p>

        <div className={st.mrezha}>
          <div className={st.scenaKutia} ref={scena}>
            <Zali3DLazy
              zala={zala}
              podredba={podredba}
              gosti={gosti}
              ekstri={ekstriTuk}
              vlez={vlez}
              onGotovo={() => setVatre(true)}
              className={st.scena}
            />
            <div className={st.scenaLenta}>
              <span>
                {z.ime} · {PODREDBI[podredba].ime} · {Math.min(gosti, proverka.kapacitet)} места
                <span className={st.scenaStatus} aria-live="polite">
                  {vatre ? " · Вие сте в залата ✓" : ""}
                </span>
              </span>
              <button type="button" className={st.btnVlez} onClick={() => { setVatre(false); setVlez((n) => n + 1); }}>
                ▶ Влез наново
              </button>
            </div>
          </div>

          <div className={st.izbor}>
            <fieldset className={st.grupa}>
              <legend>Зала</legend>
              <div className={st.zalaKarti}>
                {Object.values(ZALI).map((x) => (
                  <button
                    key={x.key}
                    type="button"
                    aria-pressed={zala === x.key}
                    className={zala === x.key ? st.zalaKartaIzbrana : st.zalaKarta}
                    onClick={() => izberi(x.key)}
                  >
                    <Image src={x.snimki.p} alt="" width={160} height={86} sizes="160px" className={st.zalaSnimka} />
                    <span className={st.zalaIme}>{x.ime}</span>
                    <span className={st.zalaKvm}>{x.plosht} кв.м</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className={st.grupa}>
              <legend>Подредба</legend>
              <div className={st.podredbi}>
                {(Object.keys(PODREDBI) as PodredbaKey[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={podredba === p}
                    className={podredba === p ? st.podredbaIzbrana : st.podredba}
                    onClick={() => izberi(zala, p)}
                  >
                    <span>{PODREDBI[p].ime}</span>
                    <small>до {z.kapacitet[p]} души</small>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className={st.grupa}>
              <legend>Гости</legend>
              <div className={st.stapki}>
                <button type="button" className={st.stapka} onClick={() => setGosti((g) => Math.max(MIN_G, g - 5))} aria-label="5 гости по-малко">
                  −5
                </button>
                <output className={st.broi} aria-live="polite">
                  {gosti}
                </output>
                <button type="button" className={st.stapka} onClick={() => setGosti((g) => Math.min(MAX_G, g + 5))} aria-label="5 гости повече">
                  +5
                </button>
              </div>
              <input
                type="range"
                min={MIN_G}
                max={MAX_G}
                value={gosti}
                onChange={(e) => setGosti(Number(e.target.value))}
                className={st.plazgach}
                aria-label="Брой гости"
              />
            </fieldset>

            <fieldset className={st.grupa}>
              <legend>Към залата</legend>
              <div className={st.ekstri}>
                {EKSTRI.filter((e) => !e.samoPuldin || zala === "puldin").map((e) => (
                  <label key={e.key} className={st.otmetka}>
                    <input
                      type="checkbox"
                      checked={ekstri[e.key]}
                      onChange={() => setEkstri((x) => ({ ...x, [e.key]: !x[e.key] }))}
                    />
                    <span>{e.ime}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className={proverka.ok ? st.kapOk : st.kapNe} role="status">
              {proverka.ok ? (
                <p>
                  ✓ {gosti} гости се събират. {z.ime} на {PODREDBI[podredba].ime.toLowerCase()}: до {proverka.kapacitet} места.
                </p>
              ) : proverka.alternativi.length > 0 ? (
                <>
                  <p>
                    {z.ime} събира до {proverka.kapacitet} на {PODREDBI[podredba].ime.toLowerCase()}. За {gosti} гости става така:
                  </p>
                  <div className={st.alternativi}>
                    {proverka.alternativi.slice(0, 3).map((a) => (
                      <button key={`${a.zala}-${a.podredba}`} type="button" className={st.alternativa} onClick={() => izberi(a.zala, a.podredba)}>
                        {ZALI[a.zala].ime} · {PODREDBI[a.podredba].ime} · до {a.kapacitet}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  {ZALI[golyama.zala].ime} събира до {golyama.kapacitet} на {PODREDBI[golyama.podredba].ime.toLowerCase()}. Това е
                  най-голямата подредба в хотела. За {gosti} гости изпратете запитването и отдел Маркетинг ще Ви предложи вариант.
                </p>
              )}
            </div>
          </div>
        </div>

        <ZalaForma zala={zala} podredba={podredba} gosti={gosti} ekstri={ekstriTuk} mozhe={proverka.ok || proverka.alternativi.length === 0} />
      </div>
    </section>
  );
}
