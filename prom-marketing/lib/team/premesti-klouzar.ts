import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { sendTelegram } from "@/lib/notifications/telegram";
import { loadCalendar } from "./kalendar";
import { isLive } from "./kalendar-rules";
import { fitsGrafik } from "./grafik-rules";
import { realEmail } from "./closer-calendar-rules";
import { findContactByEmailOrPhone } from "./cancelled";
import { prehvarliSreshta } from "./prehvarli-sreshta";
import { ZHIVI_ZA_MESTENE, celiZaKlouzar, otkazPremestiKlouzar, parvoIme, porachkaSledPremestvane, zastapvane } from "./premesti-klouzar-rules";
import { ASSIGN_TYPE } from "./queue-rules";
import { zamraziCloser } from "./sreshta-closer-rules";
import { fmtSofia } from "./time";
import type { TeamActor } from "./session";
import { isKonsultant } from "./types";

/**
 * „🔁 При друг клоузър“ (31.12.2026): предстояща среща минава от единия клоузър при другия.
 * Същият ред в bookings — сменя се замразеният в срещата клоузър; поканата в календара
 * отива при новия и се маха от стария, срещата влиза в Meet стаята на новия, човекът
 * получава обновена покана с новия линк (lib/team/prehvarli-sreshta.ts). Картонът следва
 * срещата, когато е при стария клоузър или е без водещ — иначе новият не може да отбележи
 * сделка или оферта. Правилата кой мести: premesti-klouzar-rules.ts.
 */
