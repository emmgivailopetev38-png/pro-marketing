import { delPct, denLabel, type DnevnikCloser, type DnevnikDanni, type DnevnikSetter, type TablicaChisla } from "@/lib/team/otchet-rules";
import { EK_CARD, EK_EMPTY } from "@/components/ekip/ui";
import { TB, eur, num, pct } from "@/components/ekip/dashboard/format";
import { SecHead } from "@/components/ekip/dashboard/Tip";
import { SedmicaBar } from "./Chasti";
import { KopiraiTsv } from "./KlientskiChasti";
import type { OtchetNav } from "./nav";

const SKRITO = <span className="text-[var(--color-text-tertiary)]" title="Вижда го само човекът и мениджърът">·</span>;
const PRAZNO = <span className="text-[var(--color-text-tertiary)]">—</span>;
const TEKST = "min-w-[14rem] max-w-[22rem] whitespace-pre-line px-2.5 py-2 text-left align-top text-[13px] leading-snug";

function Tekst({ v, vizhda }: { v: string | null | undefined; vizhda: boolean }) {
  return <td className={TEKST}>{vizhda ? v || PRAZNO : SKRITO}</td>;
}

function Ime({ den, ime, bezOtchet, otTablicata }: { den: string; ime: string; bezOtchet: boolean; otTablicata: boolean }) {
  return (
    <th scope="row" className={`${TB.tdFirst} align-top font-normal`}>
      <span className="block text-xs tabular-nums text-[var(--color-text-tertiary)]">{denLabel(den)}</span>
      <span className="block text-[var(--color-text-primary)]">{ime}</span>
      {bezOtchet && <span className="block text-[11px] text-amber-300">без отчет</span>}
      {otTablicata && (
        <span className="block text-[11px] text-[var(--color-text-tertiary)]" title="Дописаното е дошло от таблицата на Рей (синхронът на 15 минути)">
          📄 от таблицата
        </span>
      )}
    </th>
  );
}

/** Числото от бутоните; ако в таблицата на Рей е писано друго — „⚠️ в таблицата: 3“ под него. */
function Broi({ n, t }: { n: number; t: number | undefined }) {
  return (
    <td className={`${TB.td} align-top`}>
      {num(n)}
      {t !== undefined && (
        <span className="block whitespace-nowrap text-[11px] text-amber-300" title="Писано на ръка в таблицата на Рей. Числото тук е от бутоните в CRM-а — оправи бутоните, ако таблицата е права.">
          ⚠️ в таблицата: {num(t)}
        </span>
      )}
    </td>
  );
}

const t = (x: TablicaChisla | null, k: keyof TablicaChisla) => x?.[k];

