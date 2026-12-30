import { ReshiPokana } from "@/components/afiliat/AdminFormi";
import type { Pokana } from "@/lib/afiliat/ekip";
import { dataSofia } from "@/lib/afiliat/rules";

/** „👥 Чакат твоето решение“: партньор иска в екипа си човек, който вече има профил. */
export function EkipPokani({ pokani, imena }: { pokani: Pokana[] | null; imena: ReadonlyMap<string, string> }) {
  if (pokani && pokani.length === 0) return null;
  return (
    <section id="ekip-chakat" className="cc-panel scroll-mt-24 p-4" aria-label="Екипи: чакат твоето решение">
      <h2 className="font-display text-base font-semibold">👥 Чакат твоето решение{pokani ? ` (${pokani.length})` : ""}</h2>
      {!pokani ? (
        <p className="mt-1 text-sm text-rose-300">Поканите не се заредиха. Ако миграцията 20261230120000_afiliat_ekip.sql още не е пусната, таблицата я няма.</p>
      ) : (
        <ul className="divide-y divide-white/10">
          {pokani.map((p) => {
            const kani = imena.get(p.afiliat_id) ?? "партньор";
            const chovek = (p.profil_id && imena.get(p.profil_id)) || p.ime;
            return (
              <li key={p.id} className="flex flex-col gap-2 py-3 text-sm">
                <p>
                  <b>{kani}</b> иска <b>{chovek}</b> в екипа си · {p.phone} · {dataSofia(p.created_at)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <ReshiPokana id={p.id} kakvo="slozhi" nadpis={`✅ Сложи под ${kani}`} />
                  <ReshiPokana id={p.id} kakvo="otkazhi" nadpis="Откажи" />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
