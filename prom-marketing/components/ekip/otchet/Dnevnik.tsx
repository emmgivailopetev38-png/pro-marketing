import { dnesSofia, delPct, denLabel, type DnevnikCloser, type DnevnikDanni, type DnevnikSetter, type EodZapis, type TablicaChisla } from "@/lib/team/otchet-rules";
import { EK_CARD, EK_EMPTY } from "@/components/ekip/ui";
import { TB, eur, num, pct } from "@/components/ekip/dashboard/format";
import { SecHead } from "@/components/ekip/dashboard/Tip";
import { SedmicaBar } from "./Chasti";
import { KopiraiTsv } from "./KlientskiChasti";
import type { OtchetNav } from "./nav";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import { otchetSpisak } from "./spisak";
import { statusNaTablicata, tekstNaStatusa } from "@/lib/team/otchet-tablica-status";

/** Денят и човекът на реда → списъкът зад числото (15.12.2026). */
const hDen = (vid: "setter" | "closer", pole: string, den: string, key: string) => otchetSpisak({ ot: den, do: den }, vid, pole, key);

const SKRITO = <span className="text-[var(--color-text-tertiary)]" title="Вижда го само човекът и мениджърът">·</span>;
const PRAZNO = <span className="text-[var(--color-text-tertiary)]">—</span>;
const TEKST = "min-w-[14rem] max-w-[22rem] whitespace-pre-line px-2.5 py-2 text-left align-top text-[13px] leading-snug";

function Tekst({ v, vizhda }: { v: string | null | undefined; vizhda: boolean }) {
  return <td className={TEKST}>{vizhda ? v || PRAZNO : SKRITO}</td>;
}

function Ime({ den, ime, zapis }: { den: string; ime: string; zapis: EodZapis | null }) {
  const st = statusNaTablicata({ den, dnes: dnesSofia(new Date()), updatedAt: zapis?.updatedAt ?? null, syncedAt: zapis?.otTablicata ?? null, imaZapis: !!zapis });
  return (
    <th scope="row" className={`${TB.tdFirst} align-top font-normal`}>
      <span className="block text-xs tabular-nums text-[var(--color-text-tertiary)]">{denLabel(den)}</span>
      <span className="block text-[var(--color-text-primary)]">{ime}</span>
      {!zapis && <span className="block text-[11px] text-amber-300">без отчет</span>}
      {st && (
        <span className="block text-[11px] text-[var(--color-text-tertiary)]" title="Синхронът с таблицата на Рей върви на всеки 5 минути">
          {tekstNaStatusa(st)}
        </span>
      )}
    </th>
  );
}

/** Каквото човекът е написал в таблицата на Рей, това е; ако бутоните казват друго — „от бутоните: 1“ под него. */
function Broi({ n, t, href }: { n: number; t: number | undefined; href?: string | null }) {
  return (
    <td className={`${TB.td} align-top`}>
      <ChisloLink href={href} hint={false}>
        {num(t ?? n)}
      </ChisloLink>
      {t !== undefined && (
        <span className="block whitespace-nowrap text-[11px] text-white/40" title="Голямото число е писаното от човека в таблицата на Рей. Бутоните в CRM-а казват друго.">
          от бутоните: {num(n)}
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
              <Ime den={r.den} ime={r.chovek.name} zapis={r.zapis} />
              <Broi n={r.avto.nabirania} t={t(r.tablica, "nabirania")} href={hDen("setter", "nabirania", r.den, r.chovek.key)} />
              <Broi n={r.avto.vdignali} t={t(r.tablica, "vdignali")} href={hDen("setter", "vdignali", r.den, r.chovek.key)} />
              <td className={`${TB.td} align-top`}>{r.zapis?.messagesSent != null ? num(r.zapis.messagesSent) : PRAZNO}</td>
              <Broi n={r.avto.followUp} t={t(r.tablica, "followUp")} href={hDen("setter", "followUp", r.den, r.chovek.key)} />
              <Broi n={r.avto.zapisani} t={t(r.tablica, "zapisani")} href={hDen("setter", "zapisani", r.den, r.chovek.key)} />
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
              <Ime den={r.den} ime={r.chovek.name} zapis={r.zapis} />
              <td className={`${TB.td} align-top`}>
                <ChisloLink href={hDen("closer", "sreshti", r.den, r.chovek.key)} hint={false}>
                  {num(t(r.tablica, "sreshti") ?? r.avto.sreshti)}
                </ChisloLink>
                {r.avto.bezIzhod > 0 && (
                  <span className="ml-1 text-[11px] text-amber-300" title="Срещи с минал час без отбелязан изход">
                    ⚠️{r.avto.bezIzhod}
                  </span>
                )}
                {t(r.tablica, "sreshti") !== undefined && (
                  <span className="block whitespace-nowrap text-[11px] text-white/40" title="Голямото число е писаното от човека в таблицата на Рей. Бутоните в CRM-а казват друго.">
                    от бутоните: {num(r.avto.sreshti)}
                  </span>
                )}
              </td>
              <Broi n={r.avto.dojdoha} t={t(r.tablica, "dojdoha")} href={hDen("closer", "dojdoha", r.den, r.chovek.key)} />
              <Broi n={r.avto.zatvoreni} t={t(r.tablica, "zatvoreni")} href={hDen("closer", "zatvoreni", r.den, r.chovek.key)} />
              <td className={`${TB.td} align-top`}>{r.vizhdaPari ? (r.zapis?.cash != null ? eur(r.zapis.cash) : PRAZNO) : SKRITO}</td>
              <td className={`${TB.td} align-top`}>{r.vizhdaPari ? (r.zapis?.revenue != null ? eur(r.zapis.revenue) : PRAZNO) : SKRITO}</td>
              <td className={`${TB.td} align-top`}>{r.vizhdaTekst ? (r.zapis?.rating != null ? num(r.zapis.rating) : PRAZNO) : SKRITO}</td>
              <Tekst v={r.zapis?.objections} vizhda={r.vizhdaTekst} />
              <Tekst v={r.zapis?.struggles} vizhda={r.vizhdaTekst} />
              <Tekst v={r.zapis?.notes} vizhda={r.vizhdaTekst} />
              <td className={`${TB.td} align-top`}>
                <ChisloLink href={r.avto.sreshti > 0 ? hDen("closer", "showUp", r.den, r.chovek.key) : null} hint={false}>
                  {pct(delPct(r.avto.dojdoha, r.avto.sreshti))}
                </ChisloLink>
              </td>
              <Broi n={r.avto.dq} t={t(r.tablica, "dq")} href={hDen("closer", "dq", r.den, r.chovek.key)} />
              <td className={`${TB.td} align-top`}>
                <ChisloLink href={hDen("closer", "kachestveni", r.den, r.chovek.key)} hint={false}>
                  {num(r.avto.kachestveni)}
                </ChisloLink>
              </td>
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
