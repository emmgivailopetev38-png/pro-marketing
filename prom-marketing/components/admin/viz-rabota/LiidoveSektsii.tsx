import "./rabota.css";

import { Kofi } from "@/components/admin/viz/Kofi";
import { Lenti } from "@/components/admin/viz/Lenti";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import type { metaPoDni, metaPoForma, noviPoDni } from "@/lib/admin/viz-rabota/liidove";
import type { chakatParvo, moiPoDni } from "@/lib/admin/viz-rabota/moi-novi";
import { DvaPanela, Panel } from "./Panel";
import { Sgavaemo } from "./Sgavaemo";

/** /admin/leads: лийдовете от Meta по дни и от коя форма идват. */
export function MetaLiidoveSektsia({ poDni, poForma }: { poDni: ReturnType<typeof metaPoDni>; poForma: ReturnType<typeof metaPoForma> }) {
  return (
    <DvaPanela parvo="golyam">
      <Panel etiket="Лийдове по дни">
        <VizRamka zaglavie={poDni?.zaglavie ?? "Още няма лийдове"} pod={poDni?.pod} tablica={poDni?.tablica} prazno={poDni ? null : "Добави източник и натисни „Синхронизирай сега“."}>
          {poDni ? <Stalbove izvod={poDni.zaglavie} serii={[{ ime: "Лийдове", cvyat: "var(--iz-meta)" }]} stalbove={poDni.stalbove} sredno={poDni.sredno} nezavarshen visochina={190} /> : null}
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={poForma.zaglavie}>
        <Panel etiket="Лийдове по форма">
          <VizRamka zaglavie={poForma.zaglavie} pod={poForma.lenti.length ? poForma.pod : undefined} prazno={poForma.lenti.length ? null : "Тук ще се вижда коя форма носи хората."}>
            <Lenti izvod={poForma.zaglavie} lenti={poForma.lenti} cvyat="var(--iz-meta)" pokazhi={5} />
          </VizRamka>
        </Panel>
      </Sgavaemo>
    </DvaPanela>
  );
}

type PoDni = ReturnType<typeof noviPoDni>;

function PoDniIIztochnik({ d, prazno, visochina }: { d: PoDni; prazno: string; visochina: number }) {
  return (
    <VizRamka zaglavie={d.zaglavie} pod={d.obshto ? d.pod : undefined} legenda={d.serii.length > 1 ? d.serii.map((s) => ({ ime: `${s.ime} ${s.broi}`, cvyat: s.cvyat })) : undefined} tablica={d.obshto ? d.tablica : undefined} prazno={d.obshto ? null : prazno}>
      <Stalbove izvod={d.zaglavie} vid="natrupani" serii={d.serii} stalbove={d.stalbove} nezavarshen chisla visochina={visochina} />
    </VizRamka>
  );
}

/** /admin/new-leads: новите за седем дни по източник. */
export function NoviSektsia({ danni }: { danni: PoDni }) {
  return (
    <Panel etiket="Нови по дни">
      <PoDniIIztochnik d={danni} prazno="Последните седем дни са без нов човек." visochina={170} />
    </Panel>
  );
}

/** /admin/moi-novi: кой чака първо обаждане и откъде идват новите. */
export function MoiNoviSektsia({ chakat, poDni }: { chakat: ReturnType<typeof chakatParvo>; poDni: ReturnType<typeof moiPoDni> }) {
  return (
    <DvaPanela>
      <Panel etiket="Чакат първо обаждане">
        <VizRamka
          zaglavie={chakat.zaglavie}
          pod={chakat.broi ? "По това преди колко дни е дошъл човекът." : undefined}
          tablica={chakat.broi ? chakat.tablica : undefined}
          prazno={chakat.broi ? null : "На всеки отворен нов вече си звънял."}
          deistvie={chakat.href ? <a href={chakat.href} className="rab-link">Към хората</a> : undefined}
        >
          <Kofi izvod={chakat.zaglavie} kofi={chakat.kofi} format="broi" />
        </VizRamka>
      </Panel>
      <Sgavaemo nadpis={poDni.zaglavie}>
        <Panel etiket="Твоите нови по дни">
          <PoDniIIztochnik d={poDni} prazno="Последните две седмици са без нов човек за теб." visochina={150} />
        </Panel>
      </Sgavaemo>
    </DvaPanela>
  );
}
