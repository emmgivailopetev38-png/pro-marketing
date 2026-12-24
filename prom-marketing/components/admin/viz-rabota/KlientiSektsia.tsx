import "./rabota.css";

import { Lenti } from "@/components/admin/viz/Lenti";
import { Prasten } from "@/components/admin/viz/Prasten";
import { RekaLenta } from "@/components/admin/viz/RekaLenta";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { eTrevoga, koyMalchi, lentaPoEtapi, tishina, tishinaTekst, type Aktivnosti, type KlientRed } from "@/lib/admin/viz-rabota/klienti";
import { IME_ETAP, prastenNaEtap } from "@/lib/admin/viz-rabota/obshto";
import type { ContactStage } from "@/lib/contacts/types";
import { Panel } from "./Panel";
import { Sgavaemo } from "./Sgavaemo";

/** Над списъка с клиенти: хората по етапи (етапът е същият филтър като чиповете) и кой мълчи. */
export function KlientiSektsia({
  rows,
  aktivnosti,
  dnes,
  etap,
  naEtap,
  samoSImeil,
}: {
  rows: KlientRed[];
  aktivnosti: Aktivnosti;
  dnes: number;
  etap: string;
  naEtap: (etap: string) => void;
  samoSImeil?: boolean;
}) {
  const l = lentaPoEtapi(rows, samoSImeil);
  const m = koyMalchi(rows, aktivnosti, dnes, 4);
  /* Долната граница на реда е височината му с готовия панел „Кой мълчи“ (мерена на 1440 и 1920 px):
     така таблицата не слиза, когато дойдат записите. */
  return (
    <div className="grid items-stretch gap-5 min-[1400px]:min-h-[510px] min-[1400px]:grid-cols-[minmax(0,3fr)_minmax(0,1fr)] min-[1700px]:min-h-[450px]">
      <Panel etiket="Клиенти по етапи">
        <VizRamka zaglavie={l.zaglavie} pod={rows.length ? l.pod : undefined} tablica={rows.length ? l.tablica : undefined} prazno={rows.length ? null : "Още няма контакти. Първият лийд ще се появи тук."}>
          <RekaLenta className="rab-sedem" etiket="Клиенти по етапи" etapi={l.etapi} aktiven={etap} naIzbor={(k) => naEtap(k === etap ? "all" : k)} />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={aktivnosti.zaredeni ? m.zaglavie : "Кой мълчи най-дълго"}>
        <Panel etiket="Кой мълчи най-дълго">
          {aktivnosti.zaredeni ? (
            <VizRamka zaglavie={m.zaglavie} pod={m.pod} prazno={m.lenti.length ? null : "Няма сделка, която да чака отговор."}>
              <Lenti izvod={m.zaglavie} lenti={m.lenti} format="dni" />
            </VizRamka>
          ) : (
            <VizRamka zaglavie="Кой мълчи най-дълго" pod="Зареждам последните записи…">
              <div className="rab-malchi-chaka" aria-hidden />
            </VizRamka>
          )}
        </Panel>
      </Sgavaemo>
    </div>
  );
}

/** Клетката „Тишина“: дни от последния запис, дължината е до 30 дни. */
export function TishinaKletka({ red, aktivnosti, dnes }: { red: KlientRed; aktivnosti: Aktivnosti; dnes: number }) {
  const t = tishina(red, aktivnosti, dnes);
  /* „…“ е „още се чете“; сметне ли се зле само този ред, клетката остава празна. */
  if (!t) return aktivnosti.zaredeni ? null : <span className="text-[var(--color-text-tertiary)]">…</span>;
  const trevoga = eTrevoga(red, t);
  return (
    <span className="rab-tishina" data-trevoga={trevoga || undefined} title={trevoga ? "Отворена сделка без запис над 5 дни" : "Дни от последния запис в картона"}>
      <span aria-hidden>
        <i style={{ width: `${Math.min(100, (t.dni / 30) * 100)}%` }} />
      </span>
      {tishinaTekst(t)}
    </span>
  );
}

/** Името на етапа с пръстен за напредъка, за да се различава и по форма. */
export function EtapSPrasten({ stage }: { stage: ContactStage }) {
  return (
    <span className="rab-chip">
      <Prasten {...prastenNaEtap(stage)} razmer={14} />
      {IME_ETAP[stage]}
    </span>
  );
}
