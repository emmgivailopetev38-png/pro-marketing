/* Началото на раздел: номерът от съдържанието, заглавието и сцената по смисъл.
   Номерата са същите като в „В това ръководство“, затова човек знае докъде е. */
import Image from "next/image";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { korica, type Kadar } from "@/lib/seo/korici";
import type { Vizia } from "./vizii";
import type { Vid3D } from "@/components/scena3d/sceni";

export function RazdelGlava({ nomer, h2, vizia }: { nomer?: number; h2: string; vizia?: Vizia }) {
  const k = vizia?.startsWith("k:") ? korica(vizia.slice(2) as Kadar) : null;
  return (
    <div className={`rk-glava${vizia ? "" : " is-bez"}`}>
      <div className="rk-glava-tekst">
        {nomer ? (
          <span className="rk-nomer" aria-hidden>
            {nomer}
          </span>
        ) : null}
        <h2 className="v2-title-plain">{h2}</h2>
      </div>
      {k ? (
        <span className="rk-glava-kadar">
          <Image src={k.src} alt={k.alt} width={k.width} height={k.height} sizes="(min-width: 1024px) 320px, 300px" />
        </span>
      ) : vizia ? (
        <Scena3D vid={vizia as Vid3D} className="rk-scena" />
      ) : null}
    </div>
  );
}
