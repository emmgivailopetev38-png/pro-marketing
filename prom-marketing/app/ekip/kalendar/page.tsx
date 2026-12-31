import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { feedUrlFor, firstMeetingDay, kalendarObshti, loadCalendar, loadMeetingsBetween } from "@/lib/team/kalendar";
import { broiPoIzhod, kalendarHref, kalendarProzorec, periodOt, plusDni, ponedelnik } from "@/lib/team/kalendar-nazad-rules";
import { sofiaLocalToIso } from "@/lib/team/time";
import { buknatiOtMen, busyByCloser, defaultScope, groupByDay, ishodNa, isLive, isMovable, svarshila, svobodniChasove, visibleMeetings, type CalMeeting, type CalScope, type CalViewer } from "@/lib/team/kalendar-rules";
import { googleCalendarTemplateUrl } from "@/lib/cal/ics";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyLink, MeetUrlForm } from "@/components/ekip/KalendarTools";
import { GrafikGrid } from "@/components/ekip/GrafikGrid";
import { CopyPhone } from "@/components/ekip/CopyPhone";
import { MeetingMove } from "@/components/ekip/MeetingMove";
import { MeetingCloserMove } from "@/components/ekip/MeetingCloserMove";
import { celiZaKlouzar, otkazPremestiKlouzar } from "@/lib/team/premesti-klouzar-rules";
import { samoPriNadpis } from "@/lib/team/samo-pri-rules";
import { MeetingCancel } from "@/components/ekip/MeetingCancel";
import { MeetingOutcome } from "@/components/ekip/MeetingOutcome";
import { MeetingNotes } from "@/components/ekip/MeetingNotes";
import { isHanging, visibleHanging } from "@/lib/team/visyashti-rules";
import { isKonsultant } from "@/lib/team/types";
import { pravoNa } from "@/lib/team/prava";
import { noteViewerOf } from "@/lib/team/sreshti";
import type { NoteViewer } from "@/lib/team/sreshta-belezhki";
import { ekBadge } from "@/components/ekip/ui";
import { ProduktChip } from "@/components/ekip/ProduktChip";
import { ZatvorenChipView } from "@/components/ekip/ZatvorenKarta";
import { bukvalRed } from "@/lib/team/bukval-rules";
import { SvobodniChasove } from "@/components/ekip/SvobodniChasove";
import { SesiiRevStream } from "@/components/ekip/SesiiRevStream";

export const dynamic = "force-dynamic";

const TZ = "Europe/Sofia";
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const dayLabel = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });

const STATUS: Record<string, { label: string; cls: string }> = {
  completed: { label: "✅ проведена", cls: "text-emerald-300" },
  no_show: { label: "🙈 не се яви", cls: "text-rose-300" },
  cancelled: { label: "❌ отменена", cls: "text-orange-300" },
  rejected: { label: "❌ отменена", cls: "text-orange-300" },
};

