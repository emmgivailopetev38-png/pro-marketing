import "@/app/admin/(protected)/admin.css";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { TabloStefcho } from "@/components/admin/TabloStefcho";
import { PERIODI, zarediTablo, type Period } from "@/lib/tablo/danni";
import { TEKUSHTO, eMinalo, izdaniePoLabel, predstoyashtoIzdanie } from "@/lib/uebinar/izdaniya";
import type { Nivo } from "@/lib/tablo/metriki";
import { NapomnyaniyaTabloBlok } from "@/components/ekip/NapomnyaniyaTabloBlok";
import { zarediNapomnyaniyaTablo } from "@/lib/team/napomnyaniya";
import { PrateniTabloBlok } from "@/components/ekip/PrateniTabloBlok";
import { zarediPrateni } from "@/lib/team/prati-na-uebinara";
import { ZvaneneSledUebinaraBlok } from "@/components/ekip/ZvaneneSledUebinaraBlok";

export const dynamic = "force-dynamic";

/**
 * /ekip/tablo — таблото на уебинара за екипа (30.11.2026, Ивайло: „дай достъп на
 * Стефчо на таблото за лийдовете от първия уебинар“). Същите данни като /admin/tablo
 * (zarediTablo — една сметка), но парите (разход, цени, приход, ROAS) вижда само
 * собственикът; мениджърът и консултантът — бройките и процентите.
 */
export default async function EkipTabloPage({ searchParams }: { searchParams: Promise<{ p?: string; nivo?: string; u?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "tablo")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const period: Period = PERIODI.find((x) => x.kluch === sp.p)?.kluch ?? "vsichko";
  const nivo: Nivo = sp.nivo === "campaign" || sp.nivo === "adset" ? sp.nivo : "ad";
  const now = new Date();
  const iz = izdaniePoLabel(sp.u, now);
  // 04.12.2026: „🔔 Напомняния“ са за сегашното издание и само докато то предстои;
  // избраното минало издание вместо тях показва „📞 Звънене след уебинара“.
  const napomnyamo = predstoyashtoIzdanie(now)?.slug === TEKUSHTO.slug;
  // „🔔 Напомняния“ (01.12.2026) — паралелно с таблото; грешка в блока не сваля страницата.
  const [nav, t, napomnyaniya, prateni] = await Promise.all([
    ekipNav(actor),
    zarediTablo(period, now, iz),
    napomnyamo ? zarediNapomnyaniyaTablo().catch(() => null) : Promise.resolve(null),
    zarediPrateni(now, iz).catch(() => null),
  ]);
  const isOwner = actor.kind === "owner";

  return (
    <div className="pb-24">
      <div className="mx-auto max-w-5xl">
        <EkipHeader name={actor.name} isOwner={isOwner} nav={nav.items} section="tablo" unread={nav.unread} />
        <div className="space-y-3 px-4 py-3">
          {napomnyamo && <NapomnyaniyaTabloBlok t={napomnyaniya} etiket={TEKUSHTO.label} />}
          {eMinalo(iz, now) && <ZvaneneSledUebinaraBlok label={iz.label} grupi={t.zvaneneGrupi} />}
          <PrateniTabloBlok t={prateni} etiket={iz.label} />
        </div>
      </div>
      <div className="cc-bg">
        <TabloStefcho t={t} nivo={nivo} bezPari={!isOwner} osnova="/ekip/tablo" />
      </div>
    </div>
  );
}
