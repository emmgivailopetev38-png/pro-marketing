import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { loadLeads } from "@/lib/team/liidove";
import { LEAD_STATUSES, LEAD_STATUS_META, type LeadStatus } from "@/lib/team/liidove-rules";
import { fmtSofia } from "@/lib/team/time";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { CopyPhone } from "@/components/ekip/CopyPhone";
import { ProduktChip } from "@/components/ekip/ProduktChip";
import { PRODUKT_INFO } from "@/lib/leads/produkt";
import { ZapishiSreshta } from "@/components/ekip/ZapishiSreshta";
import { PokazhiVsichko } from "@/components/ekip/PokazhiVsichko";
import { listClosers } from "@/lib/team/closer";
import { isKonsultant } from "@/lib/team/types";
import { NovLiid } from "@/components/ekip/NovLiid";
import { pravoNa } from "@/lib/team/prava";
import { zarediKandidati } from "@/lib/team/ruchen-liid";
import { mozheDaIzbira, type Kandidat } from "@/lib/team/ruchen-liid-rules";

export const dynamic = "force-dynamic";

const PAGE = 150;

const MEETING: Record<string, string> = {
  completed: "дошъл",
  no_show: "не дошъл",
  cancelled: "отменена",
  rejected: "отменена",
};

function hrefWith(sp: Record<string, string | undefined>, patch: Record<string, string | null>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `/ekip/liidove?${s}` : "/ekip/liidove";
}

/**
 * „Всички лийдове“ — всеки човек, дошъл като лийд, и какво е станало с него:
 * нечут, не вдига, говорили, среща, дошъл, не дошъл, оферта, клиент, DQ.
 * Вижда го целият екип по продажбите; звънене и записване на срещи — от картата.
 */
