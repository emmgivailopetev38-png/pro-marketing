"use client";

/* 3D залата: React държи само кутията и бутоните; three.js е в motor.ts и рисува
   само когато нещо се движи. */

import { useEffect, useRef, useState } from "react";
import type { Gledka } from "./kamera";
import { Motor } from "./motor";
import type { Zali3DProps } from "./tipove";
import st from "./zali3d.module.css";

export type Zali3DVatreProps = Zali3DProps & { onGreshka?: () => void };

const GLEDKI: { g: Gledka; ime: string; opis: string }[] = [
  { g: "otzad", ime: "Вход", opis: "От вратата към екрана" },
  { g: "red", ime: "Последен ред", opis: "От последния ред към екрана" },
  { g: "tribuna", ime: "Сцена", opis: "От сцената към залата" },
  { g: "otgore", ime: "Отгоре", opis: "Цялата зала отгоре" },
];

export default function Zali3D(props: Zali3DVatreProps) {
  const { zala, podredba, gosti, ekstri, vlez } = props;
  const platno = useRef<HTMLDivElement>(null);
  const motor = useRef<Motor | null>(null);
  const cb = useRef(props);
  const posledenVlez = useRef(vlez);
  const [vatre, setVatre] = useState(false);
  const [gledka, setGledka] = useState<Gledka | null>("otzad");

  useEffect(() => {
    cb.current = props;
  });

  // сцената: веднъж при монтиране, освобождава всичко при демонтиране
  useEffect(() => {
    const el = platno.current;
    if (!el) return;
    let m: Motor;
    try {
      m = new Motor(
        el,
        {
          gotovo: () => {
            setVatre(true);
            cb.current.onGotovo?.();
          },
          greshka: () => cb.current.onGreshka?.(),
          svoboden: () => setGledka(null),
        },
        st.kanava,
        cb.current.zala,
      );
      const p = cb.current;
      m.zadai({ zala: p.zala, podredba: p.podredba, gosti: p.gosti, ekstri: p.ekstri });
      m.vlez();
    } catch {
      cb.current.onGreshka?.();
      return;
    }
    motor.current = m;
    return () => {
      motor.current = null;
      m.unishtozhi();
    };
  }, []);

  const { proektor, mikrofoni, flipchart, kafe } = ekstri;
  useEffect(() => {
    motor.current?.zadai({ zala, podredba, gosti, ekstri: { proektor, mikrofoni, flipchart, kafe } });
  }, [zala, podredba, gosti, proektor, mikrofoni, flipchart, kafe]);

  // всяко увеличение на vlez пуска влизането наново
  useEffect(() => {
    if (vlez === posledenVlez.current) return;
    posledenVlez.current = vlez;
    setVatre(false);
    setGledka("otzad");
    motor.current?.vlez();
  }, [vlez]);

  const izberi = (g: Gledka) => {
    setGledka(g);
    motor.current?.gledka(g);
  };

  return (
    <div className={st.koren}>
      <div ref={platno} style={{ position: "absolute", inset: 0 }} />
      <span className={st.shema}>Схема по снимките, не точен план</span>
      <div className={vatre ? st.butoni : `${st.butoni} ${st.skrito}`} role="group" aria-label="Гледна точка">
        {GLEDKI.map((b) => (
          <button key={b.g} type="button" title={b.opis} tabIndex={vatre ? 0 : -1} aria-pressed={gledka === b.g} className={gledka === b.g ? `${st.btn} ${st.aktiven}` : st.btn} onClick={() => izberi(b.g)}>
            {b.ime}
          </button>
        ))}
      </div>
    </div>
  );
}