export async function premestiPriKlouzar(
  actor: TeamActor,
  bookingId: string,
  toCloserId: string,
  now: Date = new Date()
): Promise<{ ok: boolean; error?: string; message?: string }> {
  const data = await loadCalendar(now, 2.1, 45, true);
  const m = data.meetings.find((x) => x.id === bookingId);
  if (!m) return { ok: false, error: "Срещата не е намерена (или вече е отменена) — опресни страницата." };
  const closerIds = new Set(data.closers.map((c) => c.id));
  const otkaz = otkazPremestiKlouzar(
    actor.kind === "owner" ? { kind: "owner" } : { kind: "member", role: actor.member.role, konsultant: isKonsultant(actor.member) },
    { closerId: m.closerId, status: m.status, at: m.at },
    closerIds,
    now
  );
  if (otkaz) return { ok: false, error: otkaz };

  const cel = celiZaKlouzar(data.closers, m.closerId).find((c) => c.id === toCloserId) ?? null;
  const nov = cel ? data.members.find((x) => x.id === cel.id) ?? null : null;
  if (!cel || !nov) {
    return { ok: false, error: m.closerId === toCloserId ? "Срещата вече е при него — опресни страницата." : "Няма такъв клоузър — опресни страницата." };
  }

  // Двама души в един час при един клоузър не става: първо се мести часът.
  const zaeto = zastapvane(
    m.at,
    m.minutes,
    data.meetings.filter((x) => x.id !== m.id && x.closerId === cel.id && isLive(x.status))
  );
  if (zaeto) {
    return {
      ok: false,
      error: `В този час ${parvoIme(cel.name)} вече има среща с ${zaeto.name} (${fmtSofia(zaeto.at)}). Първо премести часа с „🕐 Премести“.`,
    };
  }

  const sb = createServiceClient();
  const { data: red } = await sb.from("bookings").select("raw_payload, scheduled_at").eq("id", m.id).maybeSingle();
  if (!red) return { ok: false, error: "Срещата не е намерена — опресни страницата." };
  const raw = ((red.raw_payload ?? {}) as Record<string, unknown>) ?? {};
  const { data: pipnati, error } = await sb
    .from("bookings")
    .update({ raw_payload: { ...raw, closer: zamraziCloser({ id: nov.id, full_name: nov.full_name }, actor.name, now) }, updated_at: now.toISOString() })
    .eq("id", m.id)
    // Само докато е бъдеща и жива, в същия час: ако междувременно е минала, отменена или
    // преместена, водещият ѝ не се пренаписва и покани не тръгват.
    .gt("scheduled_at", now.toISOString())
    .eq("scheduled_at", red.scheduled_at as string)
    .in("status", [...ZHIVI_ZA_MESTENE])
    .select("id");
  if (error) return { ok: false, error: `Не се премести: ${error.message} — опитай пак.` };
  if (!pipnati?.length) return { ok: false, error: "Срещата току-що е променена (отменена, преместена или минала) — опресни страницата." };

  // Поканите, Meet стаята и известието в CRM-а. Който сам поема среща, не си пише сам.
  const samSiYaVzima = actor.kind === "member" && actor.member.id === nov.id;
  const pr = await prehvarliSreshta({
    bookingId: m.id,
    closer: { id: nov.id, full_name: nov.full_name, email: nov.email, meet_url: nov.meet_url },
    by: actor.name,
    predi: m.closer,
    bezIzvestie: samSiYaVzima,
  });

  // Картонът следва срещата, когато е при стария клоузър (или без водещ).
  const leadEmail = realEmail(m.email);
  const contact = await findContactByEmailOrPhone(leadEmail, m.phone).catch(() => null);
  let kartonPriNego = false;
  if (contact?.id) {
    const { data: c } = await sb.from("contacts").select("owner_id").eq("id", contact.id).maybeSingle();
    const ownerId = (c as { owner_id: string | null } | null)?.owner_id ?? null;
    if (ownerId === nov.id) kartonPriNego = true;
    else if (!ownerId || ownerId === m.closerId) {
      const up = await sb.from("contacts").update({ owner_id: nov.id }).eq("id", contact.id);
      kartonPriNego = !up.error;
    }
    const predi = m.closer ?? "Ивайло";
    const reason = `Срещата на ${fmtSofia(m.at)} мина от ${predi} при ${nov.full_name} (премести я ${actor.name})`;
    await sb
      .from("contact_activities")
      .insert({
        contact_id: contact.id,
        // Сменен водещ на картона = същата следа като „Кой го води“ (не влиза в опашката за звънене).
        activity_type: kartonPriNego && ownerId !== nov.id ? ASSIGN_TYPE : "note",
        title: `🔁 Срещата на ${fmtSofia(m.at)} → води я ${nov.full_name} (досега ${predi})`,
        body: [
          `Премести я ${actor.name}.`,
          kartonPriNego && ownerId !== nov.id ? "Картонът също е при него." : null,
          pr.novLink ? `Срещата е с Meet линка на ${parvoIme(nov.full_name)}${pr.pokanaChovek ? " — човекът го получи по имейл." : " — човекът още не го е получил по имейл."}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
        occurred_at: now.toISOString(),
        created_by: actor.name,
        metadata:
          kartonPriNego && ownerId !== nov.id
            ? { kind: "sales", to_member_id: nov.id, to_name: nov.full_name, reason, by_member_id: actor.member?.id ?? null, booking_id: m.id, from_member_id: m.closerId }
            : { team: true, team_member_id: actor.member?.id ?? null, booking_id: m.id, from_member_id: m.closerId, to_member_id: nov.id },
      })
      .then(
        () => null,
        () => null
      );
  }

  if (actor.kind !== "owner") {
    const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    await sendTelegram(
      [
        `🔁 <b>${esc(actor.name)} премести среща при друг клоузър</b>`,
        `${esc(m.name)} · ${esc(fmtSofia(m.at))}`,
        `${esc(m.closer ?? "Ивайло")} → <b>${esc(nov.full_name)}</b>`,
        m.phone ? `📞 ${esc(m.phone)}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      { buttons: [{ text: "Календарът на екипа", url: `${SITE}/ekip/kalendar` }], puls: false }
    ).catch(() => false);
  }

  return {
    ok: true,
    message: porachkaSledPremestvane({
      ime: m.name,
      koga: fmtSofia(m.at),
      nov: nov.full_name,
      novLink: pr.novLink,
      pokanaKlouzar: pr.pokanaKlouzar,
      pokanaChovek: pr.pokanaChovek,
      imaImeil: !!leadEmail,
      izvanGrafika: !fitsGrafik(cel.grafik, m.at, m.minutes),
      kartonPriNego,
      prezCal: pr.prezCal,
    }),
  };
}
