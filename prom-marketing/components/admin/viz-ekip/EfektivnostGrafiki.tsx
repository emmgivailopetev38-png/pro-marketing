import { Lenti } from "@/components/admin/viz/Lenti";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { poDni, tseli } from "@/lib/admin/viz-ekip/efektivnost";
import type { EfektivnostData } from "@/lib/crm/efektivnost-data";
import { chislo, denSofia, procent } from "@/lib/viz/format";

/** Целите на личната работа и чуванията по дни. */
export function EfektivnostGrafiki({ data }: { data: EfektivnostData }) {
  const c = tseli(data);
  const d = poDni(data, denSofia(data.to));
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="cc-panel min-w-0 p-5">
        <VizRamka
          zaglavie={c.zaglavie}
          pod={c.prazno ? undefined : "Чертата е целта. Под нея лентата е в корал."}
          tablica={c.tablica}
          prazno={c.prazno}
        >
          <Lenti izvod={c.izvod} lenti={c.lenti} maks={100} format={(n) => procent(n, 0)} />
        </VizRamka>
      </section>
      <Sgavaemo nadpis={d.zaglavie}>
        <section className="cc-panel min-w-0 p-5">
          <VizRamka
            zaglavie={d.zaglavie}
            pod={d.prazno ? undefined : `Разговори и срещи ден по ден, последните ${data.days} дни.`}
            legenda={[
              { ime: "Работен ден", cvyat: "var(--viz-voda)" },
              { ime: "Събота и неделя", cvyat: "var(--viz-neutral)" },
            ]}
            tablica={d.tablica}
            prazno={d.prazno}
          >
            <Stalbove
              izvod={d.izvod}
              vid="natrupani"
              serii={[
                { ime: "Работен ден", cvyat: "var(--viz-voda)" },
                { ime: "Събота и неделя", cvyat: "var(--viz-neutral)" },
              ]}
              stalbove={d.stalbove}
              sredno={d.sredno > 0 ? { stoinost: d.sredno, nadpis: `средно ${chislo(d.sredno, 1)}` } : undefined}
              nezavarshen={d.nezavarshen}
              format={(n) => (Number.isInteger(n) ? chislo(n) : "")}
              visochina={200}
            />
          </VizRamka>
        </section>
      </Sgavaemo>
    </div>
  );
}
