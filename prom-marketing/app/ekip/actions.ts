"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { LATE_NOTE, canBookLate, fitsGrafik, fitsGrafikOrLate, grafikMessage, grafikMessageAll, readGrafik } from "@/lib/team/grafik-rules";
import { freeSlotsByCloser } from "@/lib/team/kalendar";
import { createServiceClient } from "@/lib/supabase/service";
import { requireTeamActor, type TeamActor } from "@/lib/team/session";
import { alignStage, nextWorkingDayAt } from "@/lib/contacts/followup";
import { defaultRetryAt, fmtSofia, sofiaLocalToIso } from "@/lib/team/time";
import { retryFromPreset, talkedRetryAt } from "@/lib/team/retry-rules";
import { ESCALATED_TYPE, canGiveUp, isNoAnswer, type AttemptRow } from "@/lib/team/queue-rules";
import { IZCHERPAN_TITLE, IZCHERPAN_TYPE, MAX_OPITI, SIGNAL_TYPES, izcherpvaSe, opitiPoKontakt, stalbaSled } from "@/lib/team/opiti-rules";
import { upsertBooking } from "@/lib/crm/repository";
import { MEETING_MINUTES } from "@/lib/cal/types";
import { createCalBooking, isCalWriteConfigured } from "@/lib/cal/create-booking";
import { assignContactToCloser, closerForBookingBy, closerForMeeting, closerNaPredstoyashta, meetUrlFor } from "@/lib/team/closer";
import { sendCloserInvite, sendLeadInvite, sendOwnerInvite } from "@/lib/team/closer-calendar";
import { izvestiKlouzara } from "@/lib/team/izvestie-closer";
import { calRefusalReason } from "@/lib/team/closer-calendar-rules";
import {
  FREE_STATUSES,
  LOOKAHEAD_MINUTES,
  LOOKBACK_MINUTES,
  busyFor,
  clashMessage,
  findOverlap,
  freeAround,
  last9,
  realEmail,
  tooEarly,
  type BusyMeeting,
} from "@/lib/team/sreshti-zastapvane";
import { allRows } from "@/lib/supabase/all-rows";
import { notifyOwnerBooking, notifyOwnerHandoff, notifyOwnerMeetingDropped } from "@/lib/team/notify";
import { closeUpcomingMeetings } from "@/lib/team/sreshti";
import { sameInstant } from "@/lib/crm/booking-status";
import { EKIP_ACTIONS, type EkipActionKind, type EkipActionResult } from "@/lib/team/types";
import { joinBusiness } from "@/lib/team/business";
import type { ContactStage } from "@/lib/contacts/types";
import { activeCloserIds, hangingForContact } from "@/lib/team/visyashti";
import { canMarkOutcome, hangingWarning } from "@/lib/team/visyashti-rules";
import { isKonsultant } from "@/lib/team/types";
import { pravoNa } from "@/lib/team/prava";
import { kartonZaEkipa } from "@/lib/team/za-ekipa";
import { pratiNaUebinaraSega } from "@/lib/team/prati-na-uebinara";
import { bookedByZaZapis } from "@/lib/team/sreshti-filtar-rules";
import { readZamrazenCloser } from "@/lib/team/sreshta-closer-rules";
import { syncContactNotes } from "@/lib/team/zapisi";

/** Плейсхолдър за NOT NULL колоната в bookings — на наш домейн, за да не тръгне писмо към чужд човек. */
const NO_EMAIL = "bez-imeil@promarketing.pw";
const ATTEMPT_TYPES = ["call", "meeting", "viber_sent"];

/** Колко обаждания на екипа има от последния нов повод (opiti-rules.ts) — преди това. */
async function opitiDosega(sb: ReturnType<typeof createServiceClient>, contactId: string): Promise<number> {
  const { data } = await sb
    .from("contact_activities")
    .select("contact_id, activity_type, occurred_at, metadata")
    .eq("contact_id", contactId)
    .in("activity_type", [...ATTEMPT_TYPES, "team_assigned", ESCALATED_TYPE, IZCHERPAN_TYPE, ...SIGNAL_TYPES])
    .order("occurred_at", { ascending: false })
    .limit(500);
  return opitiPoKontakt((data ?? []) as AttemptRow[]).get(contactId)?.opit ?? 0;
}

function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}

/**
 * Срещите около този час, всяка с водещия си (замразеният в срещата клоузър, иначе
 * клоузърът на картона, по телефон или имейл). От 24.11.2026 клоузърите са двама и
 * водят срещи по едно и също време — затова новата среща се сравнява само със
 * срещите на своя водещ.
 */
