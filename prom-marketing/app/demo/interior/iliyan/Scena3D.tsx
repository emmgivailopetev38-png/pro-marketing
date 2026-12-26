"use client";

// 3D сцената на къщата по чертежа на Илиян. React държи само кутията и бутоните;
// всичко тежко (three.js, светлини, камера, снимки) е в motor3d.ts и се
// управлява императивно, без React състояние и без цикъл, когато нищо не мърда.

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { BlizakEtiket } from "./blizak-plan3d";
import type { Scena3DApi, Scena3DProps } from "./tipove";
import type { Posoka } from "./kamera3d";
import { Motor } from "./motor3d";
import st from "./scena3d.module.css";

const BUTONI: { p: Posoka; strelka: string; dumi: string; aria: string }[] = [
  { p: "lyavo", strelka: "◀", dumi: "Наляво", aria: "Завий наляво" },
  { p: "napred", strelka: "▲", dumi: "Напред", aria: "Върви напред" },
  { p: "nazad", strelka: "▼", dumi: "Назад", aria: "Върви назад" },
  { p: "dyasno", strelka: "▶", dumi: "Надясно", aria: "Завий надясно" },
];

export default function Scena3D(props: Scena3DProps) {
  const { proekt, rezhim, cel, razmeri, video, className, stil = "klasika" } = props;
  const [blizak, setBlizak] = useState<BlizakEtiket | null>(null);
  const koren = useRef<HTMLDivElement>(null);
  const platno = useRef<HTMLDivElement>(null);
  const motor = useRef<Motor | null>(null);
  const cb = useRef(props);

  // последните колбеци, без да рестартираме сцената, когато се сменят
  useEffect(() => {
    cb.current = props;
  });

  // сцената: веднъж при монтиране, освобождава всичко при демонтиране
  useEffect(() => {
    const el = platno.current;
    if (!el) return;
    const skrii = () => {
      if (koren.current) koren.current.style.display = "none";
    };
    let m: Motor;
    try {
      m = new Motor(
        el,
        {
          gotovo: () => cb.current.onGotovo(),
          greshka: () => {
            skrii();
            cb.current.onGreshka();
          },
          videoKrai: () => cb.current.onVideoKrai(),
          blizak: (e) => setBlizak(e),
        },
        { kanava: st.kanava, preliv: st.preliv },
      );
    } catch {
      skrii();
      cb.current.onGreshka();
      return;
    }
    motor.current = m;
    const api: Scena3DApi = {
      snimka: () => m.snimka(),
      snimkaOt: (kade) => m.snimkaOt(kade),
      snimkiOt: (kade, s) => m.snimkiOt(kade, s),
    };
    cb.current.onApi?.(api);
    return () => {
      cb.current.onApi?.(null);
      motor.current = null;
      m.unishtozhi();
    };
  }, []);

  useEffect(() => {
    motor.current?.zadaiProekt(proekt, stil);
  }, [proekt, stil]);

  useEffect(() => {
    motor.current?.zadaiRezhim(rezhim);
  }, [rezhim]);

  useEffect(() => {
    motor.current?.zadaiRazmeri(razmeri);
  }, [razmeri]);

  // всяко ново натискане (n) лети отново, дори към същата стая
  const celStaia = cel?.staia ?? null;
  const celN = cel?.n ?? 0;
  useEffect(() => {
    if (celStaia && celN >= 0) motor.current?.letiDo(celStaia);
  }, [celStaia, celN]);

  useEffect(() => {
    motor.current?.zadaiVideo(video);
  }, [video]);

  const pokazhiHod = rezhim === "razhodka" && video === "spryano";

  const natisni = (p: Posoka) => (e: RPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* показалецът вече е пуснат */
    }
    motor.current?.drzhi(p, true);
  };
  const pusni = (p: Posoka) => () => motor.current?.drzhi(p, false);

  return (
    <div ref={koren} className={className ? `${st.koren} ${className}` : st.koren}>
      <div className={st.vatre}>
        <div ref={platno} className={st.platno} />
        {blizak && pokazhiHod ? (
          <div className={st.blizak} role="status">
            <div className={st.blizakGlava}>
              <strong>{blizak.zaglavie}</strong>
              <button type="button" className={st.blizakX} aria-label="Затвори близкия план" onClick={() => motor.current?.krajBlizak(true)}>
                ✕
              </button>
            </div>
            <ul className={st.blizakRedove}>
              {blizak.redove.map((r) => (
                <li key={r.rolya + r.ime}>
                  <span>{r.rolya}</span>
                  {r.ime}
                  {r.marka ? ` · ${r.marka}` : ""}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {pokazhiHod ? (
          <div className={st.hod}>
            {BUTONI.map((b) => (
              <button
                key={b.p}
                type="button"
                className={st.btn}
                aria-label={b.aria}
                onPointerDown={natisni(b.p)}
                onPointerUp={pusni(b.p)}
                onPointerCancel={pusni(b.p)}
                onLostPointerCapture={pusni(b.p)}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  // Enter/интервал от клавиатурата: една крачка
                  if (e.detail === 0) motor.current?.stapka(b.p);
                }}
              >
                <span className={st.strelka} aria-hidden="true">
                  {b.strelka}
                </span>
                <span className={st.dumi}>{b.dumi}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
