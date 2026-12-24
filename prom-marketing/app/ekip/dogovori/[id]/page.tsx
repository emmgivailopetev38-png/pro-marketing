import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DogovorTekst } from "@/components/dogovori/DogovorTekst";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyLink } from "@/components/ekip/KalendarTools";
import { EK_CARD, EK_H2, EkPageHead, ekBadge } from "@/components/ekip/ui";
import { Deistvia } from "@/components/ekip/dogovori/Deistvia";
import { imaDeistvia } from "@/components/ekip/dogovori/deistvia-rules";
import { Izprashtane } from "@/components/ekip/dogovori/Izprashtane";
import { ostava } from "@/components/ekip/dogovori/forma-rules";
import { SABITIE_ETIKET } from "@/components/ekip/dogovori/pravila-rules";
import { PotvardiHarti } from "@/components/ekip/dogovori/PotvardiHarti";
import { PredaiNaIvailo } from "@/components/ekip/dogovori/PredaiNaIvailo";
import { ReshiOtkaz } from "@/components/ekip/dogovori/ReshiOtkaz";
import { DE_BUTON, DE_BUTON_2, DE_SIVO } from "@/components/ekip/dogovori/vid";
import { dataBg, denSofia, plusDni } from "@/lib/dogovori/dati-rules";
import { proveriGranici } from "@/lib/dogovori/granici-rules";
import { FIRMA } from "@/lib/dogovori/firma";
import { eOrganizacia } from "@/lib/dogovori/kachestvo-rules";
import { obrazec } from "@/lib/dogovori/obrazci";
import { odobrenieZaIzprashtane } from "@/lib/dogovori/odobrenie";
import { logGreshka } from "@/lib/dogovori/sreda";
import { STATUS_ETIKET, STATUS_TON } from "@/lib/dogovori/status-rules";
import { LINK_VALIDEN_DNI } from "@/lib/dogovori/stoinosti";
import { dogovorAdres, dogovorZaEkipa, eSamoHarti, nomerNa, pregledChernova, sabitia, sasSmenenObrazec, spisak, statusNa, sverkaImeil, zapochvane } from "@/lib/dogovori/za-stranicite";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { getTeamActor } from "@/lib/team/session";
import { fmtSofia } from "@/lib/team/time";

export const dynamic = "force-dynamic";