function Meeting({
  m,
  past,
  canOpen,
  canMove = false,
  drugi = [],
  outcome = false,
  canNote = false,
  noteViewer = null,
}: {
  m: CalMeeting;
  past: boolean;
  canOpen: boolean;
  canMove?: boolean;
  /** „🔁 При <клоузър>“ — при кого може да мине срещата (31.12.2026); празно = без бутона */
  drugi?: Array<{ id: string; name: string }>;
  /** 📝 може да добавя бележки към срещата (07.12.2026) — четат ги всички */
  canNote?: boolean;
  /** кой гледа — за ✏️ / 🗑 на бележките */
  noteViewer?: NoteViewer | null;
  /** висяща среща: бутоните за изхода направо тук (30.11.2026; петте изхода — 02.12.2026) */
  outcome?: boolean;
}) {
  const st = STATUS[m.status] ?? (past ? { label: "⚠️ без отбелязан изход", cls: "text-amber-300" } : null);
  const add = googleCalendarTemplateUrl({
    startISO: m.at,
    minutes: m.minutes,
    title: `👤 Среща · ${m.name}${m.business ? ` (${m.business})` : ""}`,
    details: [m.phone ? `Телефон: ${m.phone}` : null, m.meetUrl ? `Meet: ${m.meetUrl}` : null, m.closer ? `Води: ${m.closer}` : null].filter(Boolean).join("\n"),
    location: m.meetUrl,
  });
  return (
    <li className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-semibold">
          <span className="text-base font-bold tabular-nums text-[var(--color-accent-cyan)]">{hhmm(m.at)}</span> · <span className="text-base">{m.name}</span>
          <ProduktChip produkt={m.produkt} small className="ml-2 align-middle" />
          {st && <span className={`ml-2 text-[11px] font-normal ${st.cls}`}>{st.label}</span>}
        </p>
        <p className="text-[11px] text-[var(--color-text-tertiary)]">
          води <b className="text-[var(--color-text-secondary)]">{m.closer ?? "Ивайло"}</b>
          {m.bukval ? ` · ${bukvalRed(m.bukval, m.poredna, m.bookedBy)}` : m.bookedBy ? ` · записа ${m.bookedBy}` : ""}
        </p>
      </div>
      {m.zatvoren && (
        <p className="mt-1 flex flex-wrap gap-1.5">
          <ZatvorenChipView z={m.zatvoren} />
        </p>
      )}
      <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
        {m.phone ? (
          <>
            <a href={`tel:${m.phone}`} className="text-sm font-semibold tabular-nums text-[var(--color-accent-cyan)]">
              {m.phone}
            </a>
            <CopyPhone phone={m.phone} className="ml-1.5" />
          </>
        ) : (
          "без телефон"
        )}
        {m.business ? ` · ${m.business}` : ""}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {m.meetUrl && !past && (
          <>
            <a href={m.meetUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-100 hover:bg-emerald-500/25">
              🎥 Влез в срещата
            </a>
            <CopyLink url={m.meetUrl} label="📋 Линк за клиента" />
          </>
        )}
        {!m.meetUrl && !past && <span className={ekBadge("amber")}>⚠️ няма Meet линк — клоузърът да си го сложи долу</span>}
        {!past && (
          <a href={add} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-lg border border-white/15 px-3 py-1.5 text-[var(--color-text-secondary)]">
            ➕ В моя Google Календар
          </a>
        )}
        {m.recording && (
          <a href={m.recording} target="_blank" rel="noreferrer" className="text-[var(--color-accent-cyan)] underline">
            🎥 запис
          </a>
        )}
        {/* Напомнянето на Ивайло (10.12.2026): запис без линк в системата се губи. Синхронът
            закача записите сам; когато не е успял, клоузърът слага споделения линк в бележката
            и нощната задача го взима оттам към картона. */}
        {past && !m.recording && canNote && (
          <span className={ekBadge("amber")}>
            🎥 няма запис — сподели го от Fathom с пълен достъп (Share → „Anyone with the link“) и пусни линка в бележката
          </span>
        )}
        {canMove && <MeetingMove bookingId={m.id} past={past} />}
        {!past && drugi.length > 0 && <MeetingCloserMove bookingId={m.id} name={m.name} drugi={drugi} />}
        {/* 04.12.2026 (Тео): срещата отпадна преди часа ѝ — отменя се веднага и часът се освобождава за друг. */}
        {canMove && !past && <MeetingCancel bookingId={m.id} name={m.name} when={`${shortDay(new Date(m.at).toLocaleDateString("sv-SE", { timeZone: TZ }))} ${hhmm(m.at)}`} />}
        {/* 15.12.2026: към картона на лийда — цялата история от началото (/ekip/liid/[id]). */}
        {canOpen && (
          <Link href={`/ekip/liid/sreshta/${m.id}`} className="font-semibold text-[var(--color-accent-cyan)] underline">
            картонът →
          </Link>
        )}
        {/* 17.12.2026: след срещата — поръчка на лично демо от картона, със записа на тази среща. */}
        {canOpen && past && canNote && (
          <Link href={`/ekip/liid/sreshta/${m.id}?demo=1`} className="font-semibold text-violet-300 underline">
            🎁 Поръчай демо
          </Link>
        )}
      </div>
      <MeetingNotes bookingId={m.id} notes={m.notes ?? []} viewer={noteViewer} canWrite={canNote} />
      {outcome && <MeetingOutcome bookingId={m.id} name={m.name} when={`${shortDay(new Date(m.at).toLocaleDateString("sv-SE", { timeZone: TZ }))} ${hhmm(m.at)}`} />}
    </li>
  );
}

/**
 * „📅 Календар“ — всички срещи на екипа на едно място: кой кога е зает, с кой
 * линк е срещата, как влиза в личния календар на всеки и как се записва (Fathom).
 */
export default async function KalendarPage({ searchParams }: { searchParams: Promise<{ v?: string; c?: string; g?: string; bk?: string; sedmica?: string; mesec?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "kalendar")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const now = new Date();
  // 🗂 Историята назад (15.12.2026): седмица/месец от адреса, до първата среща в базата.
  // Чете се заедно с календара (хората и картоните — веднъж за двете); периодът без първата среща
  // е същият освен ако адресът сочи преди нея — само тогава историята се чете още веднъж.
  const dnes = now.toLocaleDateString("sv-SE", { timeZone: TZ });
  const obshti = kalendarObshti();
  const istoriaZa = (p: { ot: string; doIzkl: string }) =>
    loadMeetingsBetween(sofiaLocalToIso(`${p.ot}T00:00`) ?? now.toISOString(), sofiaLocalToIso(`${p.doIzkl}T00:00`) ?? now.toISOString(), obshti);
  // 🗓 Календарите назад и напред (18.12.2026): един ?sedmica води и мрежите горе, и историята долу.
  // Напред — до 6 седмици (свободните часове по-нататък не трябват).
  const doSedmica = ponedelnik(plusDni(dnes, 42));
  const bezParva = periodOt(sp, dnes, null, doSedmica);
  const [nav, data, parva, istoriaBezParva] = await Promise.all([ekipNav(actor), loadCalendar(now, 7, 45, true, obshti), firstMeetingDay().catch(() => null), istoriaZa(bezParva)]);
  const period = periodOt(sp, dnes, parva, doSedmica);
  const istoria = period.ot === bezParva.ot && period.doIzkl === bezParva.doIzkl ? istoriaBezParva : await istoriaZa(period);
  const prozorec = kalendarProzorec(sp, dnes, parva, doSedmica);
  // Мрежите за избрана седмица четат същите срещи като историята (всички изходи); без ?sedmica — днес + 6 дни.
  const mrezhaOtIstoria = !prozorec.podrazbirane && period.vid === "sedmica" && period.ot === prozorec.ot;
  const mrezhaSreshti = prozorec.podrazbirane
    ? data.meetings
    : mrezhaOtIstoria
      ? istoria.meetings
      : (await istoriaZa({ ot: prozorec.ot, doIzkl: plusDni(prozorec.ot, 7) })).meetings;
  const viewer: CalViewer =
    actor.kind === "owner" ? { kind: "owner", id: null, name: actor.name, role: "owner" } : { kind: "member", id: actor.member.id, name: actor.member.full_name, role: actor.member.role };
  const closerIds = new Set(data.closers.map((c) => c.id));
  const scope: CalScope = sp.v === "all" ? "all" : sp.v === "mine" ? "mine" : defaultScope(viewer);
  // „👤 Букнати от мен“ (15.12.2026, Сезер и Рей): само срещите, които гледащият е записал —
  // от целия екип (за Ивайло — всичко), без значение кой ги води.
  const moi = actor.kind === "member" ? actor.member.slug : "ivailo";
  const buknati = sp.bk === "moi";
  let list = buknati ? buknatiOtMen(visibleMeetings(data.meetings, viewer, "all", closerIds), moi) : visibleMeetings(data.meetings, viewer, scope, closerIds);
  const pick = !buknati && sp.c && closerIds.has(sp.c) ? sp.c : null;
  if (pick) list = list.filter((m) => m.closerId === pick);

  const nowIso = now.toISOString();
  const upcoming = groupByDay(list.filter((m) => m.at >= nowIso && isLive(m.status)));
  // Минала среща на екипа = води я човек от екипа (и бивш клоузър — замразен в срещата), не само днешните клоузъри.
  const ekipIds = new Set(istoria.members.map((m) => m.id));
  let past = buknati ? buknatiOtMen(visibleMeetings(istoria.meetings, viewer, "all", ekipIds), moi) : visibleMeetings(istoria.meetings, viewer, scope, ekipIds);
  if (pick) past = past.filter((m) => m.closerId === pick);
  // Броячът до чипа: предстоящите + тези в избрания период назад, записани от гледащия.
  const broiBuknati =
    buknatiOtMen(visibleMeetings(data.meetings, viewer, "all", closerIds), moi).filter((m) => m.at >= now.toISOString() && isLive(m.status)).length +
    // предстоящите живи вече са в първия събираем — тук само миналите и неживите (историята ходи и напред)
    buknatiOtMen(visibleMeetings(istoria.meetings, viewer, "all", ekipIds), moi).filter((m) => !(m.at >= now.toISOString() && isLive(m.status))).length;
  const pastDays = groupByDay([...past].sort((a, b) => a.at.localeCompare(b.at))).reverse();
  const broi = broiPoIzhod(past, now);
  const navHref = (per: string | null) => kalendarHref({ v: sp.v, c: sp.c, g: sp.g, bk: buknati ? "moi" : null }, per);
  // ⚠️ Висящите — минали срещи без изход, БЕЗ таван назад (30.11.2026: 13.11, 17.11, 23.11 не се виждаха никъде).
  // Ивайло — всички; мениджърът — срещите на екипа (не личните на Ивайло); клоузърът — своите. Най-старите първи.
  const hanging = visibleHanging(
    data.meetings.filter((m) => isHanging(m.status, m.at, now)),
    actor.kind === "owner" ? { kind: "owner" } : { kind: "member", role: actor.member.role, id: actor.member.id },
    closerIds
  ).sort((a, b) => a.at.localeCompare(b.at));
  const canMarkHere = actor.kind === "owner" || !isKonsultant(actor.member);
  // Целият екип (25.11.2026): клоузърите (водят срещи) и сетърите (звънят) — всеки със своя график.
  const people = [
    ...data.closers.map((c) => ({ id: c.id, name: c.name, org: c.org, grafik: c.grafik, role: "sales" as const })),
    ...data.setters.map((x) => ({ id: x.id, name: x.name, org: x.org, grafik: x.grafik, role: "setter" as const })),
  ];
  // Назад в мрежите излиза и който вече не е клоузър, ако е водил среща в тази седмица (без график).
  // Само срещите в дните на мрежата — data.meetings носи и стари висящи (без таван назад).
  const dniMrezha = new Set(prozorec.dni);
  const vodeshti = new Set(
    mrezhaSreshti.filter((m) => dniMrezha.has(new Date(m.at).toLocaleDateString("sv-SE", { timeZone: TZ }))).map((m) => m.closerId).filter((x): x is string => !!x)
  );
  const bivshi = data.members
    .filter((x) => vodeshti.has(x.id) && !closerIds.has(x.id))
    .map((x) => ({ id: x.id, name: `${x.full_name}${x.active ? "" : " (бивш)"}`, org: x.org ?? "", grafik: null, role: "sales" as const }));
  const mrezhaKlozari = [...data.closers, ...bivshi];
  const mrezhaIds = new Set(mrezhaKlozari.map((c) => c.id));
  const mrezhaNaKlozari = mrezhaSreshti.filter((m) => m.closerId && mrezhaIds.has(m.closerId));
  const hora = [...people, ...bivshi.filter((b) => !people.some((p) => p.id === b.id))];
  const busy = busyByCloser(mrezhaNaKlozari, hora, now, prozorec.dni);
  // 🟢 Свободните часове на клоузърите, час по час (08.12.2026, Сезер) — със срещите на всички клоузъри,
  // независимо от избрания изглед горе. Назад — какво се е случило в тези часове (18.12.2026).
  const svobodni = svobodniChasove(mrezhaNaKlozari, mrezhaKlozari, now, prozorec.dni);
  const sedmicaSluchi = svobodni.days.reduce(
    (s, d) => ({ doshal: s.doshal + d.minali.doshal, nedoshal: s.nedoshal + d.minali.nedoshal, otmenena: s.otmenena + d.minali.otmenena, bez: s.bez + d.minali.bez }),
    { doshal: 0, nedoshal: 0, otmenena: 0, bez: 0 }
  );
  const sedmicaMinali = sedmicaSluchi.doshal + sedmicaSluchi.nedoshal + sedmicaSluchi.otmenena + sedmicaSluchi.bez;
  const kalHref = (per: string | null) => kalendarHref({ v: sp.v, c: sp.c, g: sp.g, bk: buknati ? "moi" : null }, per, "kalendar");
  const sedmicaQ = prozorec.podrazbirane ? "" : `&sedmica=${prozorec.ot}`;
  const todayKey = now.toLocaleDateString("sv-SE", { timeZone: TZ });
  const me = actor.kind === "member" ? actor.member : null;
  const isCloser = me?.role === "sales";
  const feed = isCloser ? null : feedUrlFor(me ? me.id : "owner");
  const webcal = feed ? feed.replace(/^https:/, "webcal:") : null;
  // Картонът на лийда (15.12.2026) — за всеки, който вижда „Лийдове“.
  const canOpen = allowed(actor, "liidove");
  const canNote = pravoNa(actor, "sreshta") === null;
  const noteViewer = noteViewerOf(actor);
  // „🕐 Премести“: клоузърът — своите срещи; сетърът, мениджърът и Ивайло — срещите на екипа (lib/team/premesti.ts).
  const mayMove = (m: CalMeeting) =>
    (m.status === "accepted" || m.status === "pending") &&
    (actor.kind === "owner" ||
      // Консултантът (Стефчо) само гледа — без „🕐 Премести“ (сървърът също му отказва).
      (!isKonsultant(me) &&
        (me?.role === "sales" ? m.closerId === me.id : (me?.role === "setter" || me?.role === "manager") && !!m.closerId && closerIds.has(m.closerId))));
  // „🔁 При <клоузър>“ (31.12.2026): предстояща среща минава при другия клоузър — правилото е в premesti-klouzar-rules.ts.
  const drugiZa = (m: CalMeeting) =>
    otkazPremestiKlouzar(
      actor.kind === "owner" ? { kind: "owner" } : { kind: "member", role: me?.role ?? "", konsultant: isKonsultant(me) },
      { closerId: m.closerId, status: m.status, at: m.at },
      closerIds,
      now
    ) === null
      ? celiZaKlouzar(data.closers, m.closerId).map((c) => ({ id: c.id, name: c.name }))
      : [];
  // Докато всяка нова среща е при един клоузър (samo-pri-rules.ts) — ред най-горе, за да го знае екипът.
  const samoPri = samoPriNadpis(data.members.filter((x) => closerIds.has(x.id)), now);
  const ownGrid = !!me && (me.role === "sales" || me.role === "setter");
  const seesTeam = actor.kind === "owner" || me?.role === "manager";
  const grafikOf = ownGrid ? people.find((x) => x.id === me!.id) ?? null : seesTeam ? people.find((x) => x.id === sp.g) ?? people[0] ?? null : null;
  const orgOf = (o?: string | null) => (o ?? "").trim() || "promarketing";
  const canEditGrid =
    !!grafikOf && (ownGrid || actor.kind === "owner" || (me?.role === "manager" && orgOf(me.org) === orgOf(grafikOf.org)));
  // Срещите в „📅 Календарът“ на човека: предстоящите живи + свършилите с изхода (18.12.2026).
  // В избрана седмица — срещите на тази седмица; иначе днес + 2 седмици от data.meetings.
  const grafikMeetings = grafikOf && grafikOf.role === "sales"
    ? (prozorec.podrazbirane ? data.meetings : mrezhaSreshti)
        .filter((m) => m.closerId === grafikOf.id && (svarshila(m, now) || isLive(m.status)))
        .map((m) => ({ at: m.at, minutes: m.minutes, name: m.name, ishod: svarshila(m, now) ? ishodNa(m.status) : undefined }))
    : [];
  const grafikHref = (per: string | null) => kalendarHref({ v: sp.v, c: sp.c, g: sp.g, bk: buknati ? "moi" : null }, per, "grafik");
  const grafikSedmica = {
    dni: prozorec.podrazbirane ? null : prozorec.dni,
    label: prozorec.label,
    nazad: prozorec.prev ? grafikHref(prozorec.prev) : null,
    napred: prozorec.next ? grafikHref(prozorec.next) : null,
    dnes: prozorec.podrazbirane ? null : grafikHref(null),
  };
  const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-4";
  const chip = (on: boolean) =>
    `inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold ${on ? "border-[var(--color-accent-cyan)] bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]" : "border-white/10 text-[var(--color-text-secondary)]"}`;
  const href = (v: CalScope, c: string | null) => `/ekip/kalendar?v=${v}${c ? `&c=${c}` : ""}${sedmicaQ}`;
  const total = upcoming.reduce((s, d) => s + d.meetings.length, 0);

  return (
    <div className="mx-auto max-w-5xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="kalendar" unread={nav.unread} />
      <main className="space-y-5 px-4 py-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">📅 Календар · срещите</h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Кой кога има среща, с кой линк е и как влиза в твоя календар. Нова среща се записва от картата на човека — „Записах среща“.
              🎥 Записът от Fathom се закача сам; ако го няма, сподели го с пълен достъп и пусни линка в бележката към срещата — системата го прибира на картона.
            </p>
          </div>
          <nav className="flex flex-wrap gap-1.5" aria-label="Изглед">
            {viewer.kind === "member" && (viewer.role === "sales" || viewer.role === "setter") && (
              <Link href={href("mine", null)} className={chip(scope === "mine" && !pick && !buknati)}>
                Моите
              </Link>
            )}
            <Link href={`/ekip/kalendar?v=all&bk=moi${sedmicaQ}`} className={chip(buknati)} aria-current={buknati ? "true" : undefined}>
              👤 Букнати от мен · {broiBuknati}
            </Link>
            <Link href={href("all", null)} className={chip(scope === "all" && !pick && !buknati)}>
              Целият екип
            </Link>
            {data.closers.map((c) => (
              <Link key={c.id} href={href("all", c.id)} className={chip(pick === c.id)}>
                {c.name}
              </Link>
            ))}
          </nav>
        </div>

        {samoPri && (
          <p className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-100">
            📌 {samoPri} Среща се мести на ръка с „🔁 При …“ на самата среща.
          </p>
        )}

        {/* 📅 Час при Рей или Дани (RevStream): разбор, ролева игра, обсъждане. Консултантът само гледа, без линковете. */}
        {!isKonsultant(me) && <SesiiRevStream />}

        {/* 🗓 Календарите назад и напред (18.12.2026, Ивайло): една лента води мрежите долу и историята. */}
        <nav id="kalendar" aria-label="Седмица в календара" className="flex scroll-mt-4 flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--color-accent-cyan)]/40 bg-[var(--color-accent-cyan)]/[0.06] px-3 py-2.5">
          <div>
            <p className="text-sm font-semibold">
              🗓 {prozorec.podrazbirane ? "Следващите 7 дни, от днес" : `Седмицата ${prozorec.label}`}
              {!prozorec.podrazbirane && prozorec.dni.includes(todayKey) ? " · тази седмица" : ""}
            </p>
            <p className="text-[11px] text-[var(--color-text-tertiary)]">
              {sedmicaMinali > 0
                ? `Какво се случи: ${sedmicaMinali} ${sedmicaMinali === 1 ? "среща" : "срещи"} · ✅ ${sedmicaSluchi.doshal} дойдоха · 🙈 ${sedmicaSluchi.nedoshal} не дойдоха · ❌ ${sedmicaSluchi.otmenena} отменени${sedmicaSluchi.bez ? ` · ⚠️ ${sedmicaSluchi.bez} без изход` : ""}`
                : prozorec.minal
                  ? "В тази седмица клоузърите нямаха срещи."
                  : "Върни календара назад, за да видиш какво се е случило — всяка среща стои в часа си с изхода."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {prozorec.prev ? (
              <Link href={kalHref(prozorec.prev)} className={chip(false)}>
                ← седмица назад
              </Link>
            ) : (
              <span className={`${chip(false)} opacity-40`}>← началото</span>
            )}
            {!prozorec.podrazbirane && (
              <Link href={kalHref(null)} className={chip(true)}>
                Днес
              </Link>
            )}
            {prozorec.next ? (
              <Link href={kalHref(prozorec.next)} className={chip(false)}>
                седмица напред →
              </Link>
            ) : (
              <span className={`${chip(false)} opacity-40`}>напред →</span>
            )}
          </div>
        </nav>

        {mrezhaKlozari.length > 0 && (
          <section className={card} id="svobodni">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">
              {prozorec.minal ? `🗓 Какво се случи · кой клоузър с кого · ${prozorec.label}` : `🟢 Свободни часове · кой клоузър кога може · ${prozorec.label}`}
            </h2>
            <p className="mb-3 mt-1 text-xs text-[var(--color-text-tertiary)]">
              {prozorec.minal
                ? "Всяка среща стои в часа си с изхода: ✅ дойде · 🙈 не дойде · ❌ отменена · ⚠️ без отбелязан изход. Цъкни името — отваря картона, там е всичко с човека."
                : "Преди да запишеш час, виж тук кой е свободен и кой вече е в календара. Срещата се записва от картата на човека — „Записах среща“. Минала среща стои с изхода си."}
            </p>
            <SvobodniChasove data={svobodni} today={todayKey} kartonZa={canOpen ? (id) => `/ekip/liid/sreshta/${id}` : null} />
          </section>
        )}

        {grafikOf && (
          <section className="scroll-mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.05] p-4" id="grafik">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🗓 {ownGrid ? "Моят график" : `Графикът на ${grafikOf.name}`}</h2>
                <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
                  {ownGrid
                    ? grafikOf.role === "sales"
                      ? "Кога можеш да водиш срещи. Цъкни часовете — записва се само, а сетърът записва срещи само в тях."
                      : "Кога си на линия и звъниш. Цъкни часовете — записва се само, а екипът вижда кога си на линия."
                    : `${grafikOf.role === "sales" ? "💼 Клоузър — кога може да води срещи." : "📞 Сетър — кога е на линия и звъни."} ${
                        canEditGrid ? "Можеш да го нагласиш вместо него." : "Нагласява си го сам."
                      }`}
                </p>
              </div>
              {!ownGrid && people.length > 1 && (
                <nav className="flex flex-wrap gap-1.5" aria-label="Чий график">
                  {people.map((x) => (
                    <Link key={x.id} href={`/ekip/kalendar?g=${x.id}`} className={chip(x.id === grafikOf.id)}>
                      {x.role === "sales" ? "💼" : "📞"} {x.name}
                    </Link>
                  ))}
                </nav>
              )}
            </div>
            <div className="mt-3">
              <GrafikGrid
                key={grafikOf.id}
                memberId={grafikOf.id}
                name={grafikOf.name}
                initial={grafikOf.grafik}
                meetings={grafikMeetings}
                nowIso={nowIso}
                editable={canEditGrid}
                self={ownGrid}
                role={grafikOf.role}
                sedmica={grafikSedmica}
              />
            </div>
          </section>
        )}

        <section className={card}>
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🕒 Кой кога е на линия и кога е зает · {prozorec.label}</h2>
          <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
            Преди да запишеш час, виж кой клоузър е на линия и свободен. Двамата клоузъри могат да имат срещи по едно и също време; при „По ред“ системата дава срещата на
            свободния. Извън графика на клоузъра среща не се записва.
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-[10px] uppercase tracking-wider text-[var(--color-text-tertiary)]">
                  <th className="px-2 py-2">Ден</th>
                  {hora.map((x) => (
                    <th key={x.id} className="px-2 py-2">
                      {x.role === "sales" ? "💼" : "📞"} {x.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {busy.map((d) => (
                  <tr key={d.day} className={`border-b border-white/5 align-top ${d.day === todayKey ? "bg-[var(--color-accent-cyan)]/[0.05]" : ""}`}>
                    <td className="px-2 py-2 text-xs capitalize text-[var(--color-text-secondary)]">
                      {shortDay(d.day)}
                      {d.day === todayKey ? <span className="block text-[10px] normal-case text-[var(--color-accent-cyan)]">днес</span> : null}
                    </td>
                    {d.slots.map((s) => (
                      <td key={s.closer} className="px-2 py-2 text-xs tabular-nums">
                        {d.minal ? (
                          // Мина: графикът не важи — само какво се е случило.
                          <span className="text-[var(--color-text-secondary)]">
                            {s.times.length ? `срещи: ${s.times.join(" · ")}` : s.role === "setter" ? "" : <span className="text-[var(--color-text-tertiary)]">нямаше срещи</span>}
                          </span>
                        ) : s.hours === null ? (
                          <span className="text-[var(--color-text-tertiary)]">без график</span>
                        ) : s.hours ? (
                          <span className="text-emerald-300">на линия {s.hours} ч.</span>
                        ) : (
                          <span className="text-rose-300/80">не е на линия</span>
                        )}
                        {!d.minal && (
                          <span className="block text-[var(--color-text-secondary)]">
                            {s.times.length ? `срещи: ${s.times.join(" · ")}` : s.hours === "" || s.role === "setter" ? "" : "няма срещи"}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.closers.length === 0 && <p className="mt-2 text-sm text-[var(--color-text-secondary)]">Още няма клоузър с вход.</p>}
          <p className="mt-2 text-[11px] text-[var(--color-text-tertiary)]">💼 клоузър (води срещите) · 📞 сетър (звъни). Всеки си нагласява часовете в „🗓 Моят график“ горе.</p>
        </section>

        <section className={card}>
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">📅 Предстоящи срещи · {total}</h2>
          {upcoming.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">Няма записани срещи напред. Щом сетърът натисне „Записах среща“, срещата излиза тук и в календарите.</p>
          ) : (
            <div className="mt-2 space-y-4">
              {upcoming.map((d) => (
                <div key={d.day}>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">{dayLabel(d.day)}</p>
                  <ul className="space-y-2">
                    {d.meetings.map((m) => (
                      <Meeting key={m.id} m={m} past={false} canOpen={canOpen} canNote={canNote} noteViewer={noteViewer} canMove={mayMove(m)} drugi={drugiZa(m)} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {hanging.length > 0 && (
          <section className="rounded-2xl border border-amber-400/40 bg-amber-400/[0.06] p-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-amber-200">⚠️ Минали срещи без изход · {hanging.length}</h2>
            <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
              {actor.kind === "owner" ? "Всички висящи, най-старите първи." : actor.member.role === "manager" ? "Висящите на екипа (срещите на клоузърите), най-старите първи." : "Твоите висящи, най-старите първи."} Отбележи изхода (💰 затворена · 📄 оферта · 🚫 без оферта (DQ) · 🙈 не се яви · ❌ отменена от теб) — или „🕐
              Премести“, ако не се е състояла (новият час е поне 30 мин напред). При „не се яви“ никой не звъни сам — само ако отметнеш „да го потърси екипът/Ели пак“.
            </p>
            <ul className="mt-3 space-y-2">
              {hanging.map((m) => (
                <li key={m.id} className="list-none">
                  <p className={`mb-1.5 ${ekBadge("amber")}`}>⚠️ от {shortDay(new Date(m.at).toLocaleDateString("sv-SE", { timeZone: TZ }))}</p>
                  <ul>
                    <Meeting m={m} past canOpen={canOpen} canNote={canNote} noteViewer={noteViewer} canMove={mayMove(m)} outcome={canMarkHere} />
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={card} id="istoria">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">
                {period.ot > ponedelnik(dnes) ? "📋 Срещите в седмицата" : "🗂 История на срещите"} · {period.label}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
                {broi.vsichki} срещи · ✅ {broi.doshli} дошли · 🙈 {broi.neDoshli} не дошли · ❌ {broi.otmeneni} отменени
                {broi.bezIzhod > 0 ? <span className="text-amber-300"> · ⚠️ {broi.bezIzhod} без изход</span> : null}
                {broi.predstoyat > 0 ? ` · 📅 ${broi.predstoyat} предстоят` : ""}. Цъкни „картонът →“: там е всичко с човека от началото.
              </p>
            </div>
            <nav className="flex flex-wrap items-center gap-1.5" aria-label="Период">
              {period.prev ? (
                <Link href={navHref(period.prev)} className={chip(false)}>
                  ← {period.vid === "sedmica" ? "седмица" : "месец"}
                </Link>
              ) : (
                <span className={`${chip(false)} opacity-40`}>← началото</span>
              )}
              {period.next ? (
                <Link href={navHref(period.next)} className={chip(false)}>
                  {period.vid === "sedmica" ? "седмица" : "месец"} →
                </Link>
              ) : (
                <span className={`${chip(false)} opacity-40`}>{period.ot > ponedelnik(dnes) ? "напред →" : "днес"}</span>
              )}
              <Link href={navHref(period.smeni)} className={chip(false)}>
                {period.vid === "sedmica" ? "📆 Целият месец" : "🗓 По седмици"}
              </Link>
              {!period.tekusht && (
                <Link href={navHref(null)} className={chip(true)}>
                  Тази седмица
                </Link>
              )}
            </nav>
          </div>
          {pastDays.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--color-text-secondary)]">Няма срещи в този период.</p>
          ) : (
            <div className="mt-3 space-y-4">
              {pastDays.map((d) => (
                <div key={d.day}>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">{dayLabel(d.day)}</p>
                  <ul className="space-y-2">
                    {[...d.meetings].reverse().map((m) => {
                      const minala = m.at < nowIso;
                      return <Meeting key={m.id} m={m} past={minala} canOpen={canOpen} canNote={canNote} noteViewer={noteViewer} canMove={mayMove(m) && (!minala || isMovable(m.status))} />;
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] text-[var(--color-text-tertiary)]">Изходът (проведена · не се яви · DQ) се отбелязва от водещия в „💼 Продажби“ или горе при висящите.</p>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className={card}>
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">📲 Срещите в твоя календар</h2>
            {isCloser ? (
              <div className="mt-2 space-y-2 text-sm text-[var(--color-text-secondary)]">
                <p>
                  Всяка твоя среща идва като <b>покана на имейла ти</b> и влиза сама в календара ти, с напомняне 15 минути преди. Само първия път натисни „Add to calendar“ в
                  писмото — после влизат сами. Преместена среща се мести сама, отменена — изчезва.
                </p>
                <p className="font-semibold text-[var(--color-text-primary)]">Моят постоянен Meet линк</p>
                <p className="text-xs">
                  С него са всичките ти срещи — ти си домакинът. Направи го веднъж: meet.google.com → „Нова среща“ → „Създай среща за по-късно“ → копирай линка и го постави тук.
                </p>
                <MeetUrlForm current={me?.meet_url ?? null} />
              </div>
            ) : feed && webcal ? (
              <div className="mt-2 space-y-2 text-sm text-[var(--color-text-secondary)]">
                <p>Добави личния си линк веднъж — срещите на екипа се обновяват сами в твоя календар (Google, Apple, Outlook).</p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md border border-emerald-400/50 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                  >
                    ➕ Добави в Google Календар
                  </a>
                  <a href={webcal} className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold">
                     Apple / Outlook
                  </a>
                  <CopyLink url={feed} label="📋 Копирай линка" />
                </div>
                <p className="break-all font-mono text-[10px] text-[var(--color-text-tertiary)]">{feed}</p>
                <p className="text-xs">
                  Линкът е личен — не го препращай. Google обновява абонираните календари на няколко часа; най-точното е тази страница. За една конкретна среща — „➕ В моя Google
                  Календар“ до нея.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--color-text-secondary)]">Линкът за абонамент не е наличен в момента.</p>
            )}
          </div>

          <div className={card}>
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🧭 Как върви една среща</h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[var(--color-text-secondary)]">
              <li>
                Клоузърът си нагласява графика горе — кога е на линия. Сетърът записва часа от картата на човека — „Записах среща“, в свободните часове на клоузъра (излизат под
                бутона). Избира клоузър или оставя „По ред“.
              </li>
              <li>Клоузърът получава поканата в календара си. Клиентът получава покана с Meet линка на имейла си; сетърът му праща и напомнянето по Viber от „💜 Срещите“.</li>
              <li>
                Срещата влиза и в календара на Ивайло. В началото в Meet иска да влезе <b>„Fathom Notetaker“</b> — пусни го: той записва срещата и записът се връзва към нея тук.
              </li>
              <li>След срещата клоузърът отбелязва изхода в „💼 Продажби“: проведена, не се яви или DQ.</li>
              <li>Нов час = „🕐 Премести“ до срещата горе: избираш свободен час и „Запази новия час“. Поканите при човека, клоузъра и Ивайло се обновяват сами.</li>
            </ol>
          </div>
        </section>

        {actor.kind === "owner" && (
          <section className="rounded-2xl border border-violet-400/30 bg-violet-500/[0.06] p-4 text-sm text-[var(--color-text-secondary)]">
            <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-[var(--color-text-primary)]">🎥 Твоят календар и Fathom</h2>
            <p className="mt-1">
              Всяка среща на екипа идва при теб като покана за календара — отбелязана като <b>свободно време</b>, за да не затваря часове в Cal.com. Fathom е на „Auto-record: All
              meetings“ и влиза в срещата от линка в събитието; записът се връзва към срещата от задачата „Календар ↔ CRM“. Първия път натисни „Add to calendar“ в писмото — после
              влизат сами.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