/** Листът „Setter EOD“ на Рей — колоните в същия ред. */
function SetterList({ redove }: { redove: DnevnikSetter[] }) {
  const cols = ["Набирания", "Свързани", "Съобщения", "Follow-up", "Записани", "Cash", "Revenue", "Оценка"];
  // Бележки в сетърския лист на Рей няма; колоната се показва само ако някой ги има (от таблицата).
  const imaBelezhki = redove.some((r) => r.zapis?.notes);
  return (
    <div className={`${TB.wrap} -mx-4 px-4`}>
      <table className={`${TB.table} min-w-[78rem]`}>
        <thead>
          <tr className="border-b border-white/10">
            <th scope="col" className={TB.thFirst}>
              Ден · име
            </th>
            {cols.map((c) => (
              <th key={c} scope="col" className={TB.th}>
                {c}
              </th>
            ))}
            <th scope="col" className={`${TB.th} text-left`}>
              Възражения
            </th>
            <th scope="col" className={`${TB.th} text-left`}>
              Трудности
            </th>
            {imaBelezhki && (
              <th scope="col" className={`${TB.th} text-left`}>
                Бележки
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {redove.map((r) => (
            <tr key={`${r.den}|${r.chovek.key}`} className="hover:bg-white/[0.04]">
              <Ime den={r.den} ime={r.chovek.name} bezOtchet={!r.zapis} otTablicata={!!r.zapis?.otTablicata} />
              <Broi n={r.avto.nabirania} t={t(r.tablica, "nabirania")} />
              <Broi n={r.avto.vdignali} t={t(r.tablica, "vdignali")} />
              <td className={`${TB.td} align-top`}>{r.zapis?.messagesSent != null ? num(r.zapis.messagesSent) : PRAZNO}</td>
              <Broi n={r.avto.followUp} t={t(r.tablica, "followUp")} />
              <Broi n={r.avto.zapisani} t={t(r.tablica, "zapisani")} />
              <td className={`${TB.td} align-top`}>{r.vizhdaPari ? (r.zapis?.cash != null ? eur(r.zapis.cash) : PRAZNO) : SKRITO}</td>
              <td className={`${TB.td} align-top`}>{r.vizhdaPari ? (r.zapis?.revenue != null ? eur(r.zapis.revenue) : PRAZNO) : SKRITO}</td>
              <td className={`${TB.td} align-top`}>{r.vizhdaTekst ? (r.zapis?.rating != null ? num(r.zapis.rating) : PRAZNO) : SKRITO}</td>
              <Tekst v={r.zapis?.objections} vizhda={r.vizhdaTekst} />
              <Tekst v={r.zapis?.struggles} vizhda={r.vizhdaTekst} />
              {imaBelezhki && <Tekst v={r.zapis?.notes} vizhda={r.vizhdaTekst} />}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Листът „Closer EOD“ на Рей — колоните в същия ред. */
function CloserList({ redove }: { redove: DnevnikCloser[] }) {
  return (
    <div className={`${TB.wrap} -mx-4 px-4`}>
      <table className={`${TB.table} min-w-[98rem]`}>
        <thead>
          <tr className="border-b border-white/10">
            <th scope="col" className={TB.thFirst}>
              Ден · име
            </th>
            {["Срещи", "Дошли", "Затворени", "Cash", "Revenue", "Оценка"].map((c) => (
              <th key={c} scope="col" className={TB.th}>
                {c}
              </th>
            ))}
            {["Възражения", "Трудности", "Бележки"].map((c) => (
              <th key={c} scope="col" className={`${TB.th} text-left`}>
                {c}
              </th>
            ))}
            {["Show-up", "DQ", "Качествени"].map((c) => (
              <th key={c} scope="col" className={TB.th}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {redove.map((r) => (
            <tr key={`${r.den}|${r.chovek.key}`} className="hover:bg-white/[0.04]">
              <Ime den={r.den} ime={r.chovek.name} bezOtchet={!r.zapis} otTablicata={!!r.zapis?.otTablicata} />
              <td className={`${TB.td} align-top`}>
                {num(r.avto.sreshti)}
                {r.avto.bezIzhod > 0 && (
                  <span className="ml-1 text-[11px] text-amber-300" title="Срещи с минал час без отбелязан изход">
                    ⚠️{r.avto.bezIzhod}
                  </span>
                )}
                {t(r.tablica, "sreshti") !== undefined && (
                  <span className="block whitespace-nowrap text-[11px] text-amber-300" title="Писано на ръка в таблицата на Рей. Числото тук е от бутоните в CRM-а.">
                    ⚠️ в таблицата: {num(t(r.tablica, "sreshti"))}
                  </span>
                )}
              </td>
              <Broi n={r.avto.dojdoha} t={t(r.tablica, "dojdoha")} />
              <Broi n={r.avto.zatvoreni} t={t(r.tablica, "zatvoreni")} />
              <td className={`${TB.td} align-top`}>{r.vizhdaPari ? (r.zapis?.cash != null ? eur(r.zapis.cash) : PRAZNO) : SKRITO}</td>
              <td className={`${TB.td} align-top`}>{r.vizhdaPari ? (r.zapis?.revenue != null ? eur(r.zapis.revenue) : PRAZNO) : SKRITO}</td>
              <td className={`${TB.td} align-top`}>{r.vizhdaTekst ? (r.zapis?.rating != null ? num(r.zapis.rating) : PRAZNO) : SKRITO}</td>
              <Tekst v={r.zapis?.objections} vizhda={r.vizhdaTekst} />
              <Tekst v={r.zapis?.struggles} vizhda={r.vizhdaTekst} />
              <Tekst v={r.zapis?.notes} vizhda={r.vizhdaTekst} />
              <td className={`${TB.td} align-top`}>{pct(delPct(r.avto.dojdoha, r.avto.sreshti))}</td>
              <Broi n={r.avto.dq} t={t(r.tablica, "dq")} />
              <td className={`${TB.td} align-top`}>{num(r.avto.kachestveni)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** „Дневник“ — двата EOD листа на Рей ден по ден, най-новите горе, с копиране за Google Sheets. */
export function Dnevnik({ d, nav }: { d: DnevnikDanni; nav: OtchetNav }) {
  return (
    <div className="space-y-4">
      <SedmicaBar s={d.sedmica} nav={nav} vid="dnevnik" />
      <section className={EK_CARD}>
        <SecHead title="Setter EOD · звънене" sub="Колоните са в реда на листа на Рей. Точка значи, че го вижда само човекът и мениджърът.">
          <KopiraiTsv tsv={d.tsvSetteri} broi={d.setteri.length} label="Копирай за Google Sheets" />
        </SecHead>
        {d.setteri.length === 0 ? <div className={EK_EMPTY}>Няма звънене и няма сетърски отчети тази седмица.</div> : <SetterList redove={d.setteri} />}
      </section>
      <section className={EK_CARD}>
        <SecHead title="Closer EOD · срещи" sub="Срещи = с минал час, без отменените и преместените. Качествени = дошли − DQ.">
          <KopiraiTsv tsv={d.tsvCloseri} broi={d.closeri.length} label="Копирай за Google Sheets" />
        </SecHead>
        {d.closeri.length === 0 ? <div className={EK_EMPTY}>Няма срещи и няма клоузърски отчети тази седмица.</div> : <CloserList redove={d.closeri} />}
      </section>
    </div>
  );
}