async function loadBusyMeetings(
  sb: ReturnType<typeof createServiceClient>,
  startIso: string,
  closerIds: string[]
): Promise<BusyMeeting[]> {
  const startMs = new Date(startIso).getTime();
  const [{ data }, owned] = await Promise.all([
    sb
      .from("bookings")
      .select("attendee_name, attendee_email, attendee_phone, scheduled_at, duration_minutes, raw_payload")
      .not("status", "in", `(${FREE_STATUSES.join(",")})`)
      .gt("scheduled_at", new Date(startMs - LOOKBACK_MINUTES * 60_000).toISOString())
      .lt("scheduled_at", new Date(startMs + LOOKAHEAD_MINUTES * 60_000).toISOString()),
    closerIds.length
      ? allRows<{ phone: string | null; email: string | null; owner_id: string | null }>((from, to) =>
          sb.from("contacts").select("phone, email, owner_id").in("owner_id", closerIds).order("id", { ascending: true }).range(from, to)
        )
      : Promise.resolve({ rows: [] as Array<{ phone: string | null; email: string | null; owner_id: string | null }>, error: null }),
  ]);
  const byPhone = new Map<string, string>();
  const byEmail = new Map<string, string>();
  for (const c of owned.rows) {
    if (!c.owner_id) continue;
    const k = last9(c.phone);
    if (k) byPhone.set(k, c.owner_id);
    const e = realEmail(c.email);
    if (e) byEmail.set(e, c.owner_id);
  }
  return (data ?? []).map((b) => {
    const k = last9(b.attendee_phone);
    const e = realEmail(b.attendee_email);
    const z = readZamrazenCloser(b.raw_payload);
    return {
      name: b.attendee_name ?? "без име",
      startIso: b.scheduled_at,
      minutes: b.duration_minutes,
      email: b.attendee_email,
      phone: b.attendee_phone,
      leaderId: z !== undefined ? z.id : (k ? byPhone.get(k) : undefined) ?? (e ? byEmail.get(e) : undefined) ?? null,
    };
  });
}

