/* =====================================================================
   Scena3D — малка 3D макета, която показва смисъла на услуга или процес
   (20.12.2026, Ивайло: „по-малко за четене, повече за гледане").

   <Scena3D vid="glas" razmer="karta" />
   - vid     коя сцена (components/scena3d/sceni.tsx);
   - razmer  karta (в картите на услугите), lenta (широка ивица),
             golyama (в героя на страница), malka (до заглавие);
   - ton     zeleno (светлата начална), noshtno (тъмнозелените секции),
             tamno (тъмните страници в циан и виолет), zlato (черните
             страници с жълто), lilavo (светлата страница на курса).
   Чист CSS 3D + един общ наблюдател; без WebGL. Декоративна е: aria-hidden,
   без събития. Височината е фиксирана → CLS 0. Стиловете: scena3d-*.css.
   ===================================================================== */
import type { CSSProperties } from "react";
import "./scena3d-osnova.css";
import "./scena3d-ui.css";
import "./scena3d-sceni-a.css";
import "./scena3d-sceni-b.css";
import "./scena3d-stranici.css";
import "./maket/maket-osnova.css";
import "./maket/maket-ui.css";
import "./maket/maket-dvijenie.css";
import "./maket/maket-istorii.css";
import "./maket/maket-ui2.css";
import "./maket/maket-tonove.css";
import "./glava3d.css";
import { SCENI, type Vid3D } from "./sceni";
import { Scena3DPazach } from "./Scena3DPazach";
import { Plot, Senki } from "./maket/chasti";

export type { Vid3D };
export type Ton3D = "zeleno" | "noshtno" | "tamno" | "zlato" | "lilavo";

export function Scena3D({
  vid,
  razmer = "karta",
  ton = "zeleno",
  className,
}: {
  vid: Vid3D;
  razmer?: "karta" | "lenta" | "golyama" | "malka";
  ton?: Ton3D;
  className?: string;
}) {
  const s = SCENI[vid];
  if (s.mk) {
    const { fw, fh, mx, my, sn } = s.mk;
    return (
      <div
        aria-hidden
        data-s3={vid}
        className={`s3 s3-mk s3--${razmer} s3-ton-${ton}${className ? ` ${className}` : ""}`}
      >
        <div className="mk-kamera" style={{ "--fw": fw, "--fh": fh, "--mx": mx, "--my": my } as CSSProperties}>
          <div className="mk-masa" style={{ "--pw": s.pw, "--pd": s.pd } as CSSProperties}>
            <i className="mk-zem" />
            <Plot x={0} y={0} z={-9} w={s.pw} d={s.pd} h={9} r={14} t="n" c="mk-osnova" />
            <Senki s={sn} />
            {s.telo}
          </div>
        </div>
        <Scena3DPazach />
      </div>
    );
  }
  return (
    <div
      aria-hidden
      data-s3={vid}
      className={`s3 s3--${razmer} s3-ton-${ton}${className ? ` ${className}` : ""}`}
    >
      <div className="s3-kamera">
        <div className="s3-pod" style={{ ["--pw" as string]: s.pw, ["--pd" as string]: s.pd }}>
          {s.telo}
        </div>
      </div>
      {s.nad}
      <Scena3DPazach />
    </div>
  );
}
