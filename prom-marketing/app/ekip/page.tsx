import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { getMemberById } from "@/lib/team/repository";
import { loadSetterQueue, searchLeadById, searchLeads, type KartiZa } from "@/lib/team/queue";
import { loadProspectQueue } from "@/lib/team/prospects";
import { loadTeamStari } from "@/lib/team/stari";
import { STARI_HINT, stariHeading, type StariPile } from "@/lib/team/stari-rules";
import { MEETING_MINUTES } from "@/lib/cal/types";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import type { QueueLead } from "@/lib/team/types";
import { PRODUKT_INFO } from "@/lib/leads/produkt";
import { loadMeetingMessages, noteViewerOf } from "@/lib/team/sreshti";
import { loadSreshtiZaFiltar, type SreshtaFiltarRed } from "@/lib/team/sreshti-filtar";
import { STATUS_PODRAZBIRANE, chipove, filtrirai, parseSreshtiFiltar, podrediSreshti, sreshtiHref } from "@/lib/team/sreshti-filtar-rules";
import { SreshtiFiltri } from "@/components/ekip/SreshtiFiltri";
import { SreshtiSpisak } from "@/components/ekip/SreshtiSpisak";
import { parseZvaneneView, urgentBanner, zvaneneHref, zvaneneTabs, type ZvaneneCounts, type ZvaneneView } from "@/lib/team/zvanene-vidove";
import { LeadCard } from "@/components/ekip/LeadCard";
import { BezplatnoSekcia, type BezplatnoRed } from "@/components/ekip/BezplatnoSekcia";
import { ClosersProvider } from "@/components/ekip/ClosersContext";
import { listClosers } from "@/lib/team/closer";
import { ProspectCard } from "@/components/ekip/ProspectCard";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { EK_EMPTY, EkPageHead } from "@/components/ekip/ui";
import { ZvaneneTabs } from "@/components/ekip/ZvaneneTabs";
import { ScriptPanel } from "@/components/ekip/ScriptPanel";
import { MeetingMessages } from "@/components/ekip/MeetingMessages";
import { NapredakStrip, preloadNapredakStrip } from "@/components/ekip/NapredakStrip";
import { UebinarOpashki } from "@/components/ekip/UebinarOpashki";
import { broiZaZvanene, zarediUebinarOpashka } from "@/lib/uebinar/prisastvie";
import { IZDANIYA, izdaniePoLabel } from "@/lib/uebinar/izdaniya";
import { NovLiid } from "@/components/ekip/NovLiid";
import { pravoNa } from "@/lib/team/prava";
import { zarediKandidati } from "@/lib/team/ruchen-liid";
import { mozheDaIzbira, type Kandidat } from "@/lib/team/ruchen-liid-rules";
import { samoPriOt } from "@/lib/team/samo-pri-rules";

export const dynamic = "force-dynamic";

/**
 * Опашката за звънене — „Моят ден“ на човека за срещите, разделена на четири
 * подкатегории (заявка на Димитър, 23.09.2026: един списък с всичко беше
 * пренаселен на телефон):
 *
 *   🆕 Първо обаждане — новите, най-новите най-горе
 *   🔁 За повторно    — отказали срещата, неявили се, обещано чуване за днес,
 *                       не вдигнали (картата стои, докато той сам не я скрие)
 *   🤝 От Ивайло      — стари картони, които Ивайло е дал на екипа
 *   🗂 Стари и топли  — всички останали без среща от септември насам (11.11.2026):
 *                       топлите, писаните без отговор и по-старите лийдове
 *   💜 Срещите        — съобщенията по Viber и уговорените часове
 *
 * Търсачката (върнал е обаждане — кой е?) стои на всеки изглед. Отказаната и
 * пропуснатата среща са прясна рана: лекуват се същия ден, затова червената
 * лента с линк към тях излиза на всеки изглед.
 *
 * Човек, който няма модула „Звънене“ (продавач, изпълнение, маркетинг), не
 * вижда чужд екран — /ekip го праща на неговия дом.
 */
