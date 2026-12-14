import { PRISADA_LABEL, type MesecChovek, type MesecDanni, type MetrikaRed } from "@/lib/team/otchet-rules";
import { EK_CARD, EK_EMPTY, ekBadge } from "@/components/ekip/ui";
import { TB, eur, num, pct, signed } from "@/components/ekip/dashboard/format";
import { SecHead } from "@/components/ekip/dashboard/Tip";
import { roleLabel } from "@/components/ekip/dashboard/EodSetteri";
import { MesecBar } from "./Chasti";
import { VazrMesecView } from "./Vazrazhenia";
import type { OtchetNav } from "./nav";
import { ChisloLink } from "@/components/ekip/ChisloLink";
import { otchetSpisak, type OtchetSpQ } from "./spisak";

/** Периодите на месеца за линковете „→ виж кои са“: този и предишният (до същия ден). */
interface MesecQ {
  vid: "setter" | "closer";
  sega: OtchetSpQ;
  predi: OtchetSpQ;
}

function stoinost(m: MetrikaRed, v: number | null): string {
  if (m.vid === "procent") return pct(v);
  if (m.vid === "pari") return eur(v);
  return num(v);
}

function promyana(m: MetrikaRed): string {
  if (m.promyana === null) return "—";
  if (m.vid === "procent") return `${signed(m.promyana)} пп`;
  if (m.vid === "pari") return `${signed(m.promyana)} €`;
  return signed(m.promyana);
}

function Prisada({ p }: { p: MetrikaRed["prisada"] }) {
  if (p === null) return <span className="text-[var(--color-text-tertiary)]">—</span>;
  const tone = p === "po_dobre" ? "emerald" : p === "po_zle" ? "rose" : "neutral";
  return <span className={ekBadge(tone)}>{PRISADA_LABEL[p]}</span>;
}

function ChovekMesec({ c, vsichki, mq }: { c: MesecChovek; vsichki: string; mq?: MesecQ }) {
  const L = (m: MetrikaRed, q: OtchetSpQ | undefined, v: number | null, koga: string) => {
    const href = v !== null && mq ? otchetSpisak(q, mq.vid, m.key, c.chovek?.key ?? null) : null;
    return (
      <ChisloLink href={href} title={`${m.label} · ${c.chovek?.name ?? vsichki} · ${koga}`} hint={false}>
        {stoinost(m, v)}
      </ChisloLink>
    );
  };
  return (
    <div className="space-y-2">
      <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
        {c.chovek ? (
          <>
            {c.chovek.name} <span className={ekBadge("neutral")}>{roleLabel(c.chovek.role)}</span>
          </>
        ) : (
          vsichki
        )}
      </h3>
      <div className={`${TB.wrap} -mx-4 px-4`}>
        <table className={`${TB.table} min-w-[34rem]`}>
          <thead>
            <tr className="border-b border-white/10">
              <th scope="col" className={TB.thFirst}>
                Показател
              </th>
              <th scope="col" className={TB.th}>
                Този месец
              </th>
              <th scope="col" className={TB.th}>
                Предишният
              </th>
              <th scope="col" className={TB.th}>
                Промяна
              </th>
              <th scope="col" className={TB.th}>
                Присъда
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {c.metriki.map((m) => (
              <tr key={m.key}>
                <th scope="row" className={`${TB.tdFirst} font-normal`}>
                  {m.label}
                </th>
                <td className={TB.td}>{L(m, mq?.sega, m.sega, "този месец")}</td>
                <td className={`${TB.td} text-[var(--color-text-secondary)]`}>{L(m, mq?.predi, m.predi, "предишният")}</td>
                <td className={TB.td}>{promyana(m)}</td>
                <td className={TB.td}>
                  <Prisada p={m.prisada} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">
        <span className="text-[var(--color-text-secondary)]">Какво се влоши: </span>
        {c.vlosheni.length ? <span className="font-semibold text-rose-300">{c.vlosheni.join(", ")}</span> : <span className="font-semibold text-emerald-300">Нищо не се влоши</span>}
      </p>
    </div>
  );
}

function Blok({ title, sub, hora, vsichki, prazno, mq }: { title: string; sub: string; hora: MesecChovek[]; vsichki: string; prazno: string; mq?: MesecQ }) {
  return (
    <section className={EK_CARD}>
      <SecHead title={title} sub={sub} />
      {hora.length === 0 ? (
        <div className={EK_EMPTY}>{prazno}</div>
      ) : (
        <div className="space-y-6">
          {hora.map((c) => (
            <ChovekMesec key={c.chovek?.key ?? "vsichki"} c={c} vsichki={vsichki} mq={mq} />
          ))}
        </div>
      )}
    </section>
  );
}

/** „Месец“ — Monthly Report на Рей: този месец срещу предишния, с присъдата за всеки показател. */
export function Mesec({ d, nav }: { d: MesecDanni; nav: OtchetNav }) {
  const q = { vid: "mesec", m: d.mesec.tozi ? undefined : d.mesec.mesec };
  const setteri = d.setteri.flatMap((c) => (c.chovek ? [c.chovek.key] : []));
  const sega = { ot: d.mesec.ot, do: d.mesec.doDnes };
  const predi = { ot: d.mesec.predishenOt, do: d.mesec.predishenDoSravni };
  return (
    <div className="space-y-4">
      <MesecBar m={d.mesec} nav={nav} />
      <p className="text-sm text-[var(--color-text-secondary)]">
        <span className="capitalize">{d.mesec.label}</span>
        {d.mesec.tozi ? ` до днес срещу същите дни (1–${Number(d.mesec.predishenDoSravni.slice(8, 10))}) на ` : " срещу "}
        <span>{d.mesec.predishenLabel}</span>. При процентите промяната е в процентни пунктове (пп). DQ е само за сведение и не се
        оценява.
      </p>
      <Blok title="Сетъри" sub="Повече е по-добре навсякъде." hora={d.setteri} vsichki="Всички сетъри" prazno="Няма звънене и в двата месеца." mq={{ vid: "setter", sega: { ...sega, setteri }, predi: { ...predi, setteri } }} />
      <VazrMesecView b={d.vazrSetteri} nav={nav} q={{ ...q, vc: d.vazrCloseri.izbran ?? undefined }} param="vs" />
      <Blok title="Клоузъри" sub="Повече е по-добре навсякъде освен при DQ." hora={d.closeri} vsichki="Всички клоузъри" prazno="Няма срещи и в двата месеца." mq={{ vid: "closer", sega, predi }} />
      <VazrMesecView b={d.vazrCloseri} nav={nav} q={{ ...q, vs: d.vazrSetteri.izbran ?? undefined }} param="vc" />
    </div>
  );
}
