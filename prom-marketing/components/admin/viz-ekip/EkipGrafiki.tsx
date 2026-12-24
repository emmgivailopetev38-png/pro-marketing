import Link from "next/link";

import { Lenti } from "@/components/admin/viz/Lenti";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import { natovarvane, noviLiidove, type EkipChovek, type Zadachi } from "@/lib/admin/viz-ekip/ekip";
import { broi, procent } from "@/lib/viz/format";

const SERII = [
  { ime: "В срок", cvyat: "var(--viz-voda)" },
  { ime: "Просрочени", cvyat: "var(--viz-trevoga)" },
];

/** Ред на човек: в срок и просрочени на една лента. Имената остават и на телефон. */
function Natovarvane({ izvod, lenti }: { izvod: string; lenti: ReturnType<typeof natovarvane>["lenti"] }) {
  return (
    <ul aria-label={izvod} className="divide-y divide-[var(--color-border-default)]">
      {lenti.map((l) => (
        <li key={l.id}>
          <Link href={l.href} prefetch={false} className="block rounded-md py-2 hover:bg-[var(--color-bg-hover)] sm:grid sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-3.5">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 sm:contents">
              <b className="text-[15px] font-semibold">{l.ime}</b>
              <span className="text-sm text-[var(--color-text-secondary)] sm:order-last sm:min-w-44 sm:text-right">
                {broi(l.otvoreni, "отворена", "отворени")}
                {l.prosrocheni ? <b className="text-[var(--adm-trevoga-tekst)]">, {broi(l.prosrocheni, "просрочена", "просрочени")}</b> : null}
              </span>
            </span>
            <span aria-hidden className="mt-1.5 flex h-3.5 gap-0.5 sm:mt-0">
              {l.vSrokProtsent > 0 ? <i className="block rounded-sm bg-[var(--viz-voda)]" style={{ width: `${l.vSrokProtsent}%` }} /> : null}
              {l.prosrocheniProtsent > 0 ? <i className="block rounded-sm bg-[var(--viz-trevoga)]" style={{ width: `${l.prosrocheniProtsent}%` }} /> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Накъде отива новият лийд и кой колко задачи носи. */
export function EkipGrafiki({
  members,
  taskCounts,
  pool,
  intake,
}: {
  members: EkipChovek[];
  taskCounts: Map<string, Zadachi>;
  pool: EkipChovek[];
  intake: Array<{ id: string }>;
}) {
  const l = noviLiidove(pool, intake);
  const z = natovarvane(members, taskCounts);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="cc-panel min-w-0 p-5">
        <VizRamka
          zaglavie={l.zaglavie}
          pod={l.prazno ? undefined : "Делът на всеки от новите лийдове от рекламите и сайта. Натисни човек за опашката му."}
          tablica={l.tablica}
          prazno={l.prazno}
        >
          <Lenti izvod={l.izvod} lenti={l.lenti} maks={100} format={(n) => procent(n, 0)} />
        </VizRamka>
      </section>
      <Sgavaemo nadpis={z.zaglavie}>
        <section className="cc-panel min-w-0 p-5">
          <VizRamka zaglavie={z.zaglavie} pod={z.prazno ? undefined : "Отворени задачи по човек. Натисни ред, за да ги видиш."} legenda={SERII} tablica={z.tablica} prazno={z.prazno}>
            <Natovarvane izvod={z.izvod} lenti={z.lenti} />
          </VizRamka>
        </section>
      </Sgavaemo>
    </div>
  );
}