/** Ред за „🆓 Търсят безплатно“: какво е поискал и отговорът му от формата. */
function bezplatnoRed(l: QueueLead): BezplatnoRed {
  const otgovor = l.form_answers.find((a) => /безплат/i.test(a.answer))?.answer ?? null;
  return {
    id: l.id,
    name: (l.full_name ?? "").trim() || l.company?.trim() || "Без име",
    createdAt: l.relead_at ?? l.created_at,
    detail: [l.offer_label, otgovor].filter(Boolean).join(" · ") || null,
  };
}

export default async function EkipPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    /** един картон по id (линкът „Отвори в Звънене“ от картона — без телефон/имейл в адреса) */
    k?: string | string[];
    vid?: string | string[];
    as?: string | string[];
    u?: string | string[];
    /** „💜 Срещите“: кой я букна · за какво е · как е минала (09.12.2026, Сезер) */
    bk?: string | string[];
    pr?: string | string[];
    st?: string | string[];
  }>;
}) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "zvanene")) redirect(homeFor(actor.member));

  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q ?? "").trim();
  const k = (Array.isArray(sp.k) ? sp.k[0] : sp.k ?? "").trim();
  const view = parseZvaneneView(sp.vid);
  // „🎓 Уебинар“: изданието от ?u= (иначе последното минало) — всяко със своите групи (04.12.2026).
  const now = new Date();
  const uRaw = Array.isArray(sp.u) ? sp.u[0] : sp.u;
  const iz = izdaniePoLabel(uRaw, now);
  const u = uRaw && uRaw === iz.label ? iz.label : null;
  // Всеки вижда своите лийдове (ротацията 50/50). Собственикът вижда всички, а с
  // ?as=<id> — точно опашката на човека, за да провери какво вижда той.
  const asId = actor.kind === "owner" ? ((Array.isArray(sp.as) ? sp.as[0] : sp.as) ?? "").trim() : "";
  const preview = asId ? await getMemberById(asId).catch(() => null) : null;
  const viewerId = actor.kind === "member" ? actor.member.id : (preview?.id ?? null);
  const callerName = actor.kind === "member" ? actor.name : (preview?.full_name ?? actor.name);
  // Лентата „Моят напредък“ почва да чете още сега, успоредно с опашката.
  if (view === "novi" || view === "studeni") preloadNapredakStrip(actor);
  // „💜 Срещите“ с филтрите: Ивайло вижда всички срещи, екипът (и прегледът ?as=) — срещите на екипа.
  const sreshtiViewer: "owner" | "member" = actor.kind === "owner" && !preview ? "owner" : "member";
  // „За какво е“ и в „🆕 Първо обаждане“ (09.12.2026, Сезер): същият ?pr= като в Срещите.
  const noviPrRaw = (Array.isArray(sp.pr) ? sp.pr[0] : sp.pr) ?? "";
  const noviPr = noviPrRaw === "ai_avtomatizacii" || noviPrRaw === "programa" ? noviPrRaw : null;
  // „➕ Нов лийд“ на ръка (11.12.2026): сетър, клоузър, мениджър, Ивайло; „Чий е“ избират само Ивайло и мениджърът.
  const novLiid = pravoNa(actor, "nov_liid") === null;
  const izbiraChiy = novLiid && mozheDaIzbira(actor);
  const kandidatiP = izbiraChiy ? zarediKandidati().catch(() => [] as Kandidat[]) : Promise.resolve([] as Kandidat[]);
  // Скорост (15.12.2026): числата по табовете, които не са на екрана — съобщенията за срещите
  // и „🎓 Уебинар“ — тръгват веднага, но страницата не ги чака: табовете излизат първо без тях
  // и числата идват след секунда в същия HTML (Suspense). Изгледът на екрана е същият.
  const msgsDueP: Promise<number> | null =
    view === "sreshti" ? null : loadMeetingMessages().then((r) => r.filter((m) => m.due).length).catch(() => 0);
  const uebinarBroiP: Promise<number | null> | null = view === "uebinar" ? null : broiZaZvanene(viewerId);
  msgsDueP?.catch(() => undefined);
  uebinarBroiP?.catch(() => undefined);
  // Пълните карти (бележки, форма, история) — само за списъците на отворения изглед.
  const kartiZa: KartiZa = view === "novi" || view === "povtorno" || view === "ivailo" ? view : "nikoi";
  const [queue, found, nav, msgs, cold, allClosers, uebinarOpashka, chakatPoIzdanie, sreshtiVsichki] = await Promise.all([
    loadSetterQueue(new Date(), viewerId, kartiZa),
    // Членът на екипа (и прегледът ?as=) не намира личните контакти на Ивайло — 17.12.2026.
    k ? searchLeadById(k, viewerId !== null) : q ? searchLeads(q, viewerId !== null) : Promise.resolve([] as QueueLead[]),
    ekipNav(actor),
    view === "sreshti" ? loadMeetingMessages().catch(() => []) : Promise.resolve([]),
    loadProspectQueue(viewerId).catch(() => ({ due: [], fresh: [], later: 0, freshTotal: 0 })),
    listClosers().catch(() => []),
    view === "uebinar" ? zarediUebinarOpashka(viewerId, callerName, now, iz).catch(() => null) : Promise.resolve(null),
    // „чакат N“ на табовете с изданията — само в „🎓 Уебинар“, само за другите издания (избраното е в опашката).
    view === "uebinar"
      ? Promise.all(IZDANIYA.map(async (i) => [i.label, i.slug === iz.slug ? undefined : await broiZaZvanene(viewerId, now, i)] as const))
      : Promise.resolve([] as ReadonlyArray<readonly [string, number | null | undefined]>),
    view === "sreshti"
      ? loadSreshtiZaFiltar(now, sreshtiViewer).catch((e) => {
          console.error("[ekip] филтрите на срещите:", e instanceof Error ? e.message : e);
          return null;
        })
      : Promise.resolve(null),
  ]);
  // Изборът „кой води срещата“ излиза само при двама и повече клоузъри и когато записва
  // не самият клоузър (неговите срещи са си негови).
  // Докато важи „всичко при един клоузър“ (samo-pri-rules.ts) избор няма — решава сървърът.
  const closerOptions =
    allClosers.length > 1 && !samoPriOt(allClosers) && !allClosers.some((c) => c.id === actor.member?.id)
      ? allClosers.map((c) => ({ id: c.id, name: c.full_name }))
      : [];
  // „Стари и топли“ се чете само когато изгледът е отворен — другите остават бързи.
  const inQueue = new Set(
    [...queue.fresh, ...queue.given, ...queue.cancelled, ...queue.noshow, ...queue.retry, ...queue.waiting].map((l) => l.id)
  );
  const stari = view === "stari" ? await loadTeamStari(new Date(), viewerId, inQueue) : null;
  const kandidati = await kandidatiP;
  const todayMeetings = queue.booked;
  // „💜 Срещите“: филтрите (09.12.2026, Сезер) — „👤 Мои“ е гледащият (при прегледа — човекът от ?as=).
  const sreshtiF = parseSreshtiFiltar(sp);
  const moi = actor.kind === "member" ? actor.member.slug : (preview?.slug ?? "ivailo");
  const sreshtiAs = preview ? preview.id : null;
  const sreshtiRows: SreshtaFiltarRed[] = sreshtiVsichki ? podrediSreshti(filtrirai(sreshtiVsichki, sreshtiF, moi), now) : [];
  const sreshtiChips = sreshtiVsichki ? chipove(sreshtiVsichki, sreshtiF, { moi, as: sreshtiAs }) : null;
  const sreshtiPodrazbirane = !sreshtiF.bk && !sreshtiF.pr && sreshtiF.st === STATUS_PODRAZBIRANE;
  const sreshtiIds = new Set(sreshtiRows.map((r) => r.id));
  // Съобщенията за срещите следват филтрите; без филтри (или ако четенето е паднало) — както досега.
  const msgsShown = sreshtiPodrazbirane || !sreshtiVsichki ? msgs : msgs.filter((m) => sreshtiIds.has(m.bookingId));
  const neVdigna = new Map((sreshtiVsichki ?? []).filter((r) => r.neVdigna && r.zvan).map((r) => [r.id, r.zvan!.at] as const));
  const msgsDue = msgs.filter((m) => m.due).length;
  const counts = {
    fresh: queue.fresh.length,
    cancelled: queue.cancelled.length,
    noshow: queue.noshow.length,
    retry: queue.retry.length,
    waiting: queue.waiting.length,
    given: queue.given.length,
    msgsDue,
    booked: todayMeetings.length,
    studeni: cold.due.length + cold.freshTotal,
    stari: stari ? stari.piles.topli.total + stari.piles.pisano.total + stari.piles.stari.total : null,
    // извън „🎓 Уебинар“ числото идва по-късно (TabsSBroiki) — дотогава табът е без число
    uebinar: uebinarOpashka ? uebinarOpashka.zaZvanene : null,
  };
  const tabs = zvaneneTabs(counts, view, u);
  const urgent = urgentBanner(view, counts);

  return (
    <ClosersProvider closers={closerOptions}>
    <div className="mx-auto max-w-2xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="zvanene" unread={nav.unread} />

      <main className="space-y-6 px-4 py-4">
        {preview && (
          <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-[var(--color-text-secondary)]">
            👀 Преглед: това е опашката на <b className="text-[var(--color-text-primary)]">{preview.full_name}</b> — само нейните/неговите
            лийдове от ротацията. <Link href="/ekip" className="underline">Обратно към целия екип</Link>
          </p>
        )}
        <EkPageHead title="📞 Звънене" sub="Кого да звъннеш сега — избери списък отдолу, натисни телефона и после какво стана.">
          {novLiid && <NovLiid az={actor.name} mozheIzbira={izbiraChiy} kandidati={kandidati} />}
        </EkPageHead>
        {msgsDueP || uebinarBroiP ? (
          <Suspense fallback={<ZvaneneTabs tabs={tabs} active={view} />}>
            <TabsSBroiki counts={counts} view={view} u={u} msgsDueP={msgsDueP} uebinarBroiP={uebinarBroiP} />
          </Suspense>
        ) : (
          <ZvaneneTabs tabs={tabs} active={view} />
        )}

        {urgent && (
          <Link
            href={zvaneneHref("povtorno")}
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-200"
          >
            <span>🔥 {urgent}</span>
            <span className="shrink-0 text-xs font-normal text-rose-200/70">виж ги →</span>
          </Link>
        )}

        <SearchForm q={q} view={view} />

        {(k || q) && (
          <section className="space-y-3">
            <h2 className="flex items-baseline justify-between gap-3 text-sm font-semibold uppercase tracking-[0.15em] text-[var(--color-text-primary)]">
              <span>
                {k ? `🔍 картонът · ${found.length}` : `🔍 „${q}“ · ${found.length}`}
              </span>
              <Link href={zvaneneHref(view)} className="text-xs normal-case tracking-normal text-[var(--color-text-tertiary)] underline">
                ✕ изчисти
              </Link>
            </h2>
            {found.length === 0 ? (
              <p className="rounded-2xl border border-white/10 p-4 text-center text-sm text-[var(--color-text-secondary)]">
                Няма такъв човек. Пробвай само последните 6 цифри от номера или част от името.
              </p>
            ) : (
              found.map((l) => <LeadCard key={`s-${l.id}`} lead={l} mode="search" setterName={callerName} />)
            )}
          </section>
        )}

        {view === "novi" && (() => {
          const noviFresh = noviPr ? queue.fresh.filter((l) => l.produkt === noviPr) : queue.fresh;
          return (
          <>
            <NapredakStrip actor={actor} />
            <Link href="/ekip/napredak#po-dni" data-po-dni-link className="block rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[13px] text-[var(--color-text-secondary)] hover:bg-white/5">
              📞 Разговорите ми по дни · колко съм звънял всеки ден →
            </Link>
            <ScriptPanel name={callerName} />
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-[var(--color-accent-cyan)]">
                🆕 Нови за първи разговор · {queue.fresh.length}
              </h2>
              {/* „За какво е“ и тук (09.12.2026, Сезер, гласово): същото 🏢/🎓 разделяне
                  като в „💜 Срещите“, през същия ?pr= — чиповете са линкове и адресът се споделя. */}
              {queue.fresh.some((l) => l.produkt) && (
                <div className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="За какво е">
                  {[
                    { p: null, label: "Всички", broi: queue.fresh.length, hint: null },
                    { p: "ai_avtomatizacii" as const, label: "🏢 AI автоматизации", broi: queue.fresh.filter((l) => l.produkt === "ai_avtomatizacii").length, hint: PRODUKT_INFO.ai_avtomatizacii.hint },
                    { p: "programa" as const, label: "🎓 Програмата", broi: queue.fresh.filter((l) => l.produkt === "programa").length, hint: PRODUKT_INFO.programa.hint },
                  ].map((c) => {
                    const on = noviPr === c.p;
                    const parts = [asId && preview ? `as=${encodeURIComponent(asId)}` : "", c.p ? `pr=${c.p}` : ""].filter(Boolean);
                    return (
                      <Link
                        key={c.label}
                        href={parts.length ? `/ekip?${parts.join("&")}` : "/ekip"}
                        scroll={false}
                        title={c.hint ?? undefined}
                        aria-current={on ? "true" : undefined}
                        className={`inline-flex min-h-11 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold ${on ? "border-[var(--color-accent-cyan)] bg-[var(--color-accent-cyan)]/20 text-[var(--color-accent-cyan)]" : "border-white/10 bg-white/[0.02] text-[var(--color-text-secondary)] hover:border-white/25"}`}
                      >
                        {c.label}
                        <span className="tabular-nums text-[var(--color-text-tertiary)]">{c.broi}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
              {queue.fresh.length === 0 ? (
                <p className={EK_EMPTY}>
                  Няма нови. Всеки нов лийд от рекламата идва тук сам — и на имейла ти.
                </p>
              ) : noviFresh.length === 0 ? (
                <p className={EK_EMPTY}>Няма нови за този продукт — виж „Всички“.</p>
              ) : (
                noviFresh.map((l) => <LeadCard key={l.id} lead={l} mode="fresh" setterName={callerName} />)
              )}
            </section>
            <BezplatnoSekcia redove={queue.bezplatno.map(bezplatnoRed)} />
          </>
          );
        })()}

        {view === "uebinar" && (
          <UebinarOpashki
            data={uebinarOpashka}
            setterName={callerName}
            izdaniya={chakatPoIzdanie.map(([label, n]) => ({ label, chakat: n === undefined ? (uebinarOpashka?.zaZvanene ?? null) : n }))}
          />
        )}

        {view === "studeni" && (
          <>
            <NapredakStrip actor={actor} />
            <section className="space-y-2 rounded-2xl border border-sky-400/20 bg-sky-400/[0.04] p-4 text-sm text-[var(--color-text-secondary)]">
              <p className="font-semibold text-[var(--color-text-primary)]">❄️ Студено обаждане за 60 секунди</p>
              <p>
                1. Кой си и защо звъниш — с „Как започваш“ от картата. 2. Един въпрос за тях: как им идват клиентите
                сега. 3. Искаш само {MEETING_MINUTES} минути с Ивайло, не продаваш. „Не“ е нормално — натисни и следващата.
              </p>
            </section>

            {cold.due.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-amber-300">⏰ Обещано обаждане · {cold.due.length}</h2>
                {cold.due.map((p) => (
                  <ProspectCard key={`sd-${p.id}`} prospect={p} />
                ))}
              </section>
            )}

            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-sky-300">
                ❄️ Нови · {cold.freshTotal}
                {cold.freshTotal > cold.fresh.length ? ` · на екрана първите ${cold.fresh.length}` : ""}
              </h2>
              {cold.fresh.length === 0 && cold.due.length === 0 ? (
                <p className={EK_EMPTY}>
                  Нямаш студени фирми за звънене. Ивайло ги раздава от „Студени обаждания“ — щом ти даде, излизат тук.
                </p>
              ) : (
                cold.fresh.map((p) => <ProspectCard key={`sf-${p.id}`} prospect={p} />)
              )}
            </section>

            {cold.later > 0 && (
              <p className="text-center text-xs text-[var(--color-text-tertiary)]">
                + {cold.later} насрочени за по-късно — излизат тук, когато им дойде часът.
              </p>
            )}
          </>
        )}

        {view === "povtorno" && (
          <>
            <BezplatnoSekcia redove={queue.bezplatno.map(bezplatnoRed)} />
            {/* 15.12.2026: след 7 опита без отговор картата излиза оттук — не изпада, стои в „🪫 Изчерпани“. */}
            <Link
              href="/ekip/izcherpani"
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-[var(--color-text-secondary)]"
            >
              <span>🪫 Изчерпани · 7 опита без отговор</span>
              <span className="shrink-0 text-[var(--color-text-tertiary)]">виж →</span>
            </Link>
            {queue.cancelled.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-rose-300">
                  ❌ Отказаха срещата · {queue.cancelled.length}
                </h2>
                <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">
                  Отмениха си часа. Звънни им ДНЕС и го премести — отказът най-често е за часа, не за разговора. Новият
                  час се записва от същата карта с „Записах среща“.
                </p>
                {queue.cancelled.map((l) => (
                  <LeadCard key={`c-${l.id}`} lead={l} mode="cancelled" />
                ))}
              </section>
            )}

            {queue.noshow.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-rose-300">
                  🙈 Не се явиха на срещата · {queue.noshow.length}
                </h2>
                <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">
                  Имаха час с Ивайло и не влязоха. Звънни, разбери какво е станало и запиши нов час от същата карта. Ако
                  не вдига — прати готовото съобщение по Viber и натисни „Не вдигна“.
                </p>
                {queue.noshow.map((l) => (
                  <LeadCard key={`n-${l.id}`} lead={l} mode="noshow" setterName={callerName} />
                ))}
              </section>
            )}

            <ScriptPanel name={callerName} />

            {queue.retry.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-amber-300">
                  🔁 За повторно днес · {queue.retry.length}
                </h2>
                {queue.retry.map((l) => (
                  <LeadCard key={l.id} lead={l} mode="retry" />
                ))}
              </section>
            )}

            {queue.waiting.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-amber-200/80">
                  📵 Чакат обратно обаждане · {queue.waiting.length}
                </h2>
                <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">
                  Не вдигнаха или чуване по-късно. Ако върнат обаждане, картата е тук — запиши срещата от нея. „Скрий“ я,
                  когато вече не ти трябва; за повторно излиза сама, когато ѝ дойде часът.
                </p>
                {queue.waiting.map((l) => (
                  <LeadCard key={l.id} lead={l} mode="waiting" setterName={callerName} />
                ))}
              </section>
            )}

            {counts.cancelled + counts.noshow + counts.retry + counts.waiting === 0 && (
              <p className={EK_EMPTY}>
                Нищо за повторно днес. Картите излизат тук сами, когато им дойде часът.
              </p>
            )}

            {queue.later > 0 && (
              <p className="text-center text-xs text-[var(--color-text-tertiary)]">
                + {queue.later} насрочени за следващите дни — ще излязат тук, когато денят им дойде. Дотогава ги намираш
                с търсачката.
              </p>
            )}
          </>
        )}

        {view === "ivailo" && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-violet-300">
              🤝 От Ивайло · {queue.given.length}
            </h2>
            {queue.given.length === 0 ? (
              <p className={EK_EMPTY}>
                Няма картони от Ивайло в момента. Като ти даде, излизат тук.
              </p>
            ) : (
              <>
                <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">
                  Хора, с които Ивайло вече е говорил веднъж — не вдигат, разбрали са се да се чуят и не са се обадили,
                  или контактът е бил съвсем кратък. Влизаш с повода отдолу („преди време говорихте с Ивайло…“) и търсиш
                  час за среща. Щом натиснеш изход, картата тръгва по обичайния път и излиза оттук.
                </p>
                {queue.given.map((l) => (
                  <LeadCard key={`g-${l.id}`} lead={l} mode="given" />
                ))}
              </>
            )}
          </section>
        )}

        {view === "stari" && stari && (
          <>
            {stari.error ? (
              <p className="rounded-2xl border border-rose-400/30 bg-rose-400/10 p-4 text-center text-sm text-rose-100">⚠️ {stari.error}</p>
            ) : counts.stari === 0 ? (
              <p className={EK_EMPTY}>
                Няма никой извън другите списъци. Всеки лийд от септември насам е или със среща, или с дата за обаждане.
              </p>
            ) : (
              (["topli", "pisano", "stari"] as StariPile[]).map((pile) => {
                const data = stari.piles[pile];
                if (data.total === 0) return null;
                return (
                  <section key={pile} className="space-y-3">
                    <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-amber-300">
                      {stariHeading(pile, data.total, data.leads.length)}
                    </h2>
                    <p className="-mt-1 text-xs text-[var(--color-text-tertiary)]">{STARI_HINT[pile]}</p>
                    {data.leads.map((l) => (
                      <LeadCard key={`st-${l.id}`} lead={l} mode="stari" setterName={callerName} />
                    ))}
                  </section>
                );
              })
            )}
          </>
        )}

        {view === "sreshti" && (
          <>
            {sreshtiChips ? (
              <SreshtiFiltri
                chips={sreshtiChips}
                pokazani={sreshtiRows.length}
                izchisti={sreshtiPodrazbirane ? null : sreshtiHref({ bk: null, pr: null, st: STATUS_PODRAZBIRANE }, sreshtiAs)}
              />
            ) : (
              <p className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">
                ⚠️ Филтрите на срещите не се заредиха — опресни страницата. Съобщенията за срещите са отдолу.
              </p>
            )}

            {msgsShown.length === 0 ? (
              sreshtiPodrazbirane && (
                <p className={EK_EMPTY}>
                  Няма предстоящи срещи с телефон за следващите дни.
                </p>
              )
            ) : (
              <MeetingMessages rows={msgsShown} setterName={callerName} viewer={noteViewerOf(actor)} neVdigna={neVdigna} />
            )}

            {sreshtiVsichki && (
              <SreshtiSpisak
                rows={sreshtiRows}
                viewer={noteViewerOf(actor)}
                vKartite={new Set(msgsShown.map((m) => m.bookingId))}
                praznoText={
                  sreshtiPodrazbirane
                    ? "Няма предстоящи срещи. Щом някой запише час — тук излиза с кой го записа и за какво е."
                    : "Няма срещи с тези филтри. Смени някой чип или „✕ изчисти филтрите“."
                }
              />
            )}
          </>
        )}
      </main>
    </div>
    </ClosersProvider>
  );
}

