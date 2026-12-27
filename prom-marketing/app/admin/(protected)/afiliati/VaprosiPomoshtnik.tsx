import { MahniButon, OtgovorForma } from "@/components/afiliat/AdminVaprosi";
import type { VaprosAdmin, VaprosiZaAdmina } from "@/lib/afiliat/pomoshtnik/zapis";
import { dataSofia } from "@/lib/afiliat/rules";

/** „💬 Въпроси към помощника“ на /admin/afiliati: какво чака отговор и какво помощникът още не знае. */
export function VaprosiPomoshtnik({ v }: { v: VaprosiZaAdmina }) {
  return (
    <section id="vaprosi" className="cc-panel scroll-mt-24 space-y-5 p-4" aria-label="Въпроси към помощника">
      <div>
        <h2 className="font-display text-base font-semibold">💬 Въпроси към помощника</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">Отговориш ли веднъж, помощникът го казва на всички, които питат същото.</p>
      </div>
      {!v.zaredeni ? (
        <p className="text-sm text-rose-300">Въпросите не се заредиха. Ако миграцията 20261227120000_afiliat_vaprosi.sql още не е пусната, таблицата я няма.</p>
      ) : (
        <>
          <div>
            <h3 className="text-sm font-semibold">Чакат твоя отговор ({v.chakashti.length})</h3>
            {v.chakashti.length ? (
              <ul className="divide-y divide-white/10">
                {v.chakashti.map((x) => (
                  <li key={x.id} id={`vapros-${x.id}`} className="flex scroll-mt-24 flex-col gap-2 py-3">
                    <Vapros x={x} />
                    <OtgovorForma id={x.id} tekst={x.tekst} liche />
                    <MahniButon id={x.id} nadpis="Не е за отговор" />
                  </li>
                ))}
              </ul>
            ) : (
              <Prazno>Никой не чака отговор.</Prazno>
            )}
          </div>

          <details>
            <summary className="cursor-pointer text-sm font-semibold">Не разбра ({v.nerazbrani.length})</summary>
            {v.nerazbrani.length ? (
              <ul className="divide-y divide-white/10">
                {v.nerazbrani.map((x) => (
                  <li key={x.id} className="flex flex-col gap-2 py-3">
                    <Vapros x={x} />
                    <details>
                      <summary className="cursor-pointer text-sm text-[var(--color-accent-cyan)]">Отговори</summary>
                      <div className="mt-2">
                        <OtgovorForma id={x.id} tekst={x.tekst} />
                      </div>
                    </details>
                    <MahniButon id={x.id} nadpis="Махни" />
                  </li>
                ))}
              </ul>
            ) : (
              <Prazno>Разбрал е всичко, което са го питали.</Prazno>
            )}
          </details>

          <details>
            <summary className="cursor-pointer text-sm font-semibold">Най-питани теми</summary>
            {v.temi.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {v.temi.map((t) => (
                  <span key={t.tema} className="cc-chip">
                    {t.tema} <b>{t.broi}</b>
                  </span>
                ))}
              </div>
            ) : (
              <Prazno>Още няма въпроси.</Prazno>
            )}
          </details>

          <details>
            <summary className="cursor-pointer text-sm font-semibold">Допълненията ({v.dopalnenia.length})</summary>
            {v.dopalnenia.length ? (
              <ul className="divide-y divide-white/10">
                {v.dopalnenia.map((d) => (
                  <li key={d.id} className="flex flex-col gap-2 py-3">
                    <p className="whitespace-pre-line break-words text-sm font-semibold">{d.tekst}</p>
                    <OtgovorForma id={d.id} tekst={d.tekst} otgovor={d.otgovor} oshte={d.oshte} dopalnenie />
                    <MahniButon id={d.id} nadpis="Махни от базата" otBazata />
                  </li>
                ))}
              </ul>
            ) : (
              <Prazno>Тук влизат отговорите с отметка „Важи за всички“.</Prazno>
            )}
          </details>
        </>
      )}
    </section>
  );
}

function Vapros({ x }: { x: VaprosAdmin }) {
  return (
    <div>
      <p className="whitespace-pre-line break-words text-sm">{x.tekst}</p>
      <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">
        {x.koi} · {dataSofia(x.created_at)}
      </p>
    </div>
  );
}

function Prazno({ children }: { children: string }) {
  return <p className="mt-1 text-sm text-[var(--color-text-tertiary)]">{children}</p>;
}
