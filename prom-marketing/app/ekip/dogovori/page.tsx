import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { EK_CARD, EK_H2, EkPageHead } from "@/components/ekip/ui";
import { Odobrenie } from "@/components/ekip/dogovori/Odobrenie";
import { type RedSpisak, Spisak } from "@/components/ekip/dogovori/Spisak";
import { KAM_IVAILO, NE_OBESHTAVAME, STAPKI } from "@/components/ekip/dogovori/pravila-rules";
import { DE_BUTON, DE_BUTON_2, DE_SIVO } from "@/components/ekip/dogovori/vid";
import { dataBg, denSofia } from "@/lib/dogovori/dati-rules";
import { OBRAZCI, obrazec } from "@/lib/dogovori/obrazci";
import { logGreshka } from "@/lib/dogovori/sreda";
import { STATUS_ETIKET } from "@/lib/dogovori/status-rules";
import { type DogovorVSpisak, dogovorAdres, dovarshiNezavarsheni, gotoviChernovi, nomerNa, sasSmenenObrazec, sastoyanieOdobrenie, spisak, statusNa } from "@/lib/dogovori/za-stranicite";
import { allowed, ekipNav } from "@/lib/team/nav";
import { listMembers } from "@/lib/team/repository";
import { homeFor } from "@/lib/team/roles";
import { getTeamActor } from "@/lib/team/session";

export const dynamic = "force-dynamic";
/** Довършването на подписани договори (after) прави PDF-и. */
export const maxDuration = 60;

const chislo = (x: number | string | null) => (x === null ? null : Number(x));

function koga(d: DogovorVSpisak): string {
  const s = statusNa(d);
  if ((s === "podpisan" || s === "podpisan_harti") && d.podpisan_at) return `подписан на ${dataBg(denSofia(d.podpisan_at))}`;
  if (s === "izpraten" || s === "otvoren") return `чака подпис до ${dataBg(d.valid_until ?? "")}`;
  if (s === "iztekal") return `изтече на ${dataBg(d.valid_until ?? "")}`;
  return `от ${dataBg(denSofia(d.created_at))}`;
}

