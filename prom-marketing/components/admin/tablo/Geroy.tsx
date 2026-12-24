import { Pazi } from "@/components/admin/predpazitel/Pazi";
import { Reka } from "@/components/admin/viz/Reka";
import type { TabloModel } from "@/lib/admin/tablo/model";
import { broi } from "@/lib/viz/format";

import { NESMETNATO, Vrazka } from "./Obshti";

/** Главното изречение и реката. Стои направо върху платното, без панел. Падне ли реката, изречението остава. */
export function Geroy({ m }: { m: Pick<TabloModel, "zaglavie" | "reka"> }) {
  return (
    <header className="tbl-geroy">
      <div className="tbl-geroy-tekst">
        <h1 className="cc-title font-display tbl-h1">{m.zaglavie.tekst}</h1>
        {m.zaglavie.pod.length ? <p>{m.zaglavie.pod.join(" ")}</p> : null}
      </div>
      <Pazi chast="Реката">{() => <Rekata r={m.reka} />}</Pazi>
    </header>
  );
}

/** Вътре са ВСИЧКИ нови контакти, и личните, и вписаните на ръка, затова думата е „контакти“, а не „лийдове“. */
function Rekata({ r }: { r: TabloModel["reka"] }) {
  if (!r) return <p className="tbl-prazno">{NESMETNATO}</p>;
  return (
    <Reka
      className={r.broi[0] ? undefined : "tbl-reka-prazna"}
      danni={r.danni}
      zaglavie={`${broi(r.broi[0], "нов контакт", "нови контакта")} за последните 30 дни`}
      pod="Всяка точка е един човек"
      prazno="Щом влезе първият контакт, тук ще потече реката до клиент."
      deistvie={<Vrazka href="/admin/konversii">Пълният анализ</Vrazka>}
    />
  );
}
