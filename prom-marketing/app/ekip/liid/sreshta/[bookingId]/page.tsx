import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTeamActor } from "@/lib/team/session";
import { allowed, ekipNav } from "@/lib/team/nav";
import { homeFor } from "@/lib/team/roles";
import { kartonZaSreshta } from "@/lib/team/karton";
import { izhodNaSreshta } from "@/lib/team/karton-rules";
import { listMembers } from "@/lib/team/repository";
import { closerNaSreshta } from "@/lib/team/sreshta-closer-rules";
import { readMeetingNotes } from "@/lib/team/sreshta-belezhki";
import { bookedByOf } from "@/lib/team/kalendar";
import { fmtSofia } from "@/lib/team/time";
import { createServiceClient } from "@/lib/supabase/service";
import { loadBukval, PRAZEN_BUKVAL } from "@/lib/team/bukval";
import { bukvalRed, drugBukval } from "@/lib/team/bukval-rules";
import { bukerNaSreshta } from "@/lib/team/sreshti-filtar-rules";
import { EkipHeader } from "@/components/ekip/EkipHeader";
import { EK_CARD, ekBadge } from "@/components/ekip/ui";

export const dynamic = "force-dynamic";

/**
 * От срещата в календара към картона (15.12.2026): намира човека по телефона (последните
 * 9 цифри) или имейла и го отваря на мястото на срещата. Картон няма — показва каквото
 * има от самата среща. Личните срещи на Ивайло (без водещ от екипа) вижда само той.
 */
export default async function SreshtaKamKartonPage({ params, searchParams }: { params: Promise<{ bookingId: string }>; searchParams: Promise<{ demo?: string }> }) {
  const actor = await getTeamActor();
  if (!actor) redirect("/ekip/login");
  if (!allowed(actor, "liidove")) redirect(homeFor(actor.member));
  const [{ bookingId }, sp] = await Promise.all([params, searchParams]);
  const { contactId, ownerId, booking } = await kartonZaSreshta(bookingId);
  if (!booking) notFound();

  const [nav, members] = await Promise.all([ekipNav(actor), listMembers()]);
  const byId = new Map(members.map((m) => [m.id, m]));
  // Водещият както в картона: замразеният клоузър, иначе собственикът на картона.
  const cl = closerNaSreshta(booking.raw_payload, ownerId ? byId.get(ownerId) ?? null : null, byId);
  // Видимостта е ПРЕДИ пренасочването: личната среща на Ивайло не води члена и до картона.
  if (actor.kind !== "owner" && !(cl.closerId && byId.has(cl.closerId))) notFound();
  // 🎁 „Поръчай демо“ от срещата → формата в картона, попълнена със записа на тази среща.
  if (contactId && sp.demo === "1") redirect(`/ekip/liid/${contactId}?demo=1&b=${booking.id}#demo`);
  if (contactId) redirect(`/ekip/liid/${contactId}#b-${booking.id}`);
  const iz = izhodNaSreshta(booking.status, booking.at, new Date());
  const notes = readMeetingNotes(booking.raw_payload);
  const zapisa = bookedByOf(booking.raw_payload);
  // 👤 Букна (18.12.2026, Сезер): букналият лийда, ако е друг от записалия тази среща.
  const bukvalIdx = await loadBukval(createServiceClient(), members).catch(() => PRAZEN_BUKVAL);
  const bi = bukvalIdx.zaSreshta(booking.id);
  const raw = booking.raw_payload && typeof booking.raw_payload === "object" ? (booking.raw_payload as Record<string, unknown>) : null;
  const drug = drugBukval(bukerNaSreshta(raw, null, members), bi?.liid ?? null);

  return (
    <div className="mx-auto max-w-3xl pb-24">
      <EkipHeader name={actor.name} isOwner={actor.kind === "owner"} nav={nav.items} section="kalendar" unread={nav.unread} />
      <main className="space-y-4 px-4 py-4">
        <p className="text-xs">
          <Link href="/ekip/kalendar#istoria" className="text-[var(--color-text-tertiary)] underline">
            ← Календар
          </Link>
        </p>
        <section className={EK_CARD}>
          <h1 className="font-display text-2xl font-bold leading-tight">{booking.name}</h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            🤝 Среща {fmtSofia(booking.at)} · <span className={ekBadge(iz.ton)}>{iz.label}</span>
          </p>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            води <b>{cl.closer ?? "Ивайло"}</b>
            {drug ? ` · ${bukvalRed(drug.ime, bi?.poredna, zapisa)}` : zapisa ? ` · записа ${zapisa}` : ""}
            {booking.business ? ` · ${booking.business}` : ""}
          </p>
          <p className="mt-1 text-sm">
            {booking.phone ? (
              <a href={`tel:${booking.phone}`} className="font-semibold text-[var(--color-accent-cyan)]">
                {booking.phone}
              </a>
            ) : (
              "без телефон"
            )}
            {booking.email ? ` · ${booking.email}` : ""}
          </p>
          {booking.recording && (
            <a href={booking.recording} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm text-[var(--color-accent-cyan)] underline">
              🎥 записът
            </a>
          )}
          {notes.length > 0 && (
            <ul className="mt-3 space-y-1.5 rounded-xl border border-amber-300/20 bg-amber-300/[0.04] p-2.5 text-sm">
              {notes.map((n) => (
                <li key={n.at}>
                  <p className="whitespace-pre-line">{n.text}</p>
                  <p className="text-[11px] text-[var(--color-text-tertiary)]">
                    {n.by} · {fmtSofia(n.at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-amber-300">⚠️ Не намерих картон с този телефон или имейл, затова тук е само срещата. Ако човекът е в CRM-а с друг номер, потърси го в „Лийдове“.</p>
          <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">🎁 Демо се поръчва от картона на човека. Без картон не може.</p>
        </section>
      </main>
    </div>
  );
}
