import Link from "next/link";
import type { DashChovek, DashSetterRed } from "@/lib/team/dashboard-types";
import { TEAM_ROLE_SHORT } from "@/lib/team/types";
import { EK_CARD, EK_EMPTY, ekBadge } from "@/components/ekip/ui";
import { TB, ktoHref, num, pct } from "./format";
import type { DashParams } from "./PeriodBar";
import { ShowMeter } from "./ShowTablici";
import { SecHead } from "./Tip";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import type { SpisakFiltri, SpisakMetrika } from "@/lib/team/spisak-metriki";
import { sl, type SpQ } from "./spisak-link";

const ROLE: Partial<Record<DashChovek["role"], string>> = {
  setter: "сетър",
  sales: "клоузър",
  manager: "мениджър",
  owner: "собственик",
  napomnyane: "напомняния",
};

export function roleLabel(role: DashChovek["role"]): string {
  return ROLE[role] ?? TEAM_ROLE_SHORT[role] ?? role;
}

/** Име + роля в първата колона (общо за двата отчета). С `href` името е линк — филтрира таблото. */
export function ChovekCell({ c, highlight, href }: { c: DashChovek; highlight: boolean; href?: string | null }) {
  const ime = <span className={`truncate ${highlight ? "font-semibold" : ""} text-[var(--color-text-primary)]`}>{c.name}</span>;
  return (
    <th
      scope="row"
      className={`${TB.tdFirst} font-normal`}
      style={highlight ? { background: "color-mix(in srgb, var(--color-accent-cyan) 7%, var(--tb-gap))" } : undefined}
    >
      <span className="flex items-center gap-2">
        {href ? (
          <Link href={href} title={highlight ? "Обратно към целия екип" : `Цялото табло само за ${c.name}`} className="min-w-0 underline-offset-2 hover:underline">
            {ime}
          </Link>
        ) : (
          ime
        )}
        <span className={ekBadge("neutral")}>{roleLabel(c.role)}</span>
      </span>
    </th>
  );
}

/** Линкът на реда: към същото табло, само за този човек; вече избран → обратно към целия екип. */
export function redHref(basePath: string | undefined, params: DashParams | undefined, key: string, izbran: boolean): string | null {
  if (!basePath || !params) return null;
  return ktoHref(basePath, params, izbran ? null : key);
}

/** ▲/▼ спрямо предишния период — със знак и текст за екранния четец, не само с цвят. */
export function Strelka({ sega, predi }: { sega: number; predi: number }) {
  // Мястото се пази и без стрелка — иначе числата в колоната не стоят едно под друго.
  if (sega === predi) return <span aria-hidden className="ml-1 inline-block w-2.5" />;
  const up = sega > predi;
  return (
    <span className="ml-1 inline-block w-2.5 text-center text-[10px]" style={{ color: up ? "var(--tb-good)" : "var(--tb-crit)" }} title={`Преди: ${num(predi)}`}>
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      <span className="sr-only">{`${up ? "нагоре" : "надолу"} от ${num(predi)}`}</span>
    </span>
  );
}

/** „Отчетът по таблицата на Рей →“ — в заглавията на двата EOD отчета. */
export function OtchetLink({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-accent-cyan)] hover:underline lg:min-h-0">
      Отчетът по таблицата на Рей →
    </Link>
  );
}

export const ROW_HL = "bg-[var(--color-accent-cyan)]/[0.07]";

