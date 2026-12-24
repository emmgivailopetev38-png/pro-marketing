import Link from "next/link";
import { redirect } from "next/navigation";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { EK_EMPTY, EkPageHead } from "@/components/ekip/ui";
import { Forma } from "@/components/ekip/dogovori/Forma";
import { otKarton } from "@/components/ekip/dogovori/forma-rules";
import { DE_BUTON_2 } from "@/components/ekip/dogovori/vid";
import { type KartonZaForma, kartonZaForma } from "@/lib/dogovori/kartoni";
import { OBRAZCI, obrazec } from "@/lib/dogovori/obrazci";
import { nachalniDanni } from "@/lib/dogovori/podgotovka-rules";
import type { DogovorDanni, DogovorVid } from "@/lib/dogovori/tipove";
import { dogovorZaEkipa, nomerNa } from "@/lib/dogovori/za-stranicite";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { getTeamActor } from "@/lib/team/session";

export const dynamic = "force-dynamic";

/** ?vid=… нов договор (по желание &contact=<картон>), ?id=… поправка на чернова. */
export default async function NovDogovorPage({ searchParams }: { searchParams: Promise<{ vid?: string; id?: string; contact?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "dogovori")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const nav = await ekipNav(actor);

  let vid: DogovorVid | null = sp.vid && Object.hasOwn(OBRAZCI, sp.vid) ? (sp.vid as DogovorVid) : null;
  let id: string | null = null;
  let nomer: string | null = null;
  let nachalo: DogovorDanni | null = null;
  let karton: KartonZaForma | null = null;
  let offer_id: string | null = null;
  let bezKarton = false;
  if (sp.id) {
    const r = await dogovorZaEkipa(actor, sp.id);
    if (r.ok) {
      if (r.d.status !== "chernova" || !r.mozhe_da_pishe) redirect(`/ekip/dogovori/${r.d.id}`);
      ({ id, obrazec_vid: vid, danni: nachalo, offer_id } = r.d);
      nomer = nomerNa(r.d);
      // картонът вече не е достъпен: остава закачен, само без данните му
      if (r.d.contact_id) karton = (await kartonZaForma(actor, r.d.contact_id)) ?? { id: r.d.contact_id, ime: r.d.klient_ime, firma: "", imeil: "", telefon: "" };
    } else vid = null;
  } else if (vid) {
    nachalo = nachalniDanni(obrazec(vid));
    if (sp.contact) karton = await kartonZaForma(actor, sp.contact);
    bezKarton = !!sp.contact && !karton;
    if (karton) nachalo.poleta = { ...nachalo.poleta, ...otKarton(karton, nachalo.poleta) };
  }

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="dogovori" unread={nav.unread} />
      <main className="space-y-4 px-4 py-4">
        {vid && nachalo ? (
          <>
            <EkPageHead title={nomer ? `Чернова № ${nomer}` : "Нов договор"} sub={`${obrazec(vid).ime}. За: ${obrazec(vid).za_kogo}.`}>
              <Link href={id ? `/ekip/dogovori/${id}` : "/ekip/dogovori"} className={DE_BUTON_2}>
                Назад
              </Link>
            </EkPageHead>
            {bezKarton && <p role="alert" className="rounded-xl border border-amber-400/45 bg-amber-400/10 p-3 text-sm text-amber-200">Нямаш достъп до този картон или го няма. Избери клиента отново.</p>}
            <Forma key={id ?? vid} vid={vid} id={id} nachalo={nachalo} karton={karton} offer_id={offer_id} eSobstvenik={actor.kind === "owner"} />
          </>
        ) : (
          <div className={`${EK_EMPTY} space-y-3`}>
            <p>{sp.id ? "Няма такъв договор." : "Избери кой договор искаш от списъка с образците."}</p>
            <Link href="/ekip/dogovori" className={DE_BUTON_2}>
              Към „Договори“
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
