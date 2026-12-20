/* =====================================================================
   Scena3D — малка 3D макета, която показва смисъла на услуга или процес
   (20.12.2026, Ивайло: „по-малко за четене, повече за гледане").

   <Scena3D vid="glas" razmer="karta" />
   - vid     коя сцена (components/scena3d/sceni.tsx);
   - razmer  karta (в картите на услугите), lenta (широка ивица),
             golyama (в героя на страница), malka (до заглавие);
   - ton     zeleno (светлата начална), noshtno (тъмнозелените секции),
             tamno (тъмните страници в циан и виолет).
   Чист CSS 3D + един общ наблюдател; без WebGL. Декоративна е: aria-hidden,
   без събития. Височината е фиксирана → CLS 0. Стиловете: scena3d-*.css.
   ===================================================================== */
import "./scena3d-osnova.css";
import "./scena3d-ui.css";
import "./scena3d-sceni-a.css";
import "./scena3d-sceni-b.css";
import "./scena3d-stranici.css";
import { SCENI, type Vid3D } from "./sceni";
import { Scena3DPazach } from "./Scena3DPazach";

export type { Vid3D };

export function Scena3D({
  vid,
  razmer = "karta",
  ton = "zeleno",
  className,
}: {
  vid: Vid3D;
  razmer?: "karta" | "lenta" | "golyama" | "malka";
  ton?: "zeleno" | "noshtno" | "tamno";
  className?: string;
}) {
  const s = SCENI[vid];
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