/** „Договори“ (24.12.2026): образците, моите договори и одобрението на Ивайло. */
export default async function DogovoriPage({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "dogovori")) redirect(homeFor(actor.member));
  // от картона на лийда: новият договор се отваря с неговите данни (достъпът се проверява във формата)
  const { contact } = await searchParams;
  const kamKarton = typeof contact === "string" && /^[0-9a-f-]{36}$/i.test(contact) ? `&contact=${contact}` : "";
  const eSobstvenik = actor.kind === "owner";
  const vizhdaDrugi = eSobstvenik || actor.member.role === "manager";
  const greshka = (kakvo: string) => (e: unknown) => (logGreshka(kakvo, null, e), null);
  const [nav, dogovori, odobrenie, hora] = await Promise.all([
    ekipNav(actor),
    spisak(actor).catch(greshka("списък")),
    sastoyanieOdobrenie().catch(greshka("състояние на одобрението")),
    vizhdaDrugi ? listMembers().catch(() => []) : Promise.resolve([]),
  ]);
  after(() => dovarshiNezavarsheni().catch(greshka("довършване")));

  const [gotovi, smeneni] = await Promise.all([
    gotoviChernovi((dogovori ?? []).filter((d) => d.status === "chernova").map((d) => d.id)),
    sasSmenenObrazec((dogovori ?? []).filter((d) => ["izpraten", "otvoren"].includes(statusNa(d)))),
  ]);
  const imena = new Map(hora.map((m) => [m.id, m.full_name]));
  const zameneni = new Set((dogovori ?? []).map((d) => d.zamestva_id));
  const redove: RedSpisak[] = (dogovori ?? []).map((d) => {
    const status = statusNa(d);
    const moga = eSobstvenik || d.owner_id === actor.member.id;
    return {
      id: d.id,
      nomer: nomerNa(d),
      obrazec: obrazec(d.obrazec_vid).ime,
      gotova: gotovi.has(d.id),
      klient: d.klient_ime,
      status,
      zamenen: zameneni.has(d.id),
      cena_kraina: chislo(d.cena_kraina),
      cena_mesechno: chislo(d.cena_mesechno),
      chaka_ivailo: status === "chernova" && !!d.chaka_sobstvenik_at,
      otkaz_chaka: !!d.otkaz_zayaven_at && status !== "otkaz_potrebitel",
      smenen: smeneni.has(d.id),
      adres: moga && ["izpraten", "otvoren", "podpisan", "podpisan_harti"].includes(status) ? dogovorAdres(d.token) : null,
      data: koga(d),
      chiy: vizhdaDrugi ? (d.owner_id ? (imena.get(d.owner_id) ?? "бивш колега") : "Ивайло") : null,
      moga,
    };
  });
  const broyach = Object.entries(Object.groupBy(dogovori ?? [], statusNa));
  const mozhe = eSobstvenik ? odobrenie?.deistva : odobrenie?.deistva && odobrenie.hora.some((h) => h.id === actor.member.id && h.upalnomoshten);

  return (
    <div className="mx-auto max-w-5xl pb-24">
      <EkipHeader name={actor.name} isOwner={eSobstvenik} nav={nav.items} section="dogovori" unread={nav.unread} />
      <main className="space-y-6 px-4 py-4">
        <EkPageHead title="Договори" sub="Готови договори, които клиентът подписва онлайн." />

        {!odobrenie ? (
          <p className="text-sm text-rose-300">Не успях да проверя одобрението на образците. Презареди след минута.</p>
        ) : eSobstvenik ? (
          <Odobrenie s={odobrenie} odobren_na={odobrenie.odobren_at && dataBg(denSofia(odobrenie.odobren_at))} />
        ) : (
          !mozhe && (
            <p className="rounded-xl border border-amber-400/45 bg-amber-400/10 p-3 text-sm text-amber-200">
              {odobrenie.deistva ? "Още не си в списъка на хората, които изпращат. Кажи на Ивайло да те добави. " : "Изпращането за подпис се включва, щом Ивайло одобри образците. "}
              Дотогава можеш да пишеш чернови.
            </p>
          )
        )}

        <section aria-labelledby="kak-z" className={`${EK_CARD} space-y-3`}>
          <h2 id="kak-z" className={EK_H2}>
            Как се ползва
          </h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {STAPKI.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <h3 className="font-semibold">Кога минава през Ивайло</h3>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {KAM_IVAILO.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold">Какво не обещаваме</h3>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {NE_OBESHTAVAME.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="obrazci-z" className="space-y-3">
          <h2 id="obrazci-z" className={EK_H2}>
            Образците
          </h2>
          {kamKarton && <p className="text-sm">Избери вида. Данните на клиента се попълват от картона му.</p>}
          <ul className="grid gap-3 sm:grid-cols-2">
            {Object.values(OBRAZCI).map((o) => (
              <li key={o.vid} className={`${EK_CARD} flex flex-col justify-between gap-3`}>
                <div>
                  <h3 className="font-semibold">{o.ime}</h3>
                  <p className={`mt-1 text-sm ${DE_SIVO}`}>За: {o.za_kogo}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/ekip/dogovori/nov?vid=${o.vid}${kamKarton}`} aria-label={`Нов договор: ${o.ime}`} className={DE_BUTON}>
                    Нов договор
                  </Link>
                  <a href={`/ekip/dogovori/obrazec/${o.vid}/pdf`} target="_blank" rel="noopener noreferrer" aria-label={`Празна бланка PDF: ${o.ime}`} className={DE_BUTON_2}>
                    Празна бланка PDF
                  </a>
                </div>
              </li>
            ))}
          </ul>
          <p className={`text-sm ${DE_SIVO}`}>Празната бланка е за четене и за среща. За подпис на ръка направи договора в системата, свали неговия PDF и после качи скана. Попълнена на ръка бланка не се отбелязва тук: дай я на Ивайло.</p>
        </section>

        <section aria-labelledby="moi-z" className="space-y-3">
          <h2 id="moi-z" className={EK_H2}>
            {eSobstvenik ? "Всички договори" : vizhdaDrugi ? "Договорите на екипа" : "Моите договори"}
          </h2>
          {broyach.length > 0 && <p className={`text-sm ${DE_SIVO}`}>{broyach.map(([s, x]) => `${STATUS_ETIKET[s as keyof typeof STATUS_ETIKET]}: ${x?.length ?? 0}`).join(", ")}</p>}
          {dogovori ? <Spisak redove={redove} dnes={denSofia()} eSobstvenik={eSobstvenik} /> : <p className="text-sm text-rose-300">Списъкът не се зареди. Презареди след минута.</p>}
        </section>
      </main>
    </div>
  );
}
