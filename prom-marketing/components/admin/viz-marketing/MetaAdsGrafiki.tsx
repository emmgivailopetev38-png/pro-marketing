import Link from "next/link";

import { Liniya } from "@/components/admin/viz/Liniya";
import { Stalbove } from "@/components/admin/viz/Stalbove";
import { VizRamka } from "@/components/admin/viz/VizRamka";
import { Sgavaemo } from "@/components/admin/viz-rabota/Sgavaemo";
import type { MetaGrupa } from "@/lib/admin/viz-marketing/meta-ads";
import { pari } from "@/lib/admin/viz-marketing/pari";
import { chislo } from "@/lib/viz/format";

const PODNADPIS = "mb-1 text-sm font-semibold text-[var(--color-text-secondary)]";
const VISOCHINA = 150;

/**
 * Разход, лийдове и цена на лийд по дни, една до друга. По един панел за всеки акаунт и валута;
 * нашият е отворен, останалите са свити до извода си. Колона на ден води към реда му в „История“.
 */
export function MetaAdsGrafiki({ grupi, smeseni = 0 }: { grupi: MetaGrupa[]; smeseni?: number }) {
  if (!grupi.length) {
    return (
      <section className="cc-panel p-5">
        <VizRamka zaglavie="Още няма дни за рисуване" prazno="Щом влезе първата сутрешна справка, тук ще видиш разхода и лийдовете по дни.">
          {null}
        </VizRamka>
      </section>
    );
  }
  return (
    <div className="space-y-5">
      <Akaunt g={grupi[0]} />
      {grupi.slice(1).map((g) => (
        <Sgavaemo key={g.kluch} vinagi nadpis={`${g.ime}: ${g.zaglavie}`}>
          <Akaunt g={g} />
        </Sgavaemo>
      ))}
      {smeseni ? (
        <p className="text-sm text-[var(--color-text-tertiary)]">
          {smeseni === 1 ? "1 ред със смесена валута не влиза в графиките. Остава" : `${chislo(smeseni)} реда със смесена валута не влизат в графиките. Остават`} в таблицата отдолу.
        </p>
      ) : null}
    </div>
  );
}

function Akaunt({ g }: { g: MetaGrupa }) {
  const suma = (n: number) => pari(n, g.valuta);
  const cena = (n: number) => pari(n, g.valuta, 2);
  const stalbove = (stoinost: (d: MetaGrupa["dni"][number]) => number) =>
    g.dni.map((d) => ({ ime: d.imaSpravka ? d.ime : `${d.ime}, без справка`, kratko: d.ime, stoinosti: [stoinost(d)], href: d.imaSpravka ? `#den-${d.den}` : undefined }));
  const imaCena = g.dni.filter((d) => d.cena !== null).length >= 3;
  return (
    <section className="cc-panel min-w-0 p-5">
      <VizRamka
        zaglavie={g.zaglavie}
        pod={g.pod}
        deistvie={
          <Link href="/admin/ads" className="cc-btn" prefetch={false}>
            Кампаниите
          </Link>
        }
        tablica={{
          kolony: ["Ден", "Разход", "Лийдове", "Цена на лийд"],
          redove: g.dni.filter((d) => d.imaSpravka).map((d) => [d.ime, cena(d.razhod), chislo(d.liidove), d.cena === null ? "няма" : cena(d.cena)]),
        }}
      >
        <div className={`grid gap-5 ${imaCena ? "xl:grid-cols-3" : "xl:grid-cols-2"}`}>
          <div className="min-w-0">
            <p className={PODNADPIS}>Разход на ден</p>
            <Stalbove
              izvod={`Разход по дни, общо ${suma(g.razhod)}`}
              serii={[{ ime: "Разход", cvyat: "var(--viz-razhod)" }]}
              stalbove={stalbove((d) => d.razhod)}
              format={g.valuta === "EUR" ? "evro" : suma}
              visochina={VISOCHINA}
              nezavarshen={g.nezavarshen}
            />
          </div>
          <Sgavaemo vatre nadpis={imaCena ? "Лийдове и цена на лийд по дни" : "Лийдове по дни"} className={imaCena ? "xl:col-span-2" : ""}>
            <div className={`grid gap-5 ${imaCena ? "xl:grid-cols-2" : ""}`}>
              <div className="min-w-0">
                <p className={PODNADPIS}>Лийдове на ден</p>
                <Stalbove
                  izvod={`Лийдове по дни, общо ${chislo(g.liidove)}`}
                  serii={[{ ime: "Лийдове", cvyat: "var(--viz-voda)" }]}
                  stalbove={stalbove((d) => d.liidove)}
                  format="broi"
                  visochina={VISOCHINA}
                  nezavarshen={g.nezavarshen}
                />
              </div>
              {imaCena ? (
                <div className="min-w-0">
                  <p className={PODNADPIS}>Цена на един лийд за деня</p>
                  <Liniya
                    izvod={g.cena === null ? "Цена на лийд по дни" : `Средно ${cena(g.cena)} на лийд`}
                    etiketi={g.dni.map((d) => d.ime)}
                    serii={[{ ime: "Цена на лийд", cvyat: "var(--viz-razhod-linia)", stoinosti: g.dni.map((d) => d.cena) }]}
                    prag={g.prag === null ? undefined : { stoinost: g.prag, nadpis: `праг ${suma(g.prag)}`, losho: true }}
                    format={g.valuta === "EUR" ? "evro2" : suma}
                    visochina={VISOCHINA}
                    nezavarshen={g.nezavarshen}
                  />
                </div>
              ) : null}
            </div>
          </Sgavaemo>
        </div>
      </VizRamka>
    </section>
  );
}