export default async function LiidovePage({ searchParams }: { searchParams: Promise<{ s?: string; q?: string; who?: string; ot?: string; n?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "liidove")) redirect(homeFor(actor.member));
  const sp = await searchParams;
  const canOpen = allowed(actor, "zvanene");
  // Консултантът не вижда суми (30.11.2026).
  const bezPari = actor.kind === "member" && isKonsultant(actor.member);
  // „📅 Запиши среща“ на реда (30.11.2026): за който записва срещи — сетър, клоузър, собственик.
  const canBook = canOpen || allowed(actor, "prodazhbi");
  // „➕ Нов лийд“ на ръка (11.12.2026): сетър, клоузър, мениджър, Ивайло; „Чий е“ избират само Ивайло и мениджърът.
  const novLiid = pravoNa(actor, "nov_liid") === null;
  const izbiraChiy = novLiid && mozheDaIzbira(actor);
  // Клоузърите се четат успоредно с лийдовете, не след тях (една обиколка по-малко).
  const [nav, view, allClosers, kandidati] = await Promise.all([
    ekipNav(actor),
    loadLeads({ status: sp.s ?? null, q: sp.q ?? null, who: sp.who ?? null, ot: sp.ot ?? null }),
    canBook ? listClosers().catch(() => []) : Promise.resolve([]),
    izbiraChiy ? zarediKandidati().catch(() => [] as Kandidat[]) : Promise.resolve([] as Kandidat[]),
  ]);
  // Изборът „кой води“ — както в опашката: при двама и повече и когато не записва самият клоузър.
  const closerOptions =
    allClosers.length > 1 && !allClosers.some((c) => c.id === actor.member?.id) ? allClosers.map((c) => ({ id: c.id, name: c.full_name })) : [];
  const limit = Math.min(Math.max(Number(sp.n) || PAGE, PAGE), 2000);
  const shown = view.rows.slice(0, limit);
  const active = (LEAD_STATUSES as readonly string[]).includes(sp.s ?? "") ? (sp.s as LeadStatus) : null;
  const OT = ["uebinar", "novi", "stari", "neuebinar", "dokraya", "ostavat", "prateni", "firmi", "programa"] as const;
  const ot = (OT as readonly string[]).includes(sp.ot ?? "") ? (sp.ot as (typeof OT)[number]) : undefined;
  // 04.12.2026: „нови“ и чиповете с присъствието са по изданието, по което се звъни.
  const aktivno = view.aktivno;
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]" : "border-white/10 text-[var(--color-text-secondary)]"}`;

  return (
    <div className="mx-auto max-w-5xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="liidove" unread={nav.unread} />
      <main className="space-y-4 px-4 py-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-[1.75rem]">📋 Всички лийдове · {view.total}</h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Всеки, дошъл от реклама, сайта, Ели, уебинара или вписан на ръка от екипа — чути и нечути, със срещите и кой го води. Числата са на живо.
            </p>
            <Link href="/ekip/izcherpani" className="mt-1 inline-block text-xs text-[var(--color-text-tertiary)] underline">
              🪫 Изчерпани · 7 опита без отговор →
            </Link>
          </div>
          {novLiid && <NovLiid az={actor.name} mozheIzbira={izbiraChiy} kandidati={kandidati} />}
        </div>

        <form action="/ekip/liidove" className="flex flex-wrap gap-2">
          {active && <input type="hidden" name="s" value={active} />}
          {ot && <input type="hidden" name="ot" value={ot} />}
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Търси име, телефон, имейл, фирма…"
            className="min-w-[220px] flex-1 rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-sm"
          />
          <select name="who" defaultValue={sp.who ?? ""} className="rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-sm">
            <option value="">Всички хора</option>
            {view.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value="ivailo">При Ивайло / ничии</option>
          </select>
          <button className="rounded-xl border border-[var(--color-accent-cyan)]/50 px-4 py-2 text-sm font-semibold text-[var(--color-accent-cyan)]">Търси</button>
        </form>

        <nav className="flex flex-wrap gap-1.5" aria-label="Групи">
          <Link
            href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "novi" ? null : "novi" })}
            className={chip(ot === "novi")}
            title={`Записаните за уебинара на ${aktivno} (по записването им, и ако картонът е от по-стар уебинар). Останалите уебинарни са в „Стари“.`}
          >
            🆕 Нови · уебинар {aktivno} · {view.uebinarNovi}
          </Link>
          <Link
            href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "dokraya" ? null : "dokraya" })}
            className={chip(ot === "dokraya")}
            title={`Стояха на уебинара на ${aktivno} до офертата (чуха я) — с или без записан час.`}
          >
            🔥 До края · {aktivno} · {view.doKraya}
          </Link>
          <Link
            href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "ostavat" ? null : "ostavat" })}
            className={chip(ot === "ostavat")}
            title={`От уебинара на ${aktivno}: стояха до офертата без час, излязоха рано или не дойдоха — и още никой не им е звънял след края. Същото число като в „🎓 Уебинар“ в Звънене (за целия екип).`}
          >
            📞 Остават за звънене · {aktivno} · {view.ostavat}
          </Link>
          <Link
            href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "stari" ? null : "stari" })}
            className={chip(ot === "stari")}
            title={`Уебинарните лийдове, които не са записани за ${aktivno} — от предишните издания.`}
          >
            📂 Стари уебинари · {view.uebinarStari}
          </Link>
          {view.zaKaneneLabel && (
            <Link
              href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "neuebinar" ? null : "neuebinar" })}
              className={chip(ot === "neuebinar")}
              title={`Темата „Пари с AI“ (от уебинарната фуния), още незаписани за ${view.zaKaneneLabel} — тях каниш. Старите лийдове за автоматизации/системи не са тук.`}
            >
              📞 За канене · {view.zaKaneneLabel} · {view.neuebinar}
            </Link>
          )}
          <Link href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "prateni" ? null : "prateni" })} className={chip(ot === "prateni")} title="Пратени на уебинара от екипа с бутона „🎓 Прати на уебинара“">
            🎓 Пратени на уебинара · {view.prateni}
          </Link>
          {/* За кое е лийдът (07.12.2026) — едно правило за всички екрани: lib/leads/produkt.ts. ?ot=firmi остава за старите линкове. */}
          <Link
            href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "firmi" ? null : "firmi" })}
            className={chip(ot === "firmi")}
            title={`${PRODUKT_INFO.ai_avtomatizacii.hint}. По последната заявка: Meta формата на „Pro Marketing LTD“, сайтът, Ели, обучението по АЗ или попълнена фирма. Само филтър, не променя кой на кого е.`}
          >
            {PRODUKT_INFO.ai_avtomatizacii.label} · {view.poProdukt.ai_avtomatizacii}
          </Link>
          <Link
            href={hrefWith({ q: sp.q, who: sp.who, s: sp.s }, { ot: ot === "programa" ? null : "programa" })}
            className={chip(ot === "programa")}
            title={`${PRODUKT_INFO.programa.hint}. По последната заявка: формата „Стратегически разговор“ на „Ивайло Петев AI“, /konsultacia, /programa, уебинарът, Академията, кампаниите „Пари с AI“ и „Покрай работата“. Само филтър, не променя кой на кого е.`}
          >
            {PRODUKT_INFO.programa.label} · {view.poProdukt.programa}
          </Link>
          <Link href={hrefWith({ q: sp.q, who: sp.who, ot }, { s: null })} className={chip(!active)}>
            Всички · {view.counts.all}
          </Link>
          {LEAD_STATUSES.map((s) => (
            <Link key={s} href={hrefWith({ q: sp.q, who: sp.who, ot }, { s })} className={chip(active === s)} title={LEAD_STATUS_META[s].hint}>
              {LEAD_STATUS_META[s].label} · {view.counts[s]}
            </Link>
          ))}
        </nav>

        {shown.length === 0 ? (
          <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-[var(--color-text-secondary)]">Няма хора по този филтър.</p>
        ) : (
          <ul className="space-y-2">
            {shown.map((r) => {
              const st = LEAD_STATUS_META[r.status];
              return (
                <li key={r.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-semibold">
                      {/* 15.12.2026: името води към картона — цялата история от началото. */}
                      <Link href={`/ekip/liid/${r.id}`} className="underline decoration-white/25 underline-offset-2 hover:text-[var(--color-accent-cyan)]">
                        {r.name}
                      </Link>{" "}
                      <span className={`ml-1 text-xs font-semibold ${st.cls}`}>{st.short}</span>
                      <ProduktChip produkt={r.produkt} small className="ml-2 align-middle" />
                    </p>
                    <p className="text-[11px] text-[var(--color-text-tertiary)]">дошъл {fmtSofia(r.createdAt)}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    {r.phone ? (
                      <>
                        <a href={`tel:${r.phone}`} className="text-[var(--color-accent-cyan)]">
                          {r.phone}
                        </a>
                        <CopyPhone phone={r.phone} className="ml-1.5" />
                      </>
                    ) : (
                      "без телефон"
                    )}
                    {r.email ? ` · ${r.email}` : ""}
                    {r.company ? ` · ${r.company}` : ""}
                    {r.business && r.business !== r.company ? ` · ${r.business}` : ""}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
                    {r.uebinar ? (
                      <span
                        className="font-semibold text-violet-300"
                        title={
                          view.zaKaneneLabel
                            ? r.zapisan
                              ? `Записан за уебинара на ${view.zaKaneneLabel} — само напомняне, не канене`
                              : `Темата „Пари с AI“ — още не е записан за ${view.zaKaneneLabel}, него каниш`
                            : "Изданията, за които се е записвал (🆕 = това, по което се звъни сега)"
                        }
                      >
                        {r.zapisan ? "✅ " : ""}
                        {r.source}
                        {r.izdaniya.length > 0 ? ` · ${r.izdaniya.map((l) => (l === aktivno ? `🆕 ${l}` : l)).join(" · ")}` : ""}
                      </span>
                    ) : (
                      r.source
                    )}
                    {" · "}📞 {r.calls}
                    {r.eli ? ` + Ели ${r.eli}` : ""}
                    {r.meeting ? ` · 📅 ${fmtSofia(r.meeting.at)}${r.meeting.upcoming ? " (предстои)" : MEETING[r.meeting.status] ? ` (${MEETING[r.meeting.status]})` : " (без изход)"}` : ""}
                    {r.owner ? ` · води ${r.owner}` : ""}
                    {r.setter && r.setter !== r.owner ? ` · сетър ${r.setter}` : ""}
                    {r.nextFollowup ? ` · чуване ${fmtSofia(r.nextFollowup)}` : ""}
                    {r.status === "klient" && r.dealValue && !bezPari ? ` · ${r.dealValue.toLocaleString("bg-BG")} €` : ""}
                  </p>
                  {r.ivailo && <p className="mt-1 text-[11px] text-amber-300">{r.ivailo}</p>}
                  <div className="mt-1 flex flex-wrap items-center gap-3">
                    {r.history.length > 0 && (
                      // Хронологията с разказите на търговците („История на лийда“, 30.11.2026).
                      // С разказ — отворена, за да се чете веднага; само заглавия — свита.
                      <details open={r.history.some((h) => h.story)} className="w-full text-[11px] text-[var(--color-text-secondary)]">
                        <summary className="cursor-pointer text-[var(--color-text-tertiary)]">
                          история · {r.history.length}
                          {r.history.some((h) => h.story) ? ` · 📝 ${r.history.filter((h) => h.story).length} с разказ` : ""}
                        </summary>
                        <ul className="mt-1 space-y-1">
                          {r.history.map((h, i) => (
                            <li key={`${h.at}-${i}`}>
                              <span className="text-[var(--color-text-tertiary)]">
                                {fmtSofia(h.at)}
                                {h.by ? ` · ${h.by}` : ""} ·{" "}
                              </span>
                              {h.title}
                              {h.story && (
                                <div className="mt-0.5 rounded-md border border-sky-400/25 bg-sky-400/[0.06] px-2 py-1 text-[var(--color-text-primary)]">
                                  <PokazhiVsichko prefix="📝 " text={h.story} lines={3} />
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {canBook && r.phone && !r.meeting?.upcoming && r.status !== "klient" && (
                      <ZapishiSreshta contactId={r.id} hasEmail={!!r.email} closers={closerOptions} />
                    )}
                    {canOpen && r.phone && (
                      <Link href={`/ekip?q=${encodeURIComponent(r.phone)}`} className="text-[11px] font-semibold text-[var(--color-accent-cyan)] underline">
                        Отвори картата →
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {view.rows.length > shown.length && (
          <p className="text-center text-sm">
            Показани {shown.length} от {view.rows.length} ·{" "}
            <Link href={hrefWith({ s: sp.s, q: sp.q, who: sp.who, ot }, { n: String(limit + PAGE) })} className="text-[var(--color-accent-cyan)] underline">
              покажи още {Math.min(PAGE, view.rows.length - shown.length)}
            </Link>
          </p>
        )}
      </main>
    </div>
  );
}
