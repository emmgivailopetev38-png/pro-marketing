import "@/components/admin/viz-rabota/rabota.css";

import { RekaLenta } from "@/components/admin/viz/RekaLenta";
import { Toplinna } from "@/components/admin/viz/Toplinna";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { DNI_OT_SEDMICATA, DNI_PALNI, type ChatChasove, type ChatPotok } from "@/lib/admin/viz-marketing/chatbots";

/** Докъде стигат разговорите и кога пишат хората. */
export function ChatbotiGrafiki({ potok, chasove }: { potok: ChatPotok; chasove: ChatChasove }) {
  return (
    <div className={`grid items-stretch gap-5 ${potok.prazno ? "" : "xl:grid-cols-2"}`}>
      <section className="cc-panel min-w-0 p-5">
        <VizRamka zaglavie={potok.zaglavie} pod={potok.pod || undefined} prazno={potok.prazno} tablica={{ kolony: ["Стъпка", "Разговори", "Дял"], redove: potok.redove }}>
          <RekaLenta className={potok.etapi.length === 3 ? "rab-tri" : ""} etiket="От разговор до среща" etapi={potok.etapi} />
        </VizRamka>
      </section>
      {potok.prazno ? null : (
        <Sgavaemo nadpis={chasove.zaglavie}>
          <section className="cc-panel min-w-0 p-5">
            <VizRamka zaglavie={chasove.zaglavie} pod={chasove.pod} prazno={chasove.prazno} tablica={{ kolony: ["Час", ...DNI_OT_SEDMICATA], redove: chasove.tablica }}>
              <Toplinna
                izvod={chasove.zaglavie}
                redove={chasove.redove}
                redovePalni={DNI_PALNI}
                kolony={chasove.kolony}
                kolonyPalni={chasove.kolonyPalni}
                stoinosti={chasove.stoinosti}
                chisla
                red={24}
                legenda={{ malko: "тихо", mnogo: "пишат много" }}
              />
            </VizRamka>
          </section>
        </Sgavaemo>
      )}
    </div>
  );
}
