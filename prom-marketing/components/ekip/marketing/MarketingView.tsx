import Link from "next/link";
import { CalendarCheck, Euro, Megaphone, Users, type LucideIcon } from "lucide-react";
import { MARKETING_PERIODI, MARKETING_PERIOD_LABEL, type MarketingData, type MarketingKampania } from "@/lib/team/marketing";
import { EK_CARD, EK_EMPTY, EkPageHead, ekBadge } from "@/components/ekip/ui";
import { TB, chasSofia, eur, num, share } from "@/components/ekip/dashboard/format";
import { Sparkline } from "@/components/ekip/dashboard/Sparkline";
import { ShowMeter } from "@/components/ekip/dashboard/ShowTablici";
import { SecHead } from "@/components/ekip/dashboard/Tip";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import { periodParams, spisakHref, type SpisakFiltri, type SpisakMetrika } from "@/lib/team/spisak-metriki";
import type { KampaniaData } from "@/lib/team/kampania";
import { KampaniaKalendar } from "./KampaniaKalendar";

// Същите хапчета за период като в „Табло“ (components/ekip/dashboard/PeriodBar.tsx).
const PILL = "inline-flex h-8 items-center rounded-full px-3 text-[13px] font-medium whitespace-nowrap";
const PILL_ON = `${PILL} bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)]`;
const PILL_OFF = `${PILL} border border-white/10 text-[var(--color-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--color-text-primary)]`;

/** Сума с центове само когато е малка — €/среща 37,40 €, но разходът 1 240 €. */
function eur2(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "—";
  return n >= 100 ? eur(n) : `${n.toLocaleString("bg-BG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

const denLabel = (den: string) => {
  const [, m, d] = den.split("-");
  return `${d}.${m}`;
};

function Plochka({ icon: Icon, label, value, pod, golyama }: { icon: LucideIcon; label: string; value: string; pod?: React.ReactNode; golyama?: boolean }) {
  return (
    <article className={`${EK_CARD} min-w-0 ${golyama ? "ring-1 ring-[var(--color-accent-cyan)]/40" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] leading-5 text-[var(--color-text-secondary)]">{label}</p>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--color-accent-cyan)]/10 text-[var(--color-accent-cyan)]">
          <Icon className="size-4" />
        </span>
      </div>
      <p className={`mt-1 font-semibold leading-tight tabular-nums text-[var(--color-text-primary)] ${golyama ? "text-[36px] sm:text-[44px]" : "text-[28px]"}`}>{value}</p>
      {pod && <p className="mt-1 text-xs leading-4 text-[var(--color-text-tertiary)]">{pod}</p>}
    </article>
  );
}

