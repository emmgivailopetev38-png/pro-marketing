import { ChevronDown } from "lucide-react";

import { Toplinna } from "@/components/admin/viz/Toplinna";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { Eli } from "@/lib/admin/tablo/ekip";
import { DNI, DNI_PALNI, DO_CHAS, OT_CHAS, type Ritam } from "@/lib/admin/tablo/ritam";
import { broi, chislo, procent } from "@/lib/viz/format";

import { Chislo, NESMETNATO, Vrazka } from "./Obshti";

const CHASOVE = Array.from({ length: DO_CHAS - OT_CHAS + 1 }, (_, i) => i + OT_CHAS);

/** Кога се работи: ден × час по София. */
function RitamGrafika({ r }: { r: Ritam | null }) {
  if (!r) return <VizRamka zaglavie="Кога се работи" prazno={NESMETNATO}>{null}</VizRamka>;
  return (
    <VizRamka
      zaglavie={r.vrah ? `Най-много се работи ${r.vrah.tekst}` : "Кога се работи"}
      pod={r.obshto ? `${broi(r.obshto, "обаждане, имейл или среща", "обаждания, имейли и срещи")} за 60 дни${r.izvan ? `, от тях ${chislo(r.izvan)} преди ${OT_CHAS} или след ${DO_CHAS} часа` : ""}` : undefined}
      prazno={r.vrah ? null : "Още няма записани обаждания, имейли и срещи"}
      tablica={r.vrah ? { kolony: ["Ден", ...CHASOVE.map((h) => `${h} ч.`)], redove: r.broi.map((x, i) => [DNI_PALNI[i], ...x]) } : undefined}
    >
      <Toplinna
        izvod={r.vrah ? `Най-много се работи ${r.vrah.tekst}` : "Няма данни"}
        redove={DNI} redovePalni={DNI_PALNI} kolony={CHASOVE.map(String)} kolonyPalni={CHASOVE.map((h) => `${h} часа`)}
        stoinosti={r.broi} sega={r.sega} legenda={{ malko: "тихо", mnogo: "натоварено" }} red={24}
      />
    </VizRamka>
  );
}

/** Сгънато: двата извода се четат в самия ред, картата и числата са вътре. */
export function RitamIEli({ r, eli }: { r: Ritam | null; eli: Eli | null }) {
  const redEli = !eli ? "Ели: не се зареди" : eli.nabirania ? `Ели днес: ${broi(eli.nabirania, "набиране", "набирания")}` : "Ели днес още не е звъняла";
  return (
    <details className="cc-panel tbl-sgunato">
      <summary>
        <ChevronDown size={18} aria-hidden /> Кога се работи <small>{r?.vrah ? `най-много ${r.vrah.tekst}` : r ? "още няма данни" : "не се зареди"}. {redEli}</small>
      </summary>
      <div className="tbl-sgunato-telo tbl-dve">
        <RitamGrafika r={r} />
        <EliDnes eli={eli} />
      </div>
    </details>
  );
}

function EliDnes({ eli }: { eli: Eli | null }) {
  return (
    <section className="tbl-eli" aria-labelledby="tbl-eli">
      <div className="tbl-glava">
        <h3 id="tbl-eli" className="tbl-h3">Ели, гласовият агент, днес</h3>
        <Vrazka href="/admin/zvanene">Към звъненето</Vrazka>
      </div>
      {eli ? (
        <div className="tbl-red">
          <Chislo ime="Набирания" stoinost={chislo(eli.nabirania)} />
          <Chislo ime="Разговори" stoinost={chislo(eli.razgovori)} />
          <Chislo ime="Вдигат" stoinost={eli.vdigat === null ? "няма" : procent(eli.vdigat, 0)} />
        </div>
      ) : (
        <p className="tbl-prazno">{NESMETNATO}</p>
      )}
    </section>
  );
}
