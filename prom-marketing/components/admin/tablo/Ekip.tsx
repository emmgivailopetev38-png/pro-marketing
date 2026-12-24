import { ChevronDown } from "lucide-react";

import { Iskra } from "@/components/admin/viz/Iskra";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { bezEmodzhita, type Ekip as Danni } from "@/lib/admin/tablo/ekip";
import type { TabloModel } from "@/lib/admin/tablo/model";
import { broi, chislo, procent } from "@/lib/viz/format";

import { Chislo } from "./Obshti";
import { RekiNaHorata } from "./RekaNaChovek";

const VIDIMI = 6;

/** Изводът: набирания, записани срещи и сделки; без нито едно действие се казва направо. */
export function izvodEkip(e: Danni): string {
  const rabotyat = e.hora.filter((h) => !h.bezRabota).length;
  const sbor = (i: number) => e.hora.reduce((s, h) => s + h.stapki[i], 0);
  if (!rabotyat) return "Няма записана работа за 7 дни";
  return `${broi(sbor(0), "набиране", "набирания")}, ${broi(sbor(3), "записана среща", "записани срещи")}, ${broi(sbor(5), "сделка", "сделки")}`;
}

export function Ekip({ m }: { m: Pick<TabloModel, "ekip"> }) {
  const e = m.ekip;
  if (!e) {
    return (
      <section className="cc-panel p-5 tbl-shir-7">
        <h3 className="tbl-h3">Екипът за последните 7 дни</h3>
        <p className="tbl-prazno">Числата на екипа не се заредиха. Таблото им е на връзката горе.</p>
      </section>
    );
  }
  const oshte = e.hora.slice(VIDIMI);
  return (
    <section className="cc-panel p-5 tbl-shir-7">
      <VizRamka zaglavie={izvodEkip(e)} pod={`Последните 7 дни, ${e.period}, спрямо ${e.periodPredi}`}>
        {e.hora.length ? <RekiNaHorata id="tbl-h" hora={e.hora.slice(0, VIDIMI)} naiMnogo={e.naiMnogo} /> : <p className="tbl-prazno">Още няма хора с работа в екипа</p>}
        {oshte.length ? (
          <details className="tbl-oshte">
            <summary><ChevronDown size={16} aria-hidden /> <span>Още {broi(oshte.length, "човек", "души")}</span></summary>
            <RekiNaHorata id="tbl-ho" hora={oshte} naiMnogo={e.naiMnogo} />
          </details>
        ) : null}
      </VizRamka>
      <div className="tbl-red tbl-pet">
        {e.kpi.map((k) => (
          <Chislo
            key={k.kluch} ime={k.ime} pod={bezEmodzhita(k.pod) || undefined}
            title={`${k.ime}, предишните 7 дни: ${k.predi === null ? "няма" : k.vid === "procent" ? procent(k.predi, 0) : chislo(k.predi)}`}
            stoinost={k.stoinost === null ? "няма" : k.vid === "procent" ? procent(k.stoinost, 0) : chislo(k.stoinost)}
            promyana={{ vid: k.vid === "procent" ? "punktove" : "broi", stoinost: k.promyana, nagoreEDobre: k.nagoreEDobre }}
          >
            <Iskra izvod={`${k.ime} по дни`} stoinosti={k.hod} visochina={20} otNula />
          </Chislo>
        ))}
      </div>
    </section>
  );
}