/** Един договор: текстът, както ще го види клиентът, „Готов за подпис“, линкът и следата. */
export default async function EkipDogovorPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "dogovori")) redirect(homeFor(actor.member));
  const { id } = await params;
  const r = await dogovorZaEkipa(actor, id);
  if (!r.ok) notFound();
  const { d, mozhe_da_pishe } = r;
  const eSobstvenik = actor.kind === "owner";
  const status = statusNa(d);
  const o = obrazec(d.obrazec_vid);
  const chernova = d.status === "chernova";
  const pregled = chernova ? pregledChernova(actor, d) : null;
  const surov = pregled?.g ?? d.tekst_gotov;
  // договорът на Академията съдържа линка за отказ: в чужд договор тайната му част не излиза на екрана
  const tekst = surov && !mozhe_da_pishe ? (JSON.parse(JSON.stringify(surov).replaceAll(d.token, "…")) as typeof surov) : surov;
  const lipsvat = pregled ? ostava(o, pregled.greshki) : [];
  const chaka = status === "izpraten" || status === "otvoren";
  const [nav, sledi, odob, drugi, sverka, smeneni] = await Promise.all([
    ekipNav(actor),
    sabitia(d.id).catch((e) => (logGreshka("следа", d.id, e), [])),
    chernova && mozhe_da_pishe && pregled?.pulna ? odobrenieZaIzprashtane(actor, d.obrazec_vid) : null,
    status === "anuliran" || status === "otkazan" ? spisak(actor).catch(() => []) : [],
    chernova && mozhe_da_pishe && pregled?.pulna ? sverkaImeil(d).catch(() => "nyama" as const) : ("nyama" as const),
    chaka ? sasSmenenObrazec([d]) : new Set<string>(),
  ]);
  const smenen = smeneni.has(d.id);
  const samoHarti = chaka && eSamoHarti(sledi);
  const predaden = d.chaka_sobstvenik_at ? sledi.filter((s) => s.vid === "predaden").at(-1) : undefined;
  const p = d.danni.poleta;
  const podpisva = String((eOrganizacia(d.klient_vid) ? p.klient_predstavlyavasht : p.klient_ime) ?? "");
  const redZapochvane = zapochvane(d);
  const nov = drugi.find((x) => x.zamestva_id === d.id);
  const granica = pregled?.pulna ? proveriGranici(d.obrazec_vid, d.danni.poleta, eSobstvenik, d.danni.spisaci) : null;
  const prechka = odob && !odob.ok ? odob.greshka : null;
  // който има линка, може да върне или откаже договора от името на клиента: чужд линк не се показва
  const adres = mozhe_da_pishe ? dogovorAdres(d.token) : null;
  const otkazChaka = !!d.otkaz_zayaven_at && !d.otkaz_potrebitel_at;

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={eSobstvenik} nav={nav.items} section="dogovori" unread={nav.unread} />
      <main className="space-y-4 px-4 py-4">
        <EkPageHead title={d.klient_ime || "Без име"} sub={`Договор № ${nomerNa(d)}. ${o.ime}`}>
          <span className={ekBadge(STATUS_TON[status])}>{STATUS_ETIKET[status]}</span>
        </EkPageHead>
        <div className="flex flex-wrap gap-2">
          <Link href="/ekip/dogovori" className={DE_BUTON_2}>
            Всички договори
          </Link>
          <a href={`/ekip/dogovori/${d.id}/pdf`} target="_blank" rel="noopener noreferrer" className={DE_BUTON_2}>
            {chernova ? "PDF на черновата" : "PDF"}
          </a>
        </div>

        {chernova && mozhe_da_pishe && (
          <section aria-labelledby="gotov-z" className={`${EK_CARD} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="gotov-z" className={EK_H2}>
                {lipsvat.length ? "Остава да попълниш" : "За подпис"}
              </h2>
              <Link href={`/ekip/dogovori/nov?id=${d.id}`} className={lipsvat.length ? DE_BUTON : DE_BUTON_2}>
                {lipsvat.length ? "Довърши формата" : "Поправи данните"}
              </Link>
            </div>
            {eSobstvenik && predaden && (
              <p className="text-sm text-amber-200">
                Предаден от {predaden.koi} на {fmtSofia(predaden.at)}. Защо: {String(predaden.danni.zashto ?? "")}
              </p>
            )}
            {!eSobstvenik && d.chaka_sobstvenik_at && !lipsvat.length && !granica && <p className="text-sm text-amber-200">Предаден е на Ивайло на {fmtSofia(d.chaka_sobstvenik_at)}. Щом го изпрати, ще видиш тук как продължаваш.</p>}
            {lipsvat.length ? (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {lipsvat.map((x) => (
                  <li key={x.klyuch}>
                    {x.etiket}
                    {x.greshka !== "Попълни полето" && <span className={DE_SIVO}>: {x.greshka}</span>}
                  </li>
                ))}
              </ul>
            ) : granica ? (
              <PredaiNaIvailo id={d.id} zashto={granica} predaden_na={d.chaka_sobstvenik_at ? fmtSofia(d.chaka_sobstvenik_at) : null} />
            ) : (
              <Izprashtane key={d.updated_at} id={d.id} versia={d.updated_at} eSobstvenik={eSobstvenik} predaden_na={d.chaka_sobstvenik_at ? fmtSofia(d.chaka_sobstvenik_at) : null} prechka={prechka} predstavlyavasht={d.klient_vid === "fizichesko_lice" ? null : podpisva} imeil={d.klient_imeil} sverka={sverka} dnes={denSofia()} />
            )}
            {!lipsvat.length && d.obrazec_vid === "akademia_fl" && typeof p.nachalo === "string" && p.nachalo < plusDni(denSofia(), LINK_VALIDEN_DNI) && (
              <p className="text-sm text-amber-200">Програмата започва на {dataBg(p.nachalo)} Линкът важи {LINK_VALIDEN_DNI} дни: ако клиентът подпише след началото, губи дни. Избери по-късна дата или го подпишете преди това.</p>
            )}
            {!lipsvat.length && !granica && !prechka && <p className={`text-sm ${DE_SIVO}`}>За подпис на ръка: натисни „Готов за подпис“, свали PDF-а, после качи скана.</p>}
          </section>
        )}

        {(chaka || status === "iztekal") && (
          <section aria-labelledby="link-z" className={`${EK_CARD} space-y-3`}>
            <h2 id="link-z" className={EK_H2}>
              {samoHarti ? "Подпис на хартия" : "Линкът за клиента"}
            </h2>
            {smenen ? (
              <p className="text-sm text-amber-200">Образецът е сменен. Този линк вече не работи, {mozhe_da_pishe ? "натисни „Анулирай и направи нов“." : "търговецът прави нов договор."}</p>
            ) : samoHarti ? (
              <p className="text-sm">Само за подпис на хартия: свали PDF-а и качи скана. Подписват всички управители. Срок до {dataBg(d.valid_until ?? "")}</p>
            ) : chaka && !adres ? (
              <p className="text-sm">Чака подпис до {dataBg(d.valid_until ?? "")} Линкът е при търговеца, който води клиента.</p>
            ) : chaka && adres ? (
              <>
                <p className="text-sm [overflow-wrap:anywhere]">{adres}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <CopyLink url={adres} label="Копирай линка" />
                  <span className={`text-sm ${DE_SIVO}`}>важи до {dataBg(d.valid_until ?? "")}</span>
                </div>
                <p className={`text-sm ${DE_SIVO}`}>
                  Прати го ти, на отделен ред. Кодът за подпис отива на {d.klient_imeil}. {status === "otvoren" ? "Клиентът вече го е отворил." : "Клиентът още не го е отворил."}
                </p>
              </>
            ) : (
              <p className="text-sm">Линкът изтече на {dataBg(d.valid_until ?? "")} Отвори го пак отдолу и клиентът подписва по същия линк.</p>
            )}
          </section>
        )}

        {status === "podpisan" && (
          <p className="rounded-xl border border-emerald-400/45 bg-emerald-400/10 p-3 text-sm text-emerald-200">
            Подписан от {d.podpisal_ime}
            {d.podpisal_dlazhnost && `, ${d.podpisal_dlazhnost}`}, на {d.podpisan_at && fmtSofia(d.podpisan_at)}.
          </p>
        )}
        {status === "podpisan_harti" && (
          <p className="rounded-xl border border-emerald-400/45 bg-emerald-400/10 p-3 text-sm text-emerald-200">
            Подписан на хартия на {dataBg(d.harti_data ?? "")} За клиента: {d.harti_podpisal_klient}. За нас: {d.harti_podpisal_nie}. {d.harti_belezhka}{" "}
            <a href={`/ekip/dogovori/${d.id}/harti`} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              Виж скана
            </a>
          </p>
        )}
        {status === "podpisan_harti" && d.obrazec_vid === "akademia_fl" && !d.harti_potvardena_at && (
          <section aria-label="Дата на хартията" className={EK_CARD}>
            {eSobstvenik ? <PotvardiHarti id={d.id} data={d.harti_data ?? ""} dnes={denSofia()} /> : <p className="text-sm">Ивайло още не е потвърдил датата от скана.</p>}
          </section>
        )}
        {(status === "podpisan" || status === "podpisan_harti") && redZapochvane.length > 0 && (
          <dl className={`${EK_CARD} space-y-1 text-sm`}>
            {redZapochvane.map((x) => (
              <div key={x.etiket} className="flex flex-wrap gap-x-2">
                <dt className={DE_SIVO}>{x.etiket}:</dt>
                <dd className="font-semibold">{x.stoinost}</dd>
              </div>
            ))}
          </dl>
        )}
        {status === "otkazan" && (
          <p className="rounded-xl border border-rose-400/45 bg-rose-400/10 p-3 text-sm text-rose-200">
            Клиентът го върна без подпис. {d.otkaz_prichina ? `Написа: „${d.otkaz_prichina}“` : "Не написа защо."}
          </p>
        )}
        {status === "otkaz_potrebitel" && (
          <p className="rounded-xl border border-rose-400/45 bg-rose-400/10 p-3 text-sm text-rose-200">Клиентът се отказа от договора на {d.otkaz_potrebitel_at && fmtSofia(d.otkaz_potrebitel_at)}. Ивайло знае и връща платеното в срока.</p>
        )}
        {(otkazChaka || (status === "otkaz_potrebitel" && eSobstvenik)) && (
          <section aria-label="Отказ на клиента" className={`${EK_CARD} space-y-3`}>
            {otkazChaka && (
              <p className="text-sm">
                По линка е подадено изявление за отказ на {fmtSofia(d.otkaz_zayaven_at!)}, с име {d.otkaz_zayaven_ime}. Договорът още важи.
              </p>
            )}
            {eSobstvenik ? (
              <>
                <p className={`text-sm ${DE_SIVO}`}>{otkazChaka ? `Обади се на клиента и реши. Посочен имейл: ${d.otkaz_zayaven_imeil}.` : `Записан от ${d.otkaz_potrebitel_ime ?? "клиента"}. Ако не е от него, върни договора.`}</p>
                <ReshiOtkaz key={String(otkazChaka)} id={d.id} zapisan={!otkazChaka} />
              </>
            ) : (
              <p className="text-sm">Решава Ивайло, известен е. Не започвай нова работа по договора дотогава.</p>
            )}
          </section>
        )}
        {nov && (
          <p className="text-sm">
            Заменен е с{" "}
            <Link href={`/ekip/dogovori/${nov.id}`} className="font-semibold underline">
              № {nomerNa(nov)}
            </Link>
          </p>
        )}

        {mozhe_da_pishe && imaDeistvia(status, !!nov) && (
          <section aria-label="Действия" className={EK_CARD}>
            <Deistvia id={d.id} status={status} zamenen={!!nov} dnes={denSofia()} harti={{ akademia: d.obrazec_vid === "akademia_fl", klient: podpisva, nie: actor.member?.full_name ?? FIRMA.upravitel }} />
          </section>
        )}

        {tekst && (
          <section aria-labelledby="tekst-z" className="space-y-2">
            <h2 id="tekst-z" className={EK_H2}>
              {chernova ? "Така ще го види клиентът" : "Текстът"}
            </h2>
            <article className="rounded-2xl bg-[#ffffff] p-5 [color-scheme:light] sm:p-8">
              <p className="mb-2 text-center text-xl font-bold leading-snug text-[#101828]">{tekst.zaglavie}</p>
              <DogovorTekst blokove={tekst.blokove} />
            </article>
          </section>
        )}

        <section aria-labelledby="sledi-z" className={`${EK_CARD} space-y-2`}>
          <h2 id="sledi-z" className={EK_H2}>
            Какво се случи
          </h2>
          <ol className="space-y-1 text-sm">
            {sledi.map((s) => (
              <li key={s.id} className="flex flex-wrap gap-x-3">
                <span className={`tabular-nums ${DE_SIVO}`}>{fmtSofia(s.at)}</span>
                <span>{SABITIE_ETIKET[s.vid] ?? s.vid}</span>
                {s.koi !== "klient" && <span className={DE_SIVO}>{s.koi}</span>}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