function revalidateAll(contactId: string) {
  revalidatePath("/ekip");
  revalidatePath("/admin/follow-up");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/clients/${contactId}`);
  revalidatePath("/admin");
}

/**
 * „🎓 Прати на уебинара“ от „🔁 Изпуснаха миналия“ (/ekip/napomnyaniya) — същото като
 * бутона в картата. Ролята „napomnyane“ не минава (pravoNa „zvanene“).
 */
export async function pratiNaUebinaraAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor: TeamActor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "zvanene");
  if (zabrana) return { ok: false, error: zabrana };
  const contactId = str(formData, "contact_id");
  if (!/^[0-9a-f-]{36}$/i.test(contactId)) return { ok: false, error: "Невалиден картон" };
  if (actor.kind === "member") {
    const sb = createServiceClient();
    const { data: k } = await sb.from("contacts").select("source").eq("id", contactId).maybeSingle();
    if (!k || !(await kartonZaEkipa(contactId, k.source, sb, true))) return { ok: false, error: "Картонът не е намерен" };
  }
  const r = await pratiNaUebinaraSega({
    contactId,
    actorName: actor.name,
    actorMemberId: actor.member?.id ?? null,
    actorSlug: actor.slug,
    note: str(formData, "note"),
    typedEmail: str(formData, "email"),
    otkade: "izpusnali",
  });
  if (!r.ok) return { ok: false, error: r.error };
  revalidateAll(contactId);
  revalidatePath("/ekip/napomnyaniya");
  return { ok: true, message: r.message, ...(r.say ? { say: r.say } : {}), ...(r.viberTekst ? { viberTekst: r.viberTekst, viberLink: r.viberLink ?? null } : {}) };
}

/**
 * Единственият вход на опашката за звънене. Всяко натискане записва
 * активност в картона (created_by = човекът) и оправя състоянието на
 * контакта по същите правила като бутоните на /admin/follow-up.
 */
export async function ekipAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor: TeamActor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "zvanene");
  if (zabrana) return { ok: false, error: zabrana };

  const contactId = str(formData, "contact_id");
  const action = str(formData, "action") as EkipActionKind;
  if (!contactId || !EKIP_ACTIONS.includes(action)) return { ok: false, error: "Невалидно действие" };

  const business = joinBusiness(str(formData, "business"), str(formData, "business_detail"));
  const note = str(formData, "note");

  const sb = createServiceClient();
  // Скорост (24.12.2026): картонът и броят на досегашните опити се четат заедно, не един след друг.
  const broiOpiti = ["no_answer", "callback", "talked", "will_call"].includes(action);
  const [{ data: c }, opitiPredi] = await Promise.all([
    sb.from("contacts").select("id, full_name, email, phone, stage, business, owner_id, source").eq("id", contactId).maybeSingle(),
    broiOpiti ? opitiDosega(sb, contactId) : Promise.resolve(0),
  ]);
  if (!c) return { ok: false, error: "Картонът не е намерен" };
  // Личен картон на Ивайло: като несъществуващ. Без кеша, за да мине и току-що даденият на екипа.
  if (actor.kind === "member" && !(await kartonZaEkipa(contactId, c.source, sb, true))) return { ok: false, error: "Картонът не е намерен" };

  const stage = (c.stage ?? "lead") as ContactStage;
  // Затворен картон („не се интересува“, „спираме да звъним“), чийто човек се
  // обажда сам: намира се с търсачката и всеки жив изход го отваря пак —
  // иначе остава „загубен“ и изчезва от опашката, въпреки новото чуване.
  const reopened = stage === "lost";
  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {};
  if (business && business !== c.business) patch.business = business;

  const meta: Record<string, unknown> = {
    team: true,
    team_member_id: actor.member?.id ?? null,
    team_member_slug: actor.slug,
    outcome: action,
    business: business || null,
    // Точно каквото е написано в полето — картата го показва следващия път,
    // с който и бутон да е изпратено (виж noteText в queue-rules.ts).
    note: note || null,
  };
  let activity: { type: string; title: string; body: string | null; occurred_at?: string };
  let message: string;
  let hanging: EkipActionResult["hanging"];
  /** „7 опита без отговор“ — маркерът се пише след обаждането (opiti-rules.ts) */
  let izcherpan = false;
  // Номерът на ТОВА обаждане в серията (до 7) — само за изходите, след които се звъни пак.
  const napraven = broiOpiti ? opitiPredi + 1 : 0;
  if (napraven) meta.opit = napraven;

  try {
    switch (action) {
      case "sent_to_webinar": {
        // „🎓 Прати на уебинара“ — записва за текущото издание (като формата на лендинга),
        // пуска писмо №1 и SMS-ите веднага и пише обаждането. Правата: „zvanene“ по-горе.
        const r = await pratiNaUebinaraSega({
          contactId,
          actorName: actor.name,
          actorMemberId: actor.member?.id ?? null,
          actorSlug: actor.slug,
          note,
          typedEmail: str(formData, "email"),
          business: business || undefined,
          otkade: "karta",
        });
        if (!r.ok) return { ok: false, error: r.error };
        revalidateAll(contactId);
        revalidatePath("/ekip/napomnyaniya");
        return { ok: true, message: r.message, ...(r.say ? { say: r.say } : {}), ...(r.viberTekst ? { viberTekst: r.viberTekst, viberLink: r.viberLink ?? null } : {}) };
      }
      case "no_answer": {
        // 7-ият опит без отговор → картата излиза от опашката („🪫 Изчерпани“), етапът не се пипа.
        if (izcherpvaSe(napraven, true)) {
          izcherpan = true;
          patch.followup_status = null;
          patch.next_followup_at = null;
          meta.izcherpan = true;
          activity = { type: "call", title: `Не вдигна · опит ${napraven} от ${MAX_OPITI} · спираме`, body: note || null };
          message = `${MAX_OPITI} опита без отговор. Картата излиза от опашката и отива в „🪫 Изчерпани“; Ивайло или мениджърът може да я върне. Обади ли се сам, намираш го с търсачката.`;
          break;
        }
        // Ръчният избор („след 3 часа“, „утре“, „след 3 дни“, „след 7 дни“, точен час) печели;
        // „по стълбата“ (подразбирането) насрочва следващия опит сам (opiti-rules.ts → stalbaSled).
        const preset = str(formData, "retry_preset");
        const fromPreset = preset && preset !== "auto" ? retryFromPreset(preset, str(formData, "retry_at_custom")) : null;
        if (preset === "custom" && !fromPreset) return { ok: false, error: "Избери точния час за повторното звънене." };
        const retryIso = (fromPreset ?? stalbaSled(napraven) ?? defaultRetryAt()).toISOString();
        patch.followup_status = "needs_call";
        patch.next_followup_at = retryIso;
        if (reopened) patch.stage = "contacted";
        meta.retry_at = retryIso;
        meta.retry_preset = fromPreset ? preset : "auto";
        activity = { type: "call", title: `Не вдигна · опит ${napraven} от ${MAX_OPITI} · пак на ${fmtSofia(retryIso)}`, body: note || null };
        message = `Отбелязано (опит ${napraven} от ${MAX_OPITI}). Следващият опит излиза на ${fmtSofia(retryIso)}; дотогава картата е в „чакат обратно обаждане“.`;
        break;
      }
      case "callback": {
        const retryIso = sofiaLocalToIso(str(formData, "retry_at"));
        if (!retryIso) return { ok: false, error: "Избери кога да звъннеш пак." };
        patch.last_heard_from_at = nowIso;
        patch.followup_status = "needs_call";
        patch.next_followup_at = retryIso;
        if (stage === "lead" || reopened) patch.stage = "contacted";
        meta.retry_at = retryIso;
        activity = { type: "call", title: `Говорихме · чуване пак на ${fmtSofia(retryIso)}`, body: note || null };
        message = `Записано. Ще излезе пак на ${fmtSofia(retryIso)}.`;
        break;
      }
      case "talked": {
        // „Говорихме, но не насрочихме среща“ — човекът не знае кога ще му е
        // удобно. Не се губи: излиза пак след избраните дни (по подразбиране 3).
        const retryAt = talkedRetryAt(str(formData, "talked_after"));
        const retryIso = retryAt.toISOString();
        patch.last_heard_from_at = nowIso;
        patch.followup_status = "needs_call";
        patch.next_followup_at = retryIso;
        if (stage === "lead" || reopened) patch.stage = "contacted";
        meta.retry_at = retryIso;
        activity = {
          type: "call",
          title: `Говорихме · без среща засега · пак на ${fmtSofia(retryIso)}`,
          body: [business ? `Дейност: ${business}` : null, note || null].filter(Boolean).join("\n") || null,
        };
        message = `Записано. Картата остава под ръка; за повторно излиза на ${fmtSofia(retryIso)}. Обади ли се преди това — намираш го с търсачката.`;
        break;
      }
      case "will_call": {
        // „Аз ще Ви се обадя“ — човекът сам ще звънне. Картата стои в „чакат
        // обратно обаждане“ (там се търси, когато звънне), а ако не се обади
        // до избрания ден, излиза пак за повторно — да не се губи.
        const retryAt = talkedRetryAt(str(formData, "will_call_after"));
        const retryIso = retryAt.toISOString();
        patch.last_heard_from_at = nowIso;
        patch.followup_status = "needs_call";
        patch.next_followup_at = retryIso;
        if (stage === "lead" || reopened) patch.stage = "contacted";
        meta.retry_at = retryIso;
        activity = {
          type: "call",
          title: `Говорихме · той ще се обади · ако не — пак на ${fmtSofia(retryIso)}`,
          body: [business ? `Дейност: ${business}` : null, note || null].filter(Boolean).join("\n") || null,
        };
        message = `Записано — чакаме той да се обади. Картата е в „чакат обратно обаждане“; не звънне ли до ${fmtSofia(retryIso)}, излиза пак за повторно.`;
        break;
      }
      case "meeting": {
        const meetingIso = sofiaLocalToIso(str(formData, "meeting_at"));
        if (!meetingIso) return { ok: false, error: "Избери кога е срещата." };
        if (new Date(meetingIso).getTime() < Date.now() - 60 * 60 * 1000) {
          return { ok: false, error: "Срещата е в миналото — провери датата." };
        }
        if (tooEarly(meetingIso)) {
          return { ok: false, error: "Срещите с Ивайло са от 10:00 нататък — избери 10:00 или по-късно." };
        }
        const typedEmail = str(formData, "email").toLowerCase();
        const email = c.email ?? (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(typedEmail) ? typedEmail : null);
        if (!c.email && email) patch.email = email;
        const name = c.full_name ?? c.phone ?? "Без име";

        // Покана с Meet линк — през Cal.com, който държи календара.
        // Първо Cal.com, после CRM-ът със същия ключ (uid): така webhook-ът
        // на Cal.com попада в същия ред, а не прави втора среща.
        const wantInvite = str(formData, "invite") === "1";
        let inviteNote = "";
        let meetingUrl: string | null = null;
        let calUid: string | null = null;
        // Клоузърът получава срещата в календара си — и когато сам я записва:
        // без нея я няма в календара му и в Meet той чака да го пуснат (04.11, Благой).
        // При двама клоузъри: картон с клоузър остава при него; иначе — който записва (ако е клоузър),
        // изборът на сетъра или честното редуване (lib/team/closer-rules.ts).
        // Нов час при предстояща среща = преместване: без изричен избор новата остава при
        // клоузъра, замразен в старата (11.12.2026, „при кой е букнат никога да не изчезва“).
        const wantedId =
          str(formData, "closer_id") || (await closerNaPredstoyashta({ email, phone: c.phone }).catch(() => null)) || null;
        const picked = await closerForBookingBy({
          contactId,
          actorMemberId: actor.member?.id ?? null,
          wantedId,
        }).catch(() => ({ closer: null, closers: [] as Awaited<ReturnType<typeof closerForBookingBy>>["closers"], samoPri: false }));
        const closers = picked.closers;
        let closer = picked.closer;

        // Срещите са по MEETING_MINUTES (60) минути и не се застъпват — но само при ЕДИН и същи водещ:
        // двамата клоузъри водят срещи по едно и също време (24.11.2026). Проверката е
        // тук, а не само в Cal.com, защото срещата без имейл не влиза в календара.
        // Преди поканата: иначе човекът получава покана за зает час.
        const who = { email, phone: c.phone };
        const closerIdSet = new Set(closers.map((m) => m.id));
        const busyAll = await loadBusyMeetings(sb, meetingIso, [...closerIdSet]);
        // Срещата е за клоузър само ако е първа среща и човекът не е на Ивайло (closerForMeeting);
        // иначе я води Ивайло и се сравнява с неговите срещи.
        const forCloser = closer ? !!(await closerForMeeting(contactId).catch(() => null)) : false;
        let mineBusy = busyFor(busyAll, forCloser ? closer?.id ?? null : null, closerIdSet);
        let hit = findOverlap(meetingIso, mineBusy, who);
        // „🗓 Моят график“ (25.11.2026): клоузърът води срещи само в часовете, в които е на линия.
        // Без график — без ограничение. Клоузърът, който записва среща сам на себе си, не се спира.
        // 🌙 Сетърът (и мениджърът, и Ивайло) записва и късен час: в делник след края на графика до 20:00 —
        // лийдът може само вечер (30.11.2026). Застъпването и минималното предизвестие остават.
        const allowLate = canBookLate(actor.kind === "owner" ? "owner" : actor.member.role);
        const onLine = (m: { id: string; availability?: unknown }) =>
          (!!actor.member && actor.member.id === m.id) || fitsGrafikOrLate(readGrafik(m.availability ?? null), meetingIso, allowLate);
        let off = !!closer && forCloser && !onLine(closer);
        // Клоузърът е избран по ред (не е на картона, не записва самият той, сетърът не го е посочил)
        // и е зает или не е на линия точно тогава → срещата отива при свободния клоузър, вместо да се отказва.
        // И когато важи „всичко при един клоузър“ (samo-pri-rules.ts): зает ли е той, срещата не отива тихо при другия.
        const fixedCloser =
          picked.samoPri || !!str(formData, "closer_id") || (!!c.owner_id && closerIdSet.has(c.owner_id)) || (!!actor.member && closerIdSet.has(actor.member.id));
        if ((hit || off) && closer && forCloser && !fixedCloser) {
          const free = closers.find(
            (m) => m.id !== closer!.id && onLine(m) && !findOverlap(meetingIso, busyFor(busyAll, m.id, closerIdSet), who)
          );
          if (free) {
            closer = free;
            mineBusy = busyFor(busyAll, free.id, closerIdSet);
            hit = null;
            off = false;
          }
        }
        if (off && closer) {
          const all = await freeSlotsByCloser(new Date(), fixedCloser ? closer.id : null).catch(() => []);
          if (fixedCloser || all.length <= 1) {
            return { ok: false, error: grafikMessage(closer.full_name, meetingIso, all.find((x) => x.id === closer!.id)?.slots ?? []) };
          }
          return { ok: false, error: grafikMessageAll(meetingIso, all.map((x) => ({ name: x.name, slots: x.slots }))) };
        }
        if (hit) {
          const { before, after } = freeAround(meetingIso, mineBusy, who);
          return { ok: false, error: clashMessage(hit, before, after, forCloser ? closer?.full_name ?? "Ивайло" : "Ивайло") };
        }
        // Картонът става негов ПРЕДИ срещата да се запише — иначе записът я дава на клоузъра по подразбиране.
        // Само когато срещата изобщо е за клоузър (първа среща, не човек на Ивайло).
        if (closer && closers.length > 1 && forCloser) {
          await assignContactToCloser({
            contactId,
            closer,
            reason: `Среща на ${fmtSofia(meetingIso)} (записа я ${actor.name})`,
            byMemberId: actor.member?.id ?? null,
            createdBy: actor.name,
          }).catch(() => false);
        }
        // Късен час = извън обичайния график на клоузъра, пуснат от сетъра (не от самия клоузър).
        const lateHour =
          !!closer && forCloser && actor.member?.id !== closer.id && !fitsGrafik(readGrafik(closer.availability ?? null), meetingIso);
        if (lateHour) meta.late_hour = true;
        /** Защо часът не е минал през Cal.com — пише се в поканата към клоузъра. */
        let calWhy: string | null = null;
        // Събитието в Cal.com е с Meet линка на клоузъра по подразбиране. Среща при другия клоузър не
        // минава през него — иначе човекът получава чужд линк; поканата тръгва направо от нас.
        const viaCal = !closer || closers.length <= 1 || closer.id === closers[0]?.id;
        if (wantInvite && email && isCalWriteConfigured() && !viaCal) {
          calWhy = `срещата е при ${closer?.full_name ?? "втория клоузър"} — линкът е неговият`;
          inviteNote = ` Срещата е при ${closer?.full_name ?? "клоузъра"}: прати на човека неговия Meet линк с готовото съобщение от „Съобщения за срещите“.`;
        } else if (wantInvite && email && isCalWriteConfigured()) {
          const guests = closer && closer.email ? [closer.email] : [];
          const cal = await createCalBooking({
            name,
            email,
            startISO: meetingIso,
            phone: c.phone,
            guests,
            notes: [business ? `Дейност: ${business}` : null, note || null, `Записа: ${actor.name}`].filter(Boolean).join(" · "),
          });
          if (cal.ok) {
            meetingUrl = cal.meetingUrl;
            calUid = cal.uid;
            inviteNote = meetingUrl
              ? " Човекът получи покана с Meet линка на имейла си; готовото съобщение за Viber с линка е в „Съобщения за срещите“."
              : " Поканата е пратена по имейл.";
          } else {
            // Cal.com записва само свободните си слотове (пон–пет 12–18 на кръгъл час): час по
            // телефона за 11:00 или 17:30 се отказва — 4 от 5 срещи от /ekip между 04 и 11.11.2026.
            calWhy = calRefusalReason(cal.error);
            inviteNote = ` Cal.com не записа този час (${calWhy}), затова човекът НЕ получи покана по имейл — прати му Meet линка с готовото съобщение от „Съобщения за срещите“.`;
          }
        } else if (wantInvite && !email) {
          inviteNote = closer
            ? " Без имейл няма покана по пощата — прати му Meet линка с готовото съобщение от „Съобщения за срещите“."
            : " Без имейл няма покана и Meet линк — Ивайло ще звънне по телефона в уговорения час. Готовото съобщение за Viber е в „Съобщения за срещите“.";
        }
        // Среща без Cal.com няма свой линк — важи постоянният Meet линк на клоузъра (той е домакин).
        if (!meetingUrl && closer) meetingUrl = meetUrlFor(closer, closers[0]?.id ?? null);

        const booking = await upsertBooking({
          cal_booking_id: calUid ?? undefined,
          attendee_name: name,
          attendee_email: email ?? NO_EMAIL,
          attendee_phone: c.phone ?? undefined,
          scheduled_at: meetingIso,
          duration_minutes: MEETING_MINUTES,
          status: "accepted",
          business: business ?? undefined,
          meeting_url: meetingUrl ?? undefined,
          cal_uid: calUid ?? undefined,
          notes: [note, lateHour ? LATE_NOTE : null, `Записа: ${actor.name}`].filter(Boolean).join(" · "),
          source: "ekip",
          // Кой записа — за „👤 Мои“ в „💜 Срещите“ (09.12.2026); подписът в бележката остава за старите екрани.
          booked_by: bookedByZaZapis({ name: actor.name, memberId: actor.member?.id ?? null }),
          // При кой е — замразено в срещата (11.12.2026): смяна на картона после не я мести със задна дата.
          closer: closer && forCloser ? closer : null,
          closer_by: actor.name,
          log_activity: false,
        });
        if (booking.error) return { ok: false, error: `Срещата не се записа: ${booking.error}` };

        // Cal.com не е сложил срещата в календара (отказан час, без имейл, без покана) →
        // клоузърът я получава направо от нас, за всеки час (lib/team/closer-calendar.ts).
        let calendarLine = calUid ? "📅 Календар: през Cal.com (покана и до човека)" : "📅 Календар: срещата НЕ е в календар";
        // Поканата наистина е при клоузъра: през Cal.com (гост в събитието) или наша .ics, която е тръгнала.
        let closerInvited = !!calUid && !!closer?.email;
        if (!calUid && closer?.email && booking.id) {
          const inv = await sendCloserInvite({ bookingId: booking.id, why: calWhy, leadInvited: !!(wantInvite && email), recipient: { name: closer.full_name, email: closer.email } });
          // Човекът получава покана с Meet линка в календара си (24.11.2026) — без Cal.com досега не получаваше нищо.
          // Само ако записващият е оставил отметката за покана и човекът има имейл.
          const leadInv = wantInvite ? await sendLeadInvite(booking.id) : { ok: false, error: "без покана" };
          if (leadInv.ok) inviteNote = " ✉️ Човекът получи покана с Meet линка на имейла си; готовото съобщение за Viber е в „Съобщения за срещите“.";
          const mine = actor.member?.id === closer.id;
          closerInvited = inv.ok;
          if (inv.ok) {
            inviteNote += mine
              ? " 📅 Поканата за календара ти е на имейла ти — първия път натисни „Add to calendar“ в писмото, после срещите влизат сами."
              : ` 📅 ${closer.full_name} получи поканата за календара си на имейла.`;
            calendarLine = `📅 Календар: покана направо към ${closer.full_name}${calWhy ? ` — Cal.com отказа: ${calWhy}` : ""}`;
          } else {
            inviteNote += ` ⚠️ Срещата НЕ стигна до календара на ${mine ? "теб" : closer.full_name} (${inv.error ?? "грешка"}) — добави я на ръка.`;
            calendarLine = `📅 Календар: поканата към ${closer.full_name} не тръгна (${inv.error ?? "грешка"})`;
          }
        }

        // Срещата на екипа влиза и в календара на Ивайло (свободно време — не блокира часове):
        // оттам неговият Fathom влиза в срещата и я записва. Важи и за срещите през Cal.com.
        let ownerInvited = false;
        if (closer && forCloser && booking.id) {
          const own = await sendOwnerInvite(booking.id, { closerName: closer.full_name, bookedBy: actor.name });
          ownerInvited = own.ok;
          // Клоузърът научава и в CRM-а, в личната нишка със записалия (15.12.2026). Сам на себе си — нищо.
          await izvestiKlouzara({
            bookingId: booking.id,
            closer: { id: closer.id, full_name: closer.full_name },
            zapisa: { kind: "chovek", id: actor.member?.id ?? null, name: actor.name },
            ime: name,
            koga: fmtSofia(meetingIso),
            telefon: c.phone,
            biznes: business,
            meet: meetingUrl,
            pokana: closerInvited,
            // Същият ЖИВ час за същия човек втори път не е „нова среща“. Съживен отменен ред
            // или друг човек в същия час (общ ключ без имейл) е нова: търговецът трябва да научи.
            nova: booking.created || !booking.povtoren,
          });
        }

        // Нов час за човек, който вече има предстояща среща = преместване. Старата
        // спира сама (статус „отменена“ + moved_to) — иначе напомнянията за стария
        // час продължаваха, а Ивайло виждаше две срещи с един човек.
        const moved = booking.id
          ? await closeUpcomingMeetings({
              who: { email, phone: c.phone },
              why: "moved",
              by: actor.name,
              keepId: booking.id,
              movedTo: { id: booking.id, at: meetingIso },
            })
          : [];
        // Същият час два пъти (напр. през Cal.com и после „Записах среща“) е
        // дубликат — остава един ред, без приказки за преместване.
        const movedFrom = moved.filter((m) => !sameInstant(m.whenIso, meetingIso));
        const movedNote = movedFrom.length
          ? `🔁 Преместена от ${movedFrom.map((m) => fmtSofia(m.whenIso)).join(", ")} — старият час е спрян в CRM-а; ако стои в календара, махни го оттам.`
          : null;
        if (moved.length) meta.moved_from = moved.map((m) => ({ booking_id: m.id, at: m.whenIso }));
        if (movedFrom.length) {
          inviteNote += ` Старият час (${movedFrom.map((m) => fmtSofia(m.whenIso)).join(", ")}) е отбелязан като преместен — напомнянията за него спряха сами.`;
        }

        patch.last_heard_from_at = nowIso;
        patch.followup_status = null;
        patch.next_followup_at = null;
        if (stage === "lead" || stage === "contacted" || reopened) patch.stage = "discovery";
        meta.booking_id = booking.id;
        meta.meeting_at = meetingIso;
        meta.meeting_url = meetingUrl;
        activity = {
          type: "meeting",
          title: `Среща · ${fmtSofia(meetingIso)} · записа ${actor.name}`,
          body:
            [lateHour ? LATE_NOTE : null, business ? `Дейност: ${business}` : null, meetingUrl ? `Линк: ${meetingUrl}` : null, note || null]
              .filter(Boolean)
              .join("\n") || null,
          occurred_at: meetingIso,
        };
        message = `Срещата е записана за ${fmtSofia(meetingIso)}.${lateHour ? ` 🌙 Късен час — ${closer?.full_name ?? "клоузърът"} го вижда отбелязан в поканата.` : ""} Ивайло е уведомен.${inviteNote}`;
        // Минала среща на същия човек без изход (30.11.2026, Теодор): новата минава, но
        // отговорът казва коя стои и под формата излизат трите бутона — без да ходи другаде.
        const pending = await hangingForContact({ email, phone: c.phone }, booking.id).catch(() => []);
        if (pending.length) {
          const { data: own } = await sb.from("contacts").select("owner_id").eq("id", c.id).maybeSingle();
          const canMark =
            actor.kind === "owner" ||
            (!isKonsultant(actor.member) &&
              canMarkOutcome({ kind: "member", role: actor.member.role, id: actor.member.id }, (own as { owner_id?: string | null } | null)?.owner_id ?? null, await activeCloserIds()));
          hanging = pending.map((h) => ({ id: h.id, whenIso: h.scheduled_at, when: fmtSofia(h.scheduled_at), canMark }));
          message += ` ${pending.map((h) => hangingWarning(fmtSofia(h.scheduled_at))).join(" ")}${canMark ? "" : " (отбелязва я водещият ѝ)"}`;
          meta.hanging_meetings = pending.map((h) => ({ booking_id: h.id, at: h.scheduled_at }));
        }
        await notifyOwnerBooking({
          actorName: actor.name,
          contactId: c.id,
          contactName: name,
          phone: c.phone,
          email,
          business,
          note: [lateHour ? LATE_NOTE : null, note || null, meetingUrl ? `Meet: ${meetingUrl}` : null, calendarLine, movedNote].filter(Boolean).join("\n") || null,
          scheduledAtIso: meetingIso,
          calendarInviteSent: ownerInvited,
        }).catch(() => {});
        break;
      }
      case "handoff": {
        // Човекът иска да говори направо с Ивайло (ще дойде на място, иска цени…):
        // излиза от списъка на екипа и влиза в сутрешния списък на Ивайло.
        const raw = str(formData, "retry_at");
        const whenIso = (raw && sofiaLocalToIso(raw)) || nextWorkingDayAt(new Date(), 10).toISOString();
        patch.last_heard_from_at = nowIso;
        patch.followup_status = "needs_call";
        patch.next_followup_at = whenIso;
        if (stage === "lead" || reopened) patch.stage = "contacted";
        meta.handoff = true;
        meta.handoff_to = "ivailo";
        meta.retry_at = whenIso;
        activity = {
          type: "call",
          title: `Говорихме · Ивайло да му звънне · ${fmtSofia(whenIso)}`,
          body: [business ? `Дейност: ${business}` : null, note || null].filter(Boolean).join("\n") || null,
        };
        message = `Предадено на Ивайло — той ще му звънне (${fmtSofia(whenIso)}). Картата излиза от твоя списък.`;
        await notifyOwnerHandoff({
          actorName: actor.name,
          contactId: c.id,
          contactName: c.full_name ?? c.phone ?? "Без име",
          phone: c.phone,
          email: c.email,
          business,
          note: note || null,
          whenIso,
        }).catch(() => {});
        break;
      }
      case "not_interested": {
        patch.last_heard_from_at = nowIso;
        patch.followup_status = "not_interested";
        patch.next_followup_at = null;
        patch.stage = alignStage(stage, "not_interested");
        activity = { type: "call", title: "Не се интересува", body: note || null };
        message = "Отбелязано като „не се интересува“.";
        // Има ли уговорена среща, тя отпада сама — иначе напомнянията към човек,
        // който току-що е казал „не“, продължават.
        const dropped = await closeUpcomingMeetings({
          who: { email: c.email, phone: c.phone },
          why: "not_interested",
          by: actor.name,
        });
        if (dropped.length) {
          const whens = dropped.map((m) => fmtSofia(m.whenIso));
          meta.cancelled_meetings = dropped.map((m) => ({ booking_id: m.id, at: m.whenIso }));
          message += ` Срещата му (${whens.join(", ")}) е отменена — напомнянията спряха, Ивайло е уведомен.`;
          await notifyOwnerMeetingDropped({
            actorName: actor.name,
            contactId: c.id,
            contactName: c.full_name ?? c.phone ?? "Без име",
            phone: c.phone,
            whenIsos: dropped.map((m) => m.whenIso),
            note: note || null,
          }).catch(() => {});
        }
        break;
      }
      case "dq": {
        // Неквалифициран (DQ, метриката на Рей, 24.11.2026): вдигна, говорихме, но не е
        // за програмата — няма бюджет, не решава, търси работа… Затваря се като „не се
        // интересува“, но се брои отделно, за да се види колко точна е рекламата.
        patch.last_heard_from_at = nowIso;
        patch.followup_status = "not_interested";
        patch.next_followup_at = null;
        patch.stage = alignStage(stage, "not_interested");
        meta.dq = true;
        activity = { type: "call", title: "🚫 Неквалифициран (DQ)", body: note || null };
        message = "Отбелязано като неквалифициран (DQ) — влиза в DQ процента. Ако знаеш защо (бюджет, не решава…), пиши го в бележката следващия път.";
        const droppedDq = await closeUpcomingMeetings({
          who: { email: c.email, phone: c.phone },
          why: "not_interested",
          by: actor.name,
        });
        if (droppedDq.length) {
          meta.cancelled_meetings = droppedDq.map((m) => ({ booking_id: m.id, at: m.whenIso }));
          message += ` Срещата му (${droppedDq.map((m) => fmtSofia(m.whenIso)).join(", ")}) е отменена.`;
        }
        break;
      }
      case "wrong_number": {
        patch.followup_status = "not_interested";
        patch.next_followup_at = null;
        patch.stage = alignStage(stage, "not_interested");
        activity = { type: "call", title: "Грешен или несъществуващ номер", body: note || null };
        message = "Отбелязано като грешен номер.";
        break;
      }
      case "give_up": {
        // Звънено е поне три пъти и човекът не вдига. Картата се затваря, за да
        // не се върти седмици наред в „за повторно“ и да не се връща на Ивайло
        // след 7 дни. Писмата от топлия кръг продължават, на половин темпо.
        const { data: prev } = await sb
          .from("contact_activities")
          .select("contact_id, activity_type, title, occurred_at, created_by, metadata")
          .eq("contact_id", contactId)
          .in("activity_type", ATTEMPT_TYPES)
          .order("occurred_at", { ascending: true });
        const rows = ((prev ?? []) as AttemptRow[]).filter((r) => r.metadata?.booking_msg !== true);
        const before = rows.filter(isNoAnswer).length;
        if (!canGiveUp(before)) {
          return { ok: false, error: "Бутонът е за човек, който вече два пъти не е вдигнал. Засега натисни „Не вдигна“." };
        }
        const total = before + 1;
        const firstAt = rows[0]?.occurred_at ?? nowIso;
        const days = Math.max(1, Math.round((Date.now() - new Date(firstAt).getTime()) / 86_400_000));
        patch.followup_status = null;
        patch.next_followup_at = null;
        patch.stage = alignStage(stage, "not_interested");
        meta.no_answers = total;
        meta.first_attempt_at = firstAt;
        activity = {
          type: "call",
          title: `Не вдига · спираме да звъним (${total} × не вдигна за ${days} ${days === 1 ? "ден" : "дни"})`,
          body: note || null,
        };
        message = `Спряно — ${total} пъти не вдигна. Картата излиза от всички списъци и никой няма да му звъни. Ако се обади сам, намираш го с търсачката и записваш разговора от картата.`;
        break;
      }
      case "note": {
        if (!note && !business) return { ok: false, error: "Напиши бележка или избери дейност." };
        activity = {
          type: "note",
          title: `Бележка от ${actor.name}`,
          body: [business ? `Дейност: ${business}` : null, note || null].filter(Boolean).join("\n") || null,
        };
        message = "Бележката е записана и стои на картата. Ако сте говорили, натисни и изхода от разговора — иначе картата не мърда от мястото си.";
        break;
      }
      case "hide": {
        // Само флаг върху последния опит — без нова активност и без промяна
        // на картона. Насроченото чуване си стои и излиза, когато му дойде часът.
        const { data: last } = await sb
          .from("contact_activities")
          .select("id, metadata")
          .eq("contact_id", contactId)
          .in("activity_type", ATTEMPT_TYPES)
          .order("occurred_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!last) return { ok: false, error: "Няма какво да се скрие." };
        const prev = (last.metadata ?? {}) as Record<string, unknown>;
        const { error } = await sb
          .from("contact_activities")
          .update({ metadata: { ...prev, hidden: true, hidden_at: nowIso, hidden_by: actor.slug } })
          .eq("id", last.id);
        if (error) return { ok: false, error: `Не се скри: ${error.message}` };
        // Бележката се пази с всеки бутон — и със „Скрий“, който сам не пише активност.
        if (note) {
          const { error: noteErr } = await sb.from("contact_activities").insert({
            contact_id: contactId,
            activity_type: "note",
            title: `Бележка от ${actor.name}`,
            body: note,
            occurred_at: nowIso,
            metadata: { ...meta, outcome: "note" },
            created_by: actor.name,
          });
          if (noteErr) return { ok: false, error: `Скрито, но бележката не се записа: ${noteErr.message}` };
        }
        revalidatePath("/ekip");
        return {
          ok: true,
          message: `Скрито${note ? ", бележката е записана" : ""}. Ще излезе пак в „за повторно“, когато му дойде часът; дотогава го намираш с търсачката.`,
        };
      }
      default:
        return { ok: false, error: "Непознато действие" };
    }

    if (Object.keys(patch).length > 0) {
      const { error } = await sb.from("contacts").update(patch).eq("id", contactId);
      if (error) return { ok: false, error: `Картонът не се обнови: ${error.message}` };
    }
    const { error: actErr } = await sb.from("contact_activities").insert({
      contact_id: contactId,
      activity_type: activity.type,
      title: activity.title,
      body: activity.body,
      occurred_at: activity.occurred_at ?? nowIso,
      metadata: meta,
      created_by: actor.name,
    });
    if (actErr) return { ok: false, error: `Активността не се записа: ${actErr.message}` };
    if (izcherpan) {
      // Милисекунда след обаждането — за да е по-нов от него при подреждането (opitiPoKontakt).
      const { error: izErr } = await sb.from("contact_activities").insert({
        contact_id: contactId,
        activity_type: IZCHERPAN_TYPE,
        title: IZCHERPAN_TITLE,
        body: null,
        occurred_at: new Date(new Date(activity.occurred_at ?? nowIso).getTime() + 1).toISOString(),
        metadata: { izcherpan: true, opiti: napraven, team_member_slug: actor.slug },
        created_by: actor.name,
      });
      if (izErr) return { ok: false, error: `Обаждането е записано, но картата не излезе от опашката: ${izErr.message}` };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Грешка при записа" };
  }

  // 🎥 Линк от записа / „не се яви“ / „отложихме“ в бележката → срещата се отбелязва на мига (15.12.2026).
  // Скорост (24.12.2026): бутонът чака синхрона само когато е написана бележка — тя е, която може
  // да носи линк. Без бележка синхронът пак минава, но след отговора (бутонът е с ≈ 3 заявки по-бърз).
  if (note) await syncContactNotes(contactId);
  else after(() => syncContactNotes(contactId).then(() => undefined));
  revalidateAll(contactId);
  return { ok: true, message, keep: action === "note", ...(hanging?.length ? { hanging } : {}) };
}