/** Табовете с числата, които идват по-късно (съобщенията за срещите, „🎓 Уебинар“). */
async function TabsSBroiki({
  counts,
  view,
  u,
  msgsDueP,
  uebinarBroiP,
}: {
  counts: ZvaneneCounts;
  view: ZvaneneView;
  u: string | null;
  msgsDueP: Promise<number> | null;
  uebinarBroiP: Promise<number | null> | null;
}) {
  const [msgsDue, uebinar] = await Promise.all([
    msgsDueP ? msgsDueP.catch(() => 0) : Promise.resolve(counts.msgsDue),
    uebinarBroiP ? uebinarBroiP.catch(() => null) : Promise.resolve(counts.uebinar ?? null),
  ]);
  return <ZvaneneTabs tabs={zvaneneTabs({ ...counts, msgsDue, uebinar }, view, u)} active={view} />;
}

/** Обикновена GET форма — работи и без JavaScript, на всеки телефон. */
function SearchForm({ q, view }: { q: string; view: string }) {
  return (
    <form method="get" action="/ekip" className="flex gap-2" role="search">
      <input type="hidden" name="vid" value={view} />
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder="Върна ли ти обаждане? Търси по телефон или име"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Търси по телефон или име"
        className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent-cyan)]/60"
      />
      <button
        type="submit"
        aria-label="Търси"
        className="min-h-11 min-w-12 rounded-xl border border-[var(--color-accent-cyan)]/50 px-4 text-sm font-semibold text-[var(--color-accent-cyan)]"
      >
        🔍
      </button>
    </form>
  );
}