/** „Дневен отчет · звънене (EOD)“ — по човек, с ред „Общо“. */
export function EodSetteri({
  setteri,
  obshto,
  kto,
  basePath,
  params,
  otchetHref,
  sq,
}: {
  setteri: DashSetterRed[];
  obshto: Omit<DashSetterRed, "chovek"> | null;
  kto: DashChovek | null;
  basePath?: string;
  params?: DashParams;
  /** линкът към „Отчет EOD“ — само за който вижда модула (11.12.2026) */
  otchetHref?: string | null;
  /** периодът на таблото — за „→ виж кои са“ (редовете са винаги целият екип, без ?kto=) */
  sq?: SpQ;
}) {
  // „Общо“ на записаните е сборът САМО на хората в отчета (без записалите се сами и Ели).
  const svoi = setteri.map((r) => r.chovek.key).join(",");
  const cols: { label: string; hint: string }[] = [
    { label: "Набирания", hint: "Всички обаждания в периода" },
    { label: "Вдигнали", hint: "Колко са вдигнали и какъв дял са от набиранията с отбелязан изход" },
    { label: "Разговори", hint: "Истински разговори — „Говорихме“ и сродните бутони" },
    { label: "Follow-up", hint: "Обаждания към хора, които екипът вече е търсил" },
    { label: "Записани", hint: "Записани срещи и какъв дял са от вдигналите" },
    { label: "Show-up", hint: "От срещите, които е записал: дошли ÷ (дошли + не дошли)" },
    { label: "DQ", hint: "Отпаднали при обаждането — не са за нас" },
    { label: "Уебинар", hint: "Пратени на уебинара" },
  ];
  const malko = (v: string) => <span className="ml-1.5 inline-block min-w-[2.75rem] text-xs font-normal text-[var(--color-text-tertiary)]">{v}</span>;
  const cells = (r: Omit<DashSetterRed, "chovek">, arrows: boolean, key: string | null, ime: string) => {
    const obazh = (m: SpisakMetrika) => sl(sq, m, key ? { kto: key } : {}, true);
    const sresht = (m: SpisakMetrika) => sl(sq, m, { zapisal: key ?? svoi } as Partial<SpisakFiltri>, true);
    const L = (href: string | null, v: React.ReactNode, t: string) => (
      <ChisloLink href={href} title={`${t} · ${ime}`} hint={false}>
        {v}
      </ChisloLink>
    );
    return [
    <>
      {L(obazh("nabirania"), num(r.nabirania), "Набирания")}
      {arrows ? <Strelka sega={r.nabirania} predi={r.prediNabirania} /> : <Strelka sega={0} predi={0} />}
    </>,
    <>
      {L(obazh("vdignali"), num(r.vdignali), "Вдигнали")}
      {malko(pct(r.vdignaliPct))}
    </>,
    L(obazh("razgovori"), num(r.razgovori), "Разговори"),
    L(obazh("followup"), num(r.followUp), "Follow-up"),
    <>
      {L(sresht("zapisani"), num(r.zapisani), "Записани срещи")}
      {arrows ? <Strelka sega={r.zapisani} predi={r.prediZapisani} /> : <Strelka sega={0} predi={0} />}
      {r.zapisvanePct !== null && key ? L(sresht("zapisvane"), malko(pct(r.zapisvanePct)), "Записване %") : malko(pct(r.zapisvanePct))}
    </>,
    r.showRate !== null ? L(sresht("showup"), <ShowMeter key="showup" v={r.showRate} />, "Show-up") : <ShowMeter key="showup" v={r.showRate} />,
    L(obazh("dqobazhdane"), num(r.dq), "DQ"),
    L(obazh("uebinar"), num(r.naUebinar), "Пратени на уебинара"),
  ];
  };
  return (
    <section className={EK_CARD}>
      <SecHead title="Дневен отчет · звънене (EOD)" sub="Всеки, който е звънял в периода. Малкият процент е делът; ▲▼ — спрямо предишния период.">
        {otchetHref && <OtchetLink href={otchetHref} />}
      </SecHead>
      {setteri.length === 0 ? (
        <div className={EK_EMPTY}>Няма обаждания в този период.</div>
      ) : (
        <div className={`${TB.wrap} -mx-4 px-4`}>
          <table className={`${TB.table} min-w-[50rem]`}>
            <thead>
              <tr className="border-b border-white/10">
                <th scope="col" className={TB.thFirst}>
                  Човек
                </th>
                {cols.map((c) => (
                  <th key={c.label} scope="col" className={TB.th} title={c.hint}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {setteri.map((r) => {
                const hl = kto?.key === r.chovek.key;
                return (
                  <tr key={r.chovek.key} className={hl ? ROW_HL : "hover:bg-white/[0.04]"}>
                    <ChovekCell c={r.chovek} highlight={hl} href={redHref(basePath, params, r.chovek.key, hl)} />
                    {cells(r, true, r.chovek.key, r.chovek.name).map((v, i) => (
                      <td key={cols[i].label} className={TB.td}>
                        {v}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
            {obshto && (
              <tfoot>
                <tr className="border-t border-white/10 font-semibold">
                  <th scope="row" className={TB.tdFirst}>
                    Общо
                  </th>
                  {cells(obshto, false, null, "Общо").map((v, i) => (
                    <td key={cols[i].label} className={TB.td}>
                      {v}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}
