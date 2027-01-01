import Link from "next/link";
import type { KampaniaData } from "@/lib/team/kampania";
import { KAMPANIA_SASTOYANIE_LABEL, KAMPANIA_SASTOYANIE_TON } from "@/lib/team/kampania-rules";
import { fmtSofia } from "@/lib/team/time";
import { EK_CARD, EK_EMPTY, ekBadge } from "@/components/ekip/ui";
import { TB, num } from "@/components/ekip/dashboard/format";
import { ShowMeter } from "@/components/ekip/dashboard/ShowTablici";
import { SecHead } from "@/components/ekip/dashboard/Tip";

const KOD = "select-all break-all rounded-md bg-black/30 px-1.5 py-0.5 font-mono text-[13px] text-[var(--color-text-primary)]";

/** Нулата е бледа, за да изпъкват редовете с работа. */
function N({ v }: { v: number }) {
  return v === 0 ? <span className="text-[var(--color-text-tertiary)]">0</span> : <>{num(v)}</>;
}

/**
 * „📅 Календарът на кампанията“ (01.01.2027, за маркетинг екипа: „за да следим кой от къде е“).
 * Линкът за рекламите, бройките по източник и всеки записан с източника му.
 * `imena` — зрителят вижда ли хората зад числата (както /ekip/spisak): без него редовете са без име.
 */
export function KampaniaKalendar({ data, imena }: { data: KampaniaData | null; imena: boolean }) {
  return (
    <section className={EK_CARD} aria-label="Календарът на кампанията">
      <SecHead title="📅 Календарът на кампанията" sub="Кой се е записал през календара на кампанията в този период и откъде е дошъл." />
      {!data ? (
        <div className={EK_EMPTY}>Календарът на кампанията не се зареди — опитай пак след малко.</div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-sm text-[var(--color-text-secondary)]">
            <p>
              Линкът за рекламите и страниците: <code className={KOD}>{data.link}</code>
            </p>
            <p>
              За да се вижда откъде е човекът, добави име на източника накрая: <code className={KOD}>{data.link}?ot=vsl-1</code>. Всеки източник с
              различно име. Важат и стандартните <code className={KOD}>utm_source</code>, <code className={KOD}>utm_campaign</code>,{" "}
              <code className={KOD}>utm_content</code>.
            </p>
            <p>Часовете са общите свободни часове на консултантите. Срещата влиза в „Календар“ и в картона на човека, както всяка друга.</p>
          </div>

          {data.sreshti.length === 0 ? (
            <div className={EK_EMPTY}>Още никой не се е записал през календара на кампанията в този период.</div>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
                {[
                  { k: "Записани", v: data.obshto.zapisani },
                  { k: "Проведени", v: data.obshto.provedeni },
                  { k: "Затворени", v: data.obshto.zatvoreni },
                  { k: "Не дошли", v: data.obshto.neDoshli },
                  { k: "Предстоят", v: data.obshto.predstoyat },
                ].map((x) => (
                  <div key={x.k}>
                    <dt className="text-[13px] text-[var(--color-text-secondary)]">{x.k}</dt>
                    <dd className="text-2xl font-semibold tabular-nums text-[var(--color-text-primary)]">{num(x.v)}</dd>
                  </div>
                ))}
              </dl>

              <div className={`${TB.wrap} -mx-4 px-4`}>
                <table className={`${TB.table} min-w-[40rem]`}>
                  <caption className="sr-only">Записаните по източник</caption>
                  <thead>
                    <tr className="border-b border-white/10">
                      <th scope="col" className={TB.thFirst}>
                        Откъде
                      </th>
                      {["Записани", "Проведени", "Затворени", "Не дошли", "Предстоят", "Отменени", "Чакат изход", "Show-up"].map((k) => (
                        <th key={k} scope="col" className={TB.th}>
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {data.poEtiket.map((g) => (
                      <tr key={g.etiket} className="hover:bg-white/[0.04]">
                        <th scope="row" className={`${TB.tdFirst} max-w-[16rem] truncate font-normal text-[var(--color-text-primary)]`} title={g.etiket}>
                          {g.etiket}
                        </th>
                        <td className={`${TB.td} font-semibold text-[var(--color-text-primary)]`}>{num(g.zapisani)}</td>
                        <td className={TB.td}>
                          <N v={g.provedeni} />
                        </td>
                        <td className={TB.td}>
                          <N v={g.zatvoreni} />
                        </td>
                        <td className={TB.td}>
                          <N v={g.neDoshli} />
                        </td>
                        <td className={TB.td}>
                          <N v={g.predstoyat} />
                        </td>
                        <td className={TB.td}>
                          <N v={g.otmeneni} />
                        </td>
                        <td className={TB.td}>
                          <N v={g.bezIzhod} />
                        </td>
                        <td className={TB.td}>
                          <ShowMeter v={g.showRate} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className={`${TB.wrap} -mx-4 px-4`}>
                <table className={`${TB.table} min-w-[44rem]`}>
                  <caption className="sr-only">Всеки записан, най-новият най-горе</caption>
                  <thead>
                    <tr className="border-b border-white/10">
                      <th scope="col" className={TB.thFirst}>
                        Записан на
                      </th>
                      {imena ? (
                        <th scope="col" className={`${TB.th} text-left`}>
                          Човек
                        </th>
                      ) : null}
                      <th scope="col" className={`${TB.th} text-left`}>
                        Откъде
                      </th>
                      <th scope="col" className={TB.th}>
                        Среща
                      </th>
                      <th scope="col" className={`${TB.th} text-left`}>
                        Води
                      </th>
                      <th scope="col" className={TB.th}>
                        Статус
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {data.sreshti.map((m) => (
                      <tr key={m.id} className="hover:bg-white/[0.04]">
                        <th scope="row" className={`${TB.tdFirst} font-normal text-[var(--color-text-secondary)]`}>
                          {fmtSofia(m.zapisanNa)}
                        </th>
                        {imena ? (
                          <td className={`${TB.td} max-w-[16rem] truncate text-left`}>
                            <Link href={`/ekip/liid/sreshta/${m.id}`} className="font-medium text-[var(--color-text-primary)] underline-offset-2 hover:underline">
                              {m.ime}
                            </Link>
                            {m.biznes ? <span className="text-[var(--color-text-tertiary)]"> · {m.biznes}</span> : null}
                          </td>
                        ) : null}
                        <td className={`${TB.td} max-w-[18rem] truncate text-left`} title={m.podrobno || m.etiket}>
                          <span className="text-[var(--color-text-primary)]">{m.etiket}</span>
                          {m.podrobno ? <span className="block truncate text-xs text-[var(--color-text-tertiary)]">{m.podrobno}</span> : null}
                        </td>
                        <td className={`${TB.td} text-[var(--color-text-primary)]`}>{fmtSofia(m.sreshtaNa)}</td>
                        <td className={`${TB.td} text-left text-[var(--color-text-secondary)]`}>{m.vodi ?? "—"}</td>
                        <td className={TB.td}>
                          <span className={ekBadge(KAMPANIA_SASTOYANIE_TON[m.sastoyanie])}>{KAMPANIA_SASTOYANIE_LABEL[m.sastoyanie]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
