import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { OTCHET_VIDOVE, OTCHET_VID_LABEL, type OtchetDanni } from "@/lib/team/otchet-rules";
import { EK_CARD, EkPageHead } from "@/components/ekip/ui";
import { chasSofia } from "@/components/ekip/dashboard/format";
import type { OtchetAction } from "./EodForma";
import { MoyatDen } from "./MoyatDen";
import { Sedmica } from "./Sedmica";
import { Mesec } from "./Mesec";
import { Dnevnik } from "./Dnevnik";
import { lnk, type OtchetNav } from "./nav";

const TAB = "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap lg:min-h-9";
const TAB_ON = `${TAB} bg-[var(--color-accent-cyan)] text-[var(--color-bg-void)]`;
const TAB_OFF = `${TAB} border border-white/10 text-[var(--color-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--color-text-primary)]`;

const TOCHKI: [string, string][] = [
  ["Сами от CRM-а", "набирания, свързани, follow-up и записани (сетър); срещи, дошли, DQ, качествени и затворени (клоузър). Смятат се от бутоните в картите, със същата функция като „Табло“: за същия човек и период числата са същите."],
  ["Дописва човекът", "съобщения (само сетър), cash, revenue, оценка на деня 1–10, възражения и трудности. Cash и revenue идват предложени от CRM-а (спечелените сделки и влезлите плащания), човекът ги поправя."],
  ["Срещи (клоузър)", "срещите му с минал час в периода, без отменените и преместените: дошли + не дошли + без отбелязан изход. Предстоящите не влизат."],
  ["Booking rate", "записани ÷ свързани."],
  ["Show-up", "дошли ÷ срещи (по Рей). В „Табло“ е дошли ÷ (дошли + не дошли), затова тук може да е по-нисък: срещите без отбелязан изход тежат в знаменателя. Отбележи ги в календара."],
  ["Качествени", "дошли − DQ."],
  ["Close rate", "затворени ÷ качествени (по Рей). В „Табло“ затварянето е сделки ÷ дошли."],
  ["Средно на среща", "cash ÷ дошли и revenue ÷ дошли."],
  ["Cash срещу revenue", "cash ÷ revenue."],
  ["Тире", "няма на какво да се дели, или процентът излиза над 100 % (сделки от по-стари срещи, записали се сами), или парите на човека не са за твоите очи."],
  ["Месецът", "всяко число срещу предишния месец. При процентите промяната е в процентни пунктове. DQ е само за сведение. „Какво се влоши“ изрежда показателите с присъда „по-зле“."],
  ["Категориите", "думите са от листа „Settings“ на Рей. Един коментар се брои във всяка категория, чиято дума съдържа; без съвпадение е „Некатегоризиран“."],
  ["Таблицата на Рей", "на всеки 15 минути се синхронизира сама: дописаното там (оценка, текстове, бележки, пари, съобщения) влиза тук, а дописаното тук се пише там. Каквото човекът е написал в таблицата, това е: числото от бутоните влиза само в празна клетка и никога не презаписва писаното на ръка. Разминат ли се, „Дневник“ показва числото на човека и под него „от бутоните“. Формулите на Рей не се пипат."],
  ["Кой какво вижда", "числата всички с достъп до отчета. Оценката и текстовете: авторът, мениджърът и Ивайло; другите виждат само обобщението за екипа. Парите: както в „Табло“, плюс всеки своите."],
];

function KakSeSmyata() {
  return (
    <details className={`${EK_CARD} group`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-base font-semibold text-[var(--color-text-primary)] [&::-webkit-details-marker]:hidden">
        Как се смята
        <ChevronDown aria-hidden className="size-4 shrink-0 text-[var(--color-text-tertiary)] group-open:rotate-180" />
      </summary>
      <p className="mt-3 text-[13px] text-[var(--color-text-secondary)]">Таблицата на Рей, вкарана в CRM-а. Формулите са неговите, дословно.</p>
      <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-[var(--color-text-secondary)]">
        {TOCHKI.map(([k, v]) => (
          <li key={k}>
            <span className="font-semibold text-[var(--color-text-primary)]">{k}:</span> {v}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** „Отчет EOD“ — цялото тяло под шапката: заглавие, табовете и избраният изглед. */
export function OtchetView({ data, nav, action }: { data: OtchetDanni; nav: OtchetNav; action: OtchetAction }) {
  const iz = data.izgled;
  return (
    <main className="space-y-4 px-4 py-4">
      <EkPageHead title="Отчет EOD" sub="Таблицата на Рей в CRM-а. Числата идват сами от бутоните; ти дописваш само останалото." />
      <nav aria-label="Изглед" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-2">
          {OTCHET_VIDOVE.map((v) => (
            <li key={v}>
              <Link href={lnk(nav, { vid: v })} aria-current={iz.vid === v ? "page" : undefined} className={iz.vid === v ? TAB_ON : TAB_OFF}>
                {OTCHET_VID_LABEL[v]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {!data.bazaVklyuchena && iz.vid !== "den" && (
        <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
          Отчетите още не са включени в базата. Числата от CRM-а са верни; дописаното ще се появи, щом Ивайло го включи.
        </p>
      )}
      {iz.vid === "den" && (
        <MoyatDen d={iz} shef={data.shef} nav={nav} action={action} bazaVklyuchena={data.bazaVklyuchena} bezIzhodHref={data.bezIzhodHref} azKey={data.gledasht.key} />
      )}
      {iz.vid === "sedmica" && <Sedmica d={iz} nav={nav} bezIzhodHref={data.bezIzhodHref} />}
      {iz.vid === "mesec" && <Mesec d={iz} nav={nav} />}
      {iz.vid === "dnevnik" && <Dnevnik d={iz} nav={nav} />}
      <KakSeSmyata />
      <p className="text-xs text-[var(--color-text-tertiary)]">Обновено {chasSofia(data.smetnatoV)}</p>
    </main>
  );
}
