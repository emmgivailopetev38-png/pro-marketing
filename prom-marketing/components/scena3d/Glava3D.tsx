/* =====================================================================
   Глава на секция + 3D макет до нея (22.12.2026, Ивайло: „абсолютно всяка
   секция… да е 3D“).

   <Glava3D vid="otziv">
     <div className="v2-head">…</div>
   </Glava3D>

   На ПК текстът е вляво, макетът вдясно; на телефон макетът е ПОД текста,
   затова заглавието и призивът остават горе. Височината е запазена (CLS 0).
   В клиентски компонент се ползва само разметката .s3-glava, а макетът идва
   от сървърната страница като проп `scena`: така сцените не влизат в JS.
   ===================================================================== */
import type { ReactNode } from "react";
import { Scena3D, type Ton3D, type Vid3D } from "./Scena3D";

export function Glava3D({
  vid,
  ton = "zeleno",
  className,
  children,
}: {
  vid: Vid3D;
  ton?: Ton3D;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`s3-glava${className ? ` ${className}` : ""}`}>
      <div className="s3-glava-tekst">{children}</div>
      <Panel3D vid={vid} ton={ton} />
    </div>
  );
}

/** Макетът в рамка: за подаване като `scena` към клиентски компонент. */
export function Panel3D({ vid, ton = "zeleno", className }: { vid: Vid3D; ton?: Ton3D; className?: string }) {
  return <Scena3D vid={vid} ton={ton} razmer="karta" className={`s3-panel${className ? ` ${className}` : ""}`} />;
}