function Kampanii({ title, sub, rows, uebinar }: { title: string; sub: string; rows: MarketingKampania[]; uebinar?: boolean }) {
  const zhivi = rows.filter((k) => k.zhiva).length;
  return (
    <section className={EK_CARD}>
      <SecHead title={title} sub={sub}>
        <span className={ekBadge(zhivi > 0 ? "emerald" : "neutral")}>{zhivi} живи</span>
      </SecHead>
      {rows.length === 0 ? (
        <div className={EK_EMPTY}>Няма разход по такива кампании в този период.</div>
      ) : (
        <div className={`${TB.wrap} -mx-4 px-4`}>
          <table className={`${TB.table} min-w-[36rem]`}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className={TB.thFirst}>
                  Кампания
                </th>
                <th scope="col" className={TB.th}>
                  Статус
                </th>
                <th scope="col" className={TB.th}>
                  Разход
                </th>
                <th scope="col" className={TB.th}>
                  {uebinar ? "Регистрации" : "Лийдове (Meta)"}
                </th>
                <th scope="col" className={TB.th}>
                  {uebinar ? "€ / регистрация" : "€ / лийд"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((k) => {
                const broi = uebinar ? k.registracii : k.metaLiidove;
                return (
                  <tr key={k.id} className="hover:bg-white/[0.04]">
                    <th scope="row" className={`${TB.tdFirst} max-w-[22rem] truncate font-normal text-[var(--color-text-primary)]`} title={k.ime}>
                      {k.ime}
                      {uebinar && <span className={`${ekBadge("violet")} ml-2`}>уебинар</span>}
                    </th>
                    <td className={TB.td}>
                      {k.zhiva ? (
                        <span className={ekBadge("emerald")}>върви</span>
                      ) : (
                        <span className={ekBadge("neutral")} title={`Последен разход: ${denLabel(k.posledenDen)}`}>
                          спряна · {denLabel(k.posledenDen)}
                        </span>
                      )}
                    </td>
                    <td className={`${TB.td} text-[var(--color-text-primary)]`}>{eur2(k.eur)}</td>
                    <td className={`${TB.td} text-[var(--color-text-secondary)]`}>{broi === null ? "—" : num(broi)}</td>
                    <td className={`${TB.td} text-[var(--color-text-secondary)]`}>{broi ? eur2(k.eur / broi) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** „Маркетинг“ — тялото на страницата под шапката. Само показва; данните: lib/team/marketing.ts. */
/**
 * `vrati` — кои числа водят към /ekip/spisak (spisak-prava): без достъп до списъка → нито едно;
 * срещите от реклама се смятат със собственически изглед (lib/team/marketing.ts), затова водят
 * натам само за собственика, иначе списъкът (с изгледа на члена) би показал друго число.
 * `kampania` — записаните през календара на кампанията (lib/team/kampania.ts); без него разделът
 * го няма. `vrati.liidove` решава и дали в него се виждат имената на хората.
 */
export function MarketingView({
  data,
  basePath,
  vrati = { liidove: true, sreshti: true },
  kampania,
}: {
  data: MarketingData;
  basePath: string;
  vrati?: { liidove: boolean; sreshti: boolean };
  kampania?: KampaniaData | null;
}) {
  const r = data.reklami;
  const s = data.sreshti;
  const izvoriObshto = data.izvori?.reduce((a, i) => a + i.broi, 0) ?? 0;
  // Всяко число от CRM-а води към редовете зад него (/ekip/spisak) — същият период.
  const pq = periodParams({ key: data.period.key, sega: { otDen: data.period.otDen, doDen: data.period.doDen } });
  const h = (m: SpisakMetrika, f: Partial<Omit<SpisakFiltri, "m">> = {}) => spisakHref(pq, { m, ...f });
  const hL = (m: SpisakMetrika, f: Partial<Omit<SpisakFiltri, "m">> = {}) => (vrati.liidove ? h(m, f) : null);
  const hS = (m: SpisakMetrika, f: Partial<Omit<SpisakFiltri, "m">> = {}) => (vrati.sreshti ? h(m, f) : null);
  const izbor = data.period.key === "izbor";
  return (
    <main className="space-y-4 px-4 py-4">
      <div className="space-y-3">
        <EkPageHead title="Маркетинг" sub="Какво върви в момента — обновява се само, на всеки час от Meta." />
        <nav aria-label="Период" className="-mx-4 overflow-x-auto px-4">
          <ul className="flex w-max items-center gap-2">
            {MARKETING_PERIODI.map((key) => (
              <li key={key}>
                <Link href={`${basePath}?p=${key}`} aria-current={data.period.key === key ? "page" : undefined} className={data.period.key === key ? PILL_ON : PILL_OFF}>
                  {MARKETING_PERIOD_LABEL[key]}
                </Link>
              </li>
            ))}
            <li className="pl-2 text-[13px] text-[var(--color-text-tertiary)]">{data.period.opisanie}</li>
          </ul>
        </nav>
        <form method="get" action={basePath} className="flex flex-wrap items-center gap-2" aria-label="Свой период">
          <input type="hidden" name="p" value="izbor" />
          <span className={`text-[13px] ${izbor ? "font-medium text-[var(--color-accent-cyan)]" : "text-[var(--color-text-secondary)]"}`}>Свой период</span>
          <label className="sr-only" htmlFor="mk-ot">
            От
          </label>
          <input id="mk-ot" type="date" name="ot" required defaultValue={data.period.otDen} className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-sm tabular-nums text-[var(--color-text-primary)]" />
          <span aria-hidden className="text-[var(--color-text-tertiary)]">
            –
          </span>
          <label className="sr-only" htmlFor="mk-do">
            До
          </label>
          <input id="mk-do" type="date" name="do" required defaultValue={data.period.doDen} className="h-9 rounded-lg border border-white/10 bg-black/30 px-2 text-sm tabular-nums text-[var(--color-text-primary)]" />
          <button type="submit" className="h-9 rounded-lg border border-white/10 px-3 text-sm font-medium text-[var(--color-text-primary)] hover:bg-white/[0.04]">
            Покажи
          </button>
        </form>
      </div>

      {/* € на проведена среща е първото и най-голямото — по него се мери рекламата. */}
      <section aria-label="Главните числа" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2">
          <Plochka
            golyama
            icon={CalendarCheck}
            label="€ на проведена среща от реклама"
            value={eur2(data.eurNaSreshta)}
            pod={
              r && s ? (
                <>
                  {eur(r.zaLiidove)} за лийдове ÷{" "}
                  <ChisloLink href={hS("provedeni", { proizhod: "reklama" })} title="Проведените срещи от реклама">
                    {num(s.provedeni)} проведени срещи
                  </ChisloLink>{" "}
                  на хора от рекламата
                </>
              ) : (
                "Няма данни: рекламите или срещите не се заредиха."
              )
            }
          />
        </div>
        <Plochka
          icon={Euro}
          label="Разход общо"
          value={r ? eur(r.obshto) : "—"}
          pod={r ? `лийдове ${eur(r.zaLiidove)} · уебинар ${eur(r.uebinar)}${r.drugo > 0 ? ` · друго ${eur(r.drugo)}` : ""}` : "Рекламите не се заредиха."}
        />
        <Plochka
          icon={Users}
          label="€ на лийд от реклама"
          value={eur2(data.eurNaLiid)}
          pod={
            data.liidoveReklama === null ? (
              "Лийдовете не се заредиха."
            ) : (
              <>
                <ChisloLink href={hL("liidove", { proizhod: "reklama" })} title="Новите лийдове от Meta формата">
                  {num(data.liidoveReklama)} нови лийда
                </ChisloLink>{" "}
                от Meta формата в CRM-а
              </>
            )
          }
        />
      </section>

      {kampania !== undefined ? <KampaniaKalendar data={kampania} imena={vrati.liidove} /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={EK_CARD}>
          <SecHead title="Разход по дни" sub="Без кампаниите на клиенти и магазини." />
          {!r ? (
            <div className={EK_EMPTY}>Рекламите не се заредиха — опитай пак след малко.</div>
          ) : r.obshto === 0 ? (
            <div className={EK_EMPTY}>Няма рекламен разход в този период.</div>
          ) : (
            <>
              <Sparkline points={r.poDni.map((d) => d.eur)} />
              <div className={`${TB.wrap} -mx-4 mt-3 px-4`}>
                <ul className="flex w-max gap-1.5">
                  {r.poDni.map((d) => (
                    <li key={d.den} className="flex w-12 flex-col items-center rounded-lg border border-white/10 px-1 py-1.5 text-center">
                      <span className="text-[11px] text-[var(--color-text-tertiary)]">{denLabel(d.den)}</span>
                      <span className="text-xs font-semibold tabular-nums text-[var(--color-text-primary)]">{num(d.eur)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {r.sinhron && <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">Последно от Meta: {chasSofia(r.sinhron)}</p>}
            </>
          )}
        </section>

        <section className={EK_CARD}>
          <SecHead title="Срещите от реклама" sub="Хората от Meta формата със среща с час в периода, без отменените." />
          {!s ? (
            <div className={EK_EMPTY}>Срещите не се заредиха — опитай пак след малко.</div>
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {[
                { k: "Срещи", v: s.zapisani, m: "pografik" as SpisakMetrika },
                { k: "Проведени", v: s.provedeni, m: "provedeni" as SpisakMetrika },
                { k: "Не дошли", v: s.neDoshli, m: "nedoshli" as SpisakMetrika },
                { k: "Предстоят", v: s.predstoyat, m: "predstoyat" as SpisakMetrika },
              ].map((x) => (
                <div key={x.k}>
                  <dt className="text-[13px] text-[var(--color-text-secondary)]">{x.k}</dt>
                  <dd className="text-2xl font-semibold tabular-nums text-[var(--color-text-primary)]">
                    <ChisloLink href={hS(x.m, { proizhod: "reklama" })} title={`${x.k} · от реклама`} hint={false}>
                      {num(x.v)}
                    </ChisloLink>
                  </dd>
                </div>
              ))}
              <div className="col-span-2 sm:col-span-4">
                <dt className="text-[13px] text-[var(--color-text-secondary)]">Show-up</dt>
                <dd>
                  {s.showRate !== null ? (
                    <ChisloLink href={hS("showup", { proizhod: "reklama" })} title="Show-up · от реклама">
                      <ShowMeter v={s.showRate} />
                    </ChisloLink>
                  ) : (
                    <ShowMeter v={s.showRate} />
                  )}
                </dd>
              </div>
            </dl>
          )}
        </section>
      </div>

      <section className={EK_CARD}>
        <SecHead title="Откъде идват лийдовете" sub="Новите лийдове в CRM-а за периода, по източник." />
        {!data.izvori ? (
          <div className={EK_EMPTY}>Лийдовете не се заредиха — опитай пак след малко.</div>
        ) : izvoriObshto === 0 ? (
          <div className={EK_EMPTY}>Няма нови лийдове в този период.</div>
        ) : (
          <ul className="space-y-2">
            {data.izvori.map((i) => {
              const dyal = share(i.broi, izvoriObshto) ?? 0;
              return (
                <li key={i.key} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className="truncate text-[var(--color-text-primary)]">{i.label}</span>
                  <span aria-hidden className="block h-2 rounded-[4px] bg-[var(--tb-track)]">
                    <span className="block h-full rounded-[4px] bg-[var(--tb-s1)]" style={{ width: `${dyal}%` }} />
                  </span>
                  <span className="tabular-nums text-[var(--color-text-secondary)]">
                    <span className="font-semibold text-[var(--color-text-primary)]">
                      {i.broi > 0 ? (
                        <ChisloLink href={hL("liidove", { proizhod: i.key })} title={`Нови лийдове · ${i.label}`} hint={false}>
                          {num(i.broi)}
                        </ChisloLink>
                      ) : (
                        num(i.broi)
                      )}
                    </span>{" "}
                    · {Math.round(dyal)} %
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {r ? (
        <>
          <Kampanii title="Кампаниите" sub="Живите първо („върви“ = харчила днес или вчера), после по разход." rows={r.kampanii} />
          <Kampanii
            title="Уебинарните кампании"
            sub={`Познават се по датата на уебинара в името. ${data.eurNaRegistracia !== null ? `Средно ${eur2(data.eurNaRegistracia)} на регистрация.` : ""}`}
            rows={r.uebinarni}
            uebinar
          />
        </>
      ) : (
        <section className={EK_CARD}>
          <SecHead title="Кампаниите" />
          <div className={EK_EMPTY}>
            <Megaphone aria-hidden className="mx-auto mb-2 size-5" />
            Кампаниите не се заредиха — опитай пак след малко.
          </div>
        </section>
      )}
    </main>
  );
}

export default MarketingView;
