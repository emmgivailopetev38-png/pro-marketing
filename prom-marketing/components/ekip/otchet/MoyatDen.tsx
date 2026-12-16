import Link from "next/link";
import { EOD_VID_LABEL, denLabel, type DenDanni } from "@/lib/team/otchet-rules";
import { EK_CARD } from "@/components/ekip/ui";
import { num } from "@/components/ekip/dashboard/format";
import { SecHead } from "@/components/ekip/dashboard/Tip";
import { BezIzhod, Plochka } from "./Chasti";
import { EodForma, type OtchetAction } from "./EodForma";
import { IzborNaOtchet } from "./KlientskiChasti";
import { chip, lnk, type OtchetNav } from "./nav";
import { otchetSpisak } from "./spisak";
import { statusNaTablicata, tekstNaStatusa } from "@/lib/team/otchet-tablica-status";

/** „Моят ден“ — формата за края на деня: отгоре числата от CRM-а, отдолу дописването. */
export function MoyatDen({
  d,
  shef,
  nav,
  action,
  bazaVklyuchena,
  bezIzhodHref,
  azKey,
}: {
  d: DenDanni;
  shef: boolean;
  nav: OtchetNav;
  action: OtchetAction;
  bazaVklyuchena: boolean;
  bezIzhodHref: string;
  azKey: string;
}) {
  const moi = d.chovek.key === azKey;
  const zaKogo = moi ? "Твоят отчет" : `Отчетът на ${d.chovek.name}`;
  const dnes = d.den === d.dnes;
  const kogaLabel = dnes ? `днес, ${denLabel(d.den)}` : denLabel(d.den);
  const kluch = `${d.chovek.key}|${d.eodVid}|${d.den}`;
  // Всяко число води към редовете зад него — същият ден, същият човек.
  const q = { ot: d.den, do: d.den };
  const st = statusNaTablicata({ den: d.den, dnes: d.dnes, updatedAt: d.zapis?.updatedAt ?? null, syncedAt: d.zapis?.otTablicata ?? null, imaZapis: !!d.zapis });
  const hs = (pole: string) => otchetSpisak(q, "setter", pole, d.chovek.key);
  const hc = (pole: string) => otchetSpisak(q, "closer", pole, d.chovek.key);

  return (
    <div className="space-y-4">
      <section className={EK_CARD}>
        {shef ? (
          <IzborNaOtchet basePath={nav.basePath} keep={nav.keep ?? {}} opcii={d.opcii} kto={d.chovek.key} tip={d.eodVid} den={d.den} dnes={d.dnes} />
        ) : (
          <nav aria-label="Ден" className="-mx-4 overflow-x-auto px-4">
            <ul className="flex w-max gap-2">
              {d.dniIzbor.map((den) => (
                <li key={den}>
                  <Link href={lnk(nav, { vid: "den", den: den === d.dnes ? null : den })} aria-current={den === d.den ? "page" : undefined} className={chip(den === d.den)}>
                    {den === d.dnes ? "Днес" : denLabel(den)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </section>

      <section className={EK_CARD} aria-labelledby="ot-crm">
        <SecHead
          title={<span id="ot-crm">От CRM-а · {kogaLabel}</span>}
          sub={`${zaKogo} като ${EOD_VID_LABEL[d.eodVid]}. Тези числа не се пишат: смятат се от бутоните в картите.`}
        >
          {d.closer && <BezIzhod n={d.closer.bezIzhod} href={bezIzhodHref} />}
        </SecHead>
        {d.setter && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Plochka label="Набирания" value={num(d.setter.nabirania)} href={hs("nabirania")} />
            <Plochka label="Свързани" value={num(d.setter.vdignali)} sub="вдигнали" href={hs("vdignali")} />
            <Plochka label="Follow-up" value={num(d.setter.followUp)} href={hs("followUp")} />
            <Plochka label="Записани срещи" value={num(d.setter.zapisani)} href={hs("zapisani")} />
          </div>
        )}
        {d.closer && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Plochka label="Срещи" value={num(d.closer.sreshti)} sub="с минал час" href={hc("sreshti")} />
            <Plochka label="Дошли" value={num(d.closer.dojdoha)} href={hc("dojdoha")} />
            <Plochka label="DQ" value={num(d.closer.dq)} href={hc("dq")} />
            <Plochka label="Качествени" value={num(d.closer.kachestveni)} sub="дошли без DQ" href={hc("kachestveni")} />
            <Plochka label="Затворени" value={num(d.closer.zatvoreni)} href={hc("zatvoreni")} />
          </div>
        )}
        <p className="mt-3 text-xs text-[var(--color-text-tertiary)]">
          Не е вярно? Отбележи обажданията и срещите в картите: числата се смятат от бутоните.
        </p>
      </section>

      <section className={EK_CARD} aria-labelledby="dopishi">
        <SecHead title={<span id="dopishi">Допиши за деня</span>} sub="Отнема минута. Каквото не знаеш, остави празно." />
        {st && (
          <p className="mb-3 text-xs text-[var(--color-text-tertiary)]" title="Синхронът с таблицата на Рей върви на всеки 5 минути">
            {tekstNaStatusa(st)}
          </p>
        )}
        <EodForma
          key={kluch}
          action={action}
          chovekKey={d.chovek.key}
          vid={d.eodVid}
          den={d.den}
          zapis={d.zapis}
          predlozhenie={d.predlozhenie}
          pokaziPari={d.pokaziPari}
          zabrana={d.zabrana}
          bazaVklyuchena={bazaVklyuchena}
        />
      </section>
    </div>
  );
}
