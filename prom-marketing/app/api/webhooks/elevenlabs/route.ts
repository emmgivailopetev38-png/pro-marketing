import { NextResponse, after } from "next/server";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { sendEmail } from "@/lib/email/resend";
import { escapeHtml } from "@/lib/email/escape";
import { sendTelegram } from "@/lib/notifications/telegram";
import { createServiceClient } from "@/lib/supabase/service";
import {
  contactEmail,
  contactName,
  contactPhone,
  describeCall,
  inboundInfo,
  outboundInfo,
  parsePostCall,
  verifyElevenLabsSignature,
  type InboundInfo,
  type OutboundInfo,
  type PostCallEvent,
} from "@/lib/voice/postcall";
import { fromSofia, parseWhen, sofiaToday, speakDate } from "@/lib/voice/when";
import { closeVoiceSession } from "@/lib/voice/quota";
import { eNashAgent } from "@/lib/voice/nashi-agenti";
import { ELI_AGENT_ID } from "@/lib/voice/auto-call";
import { DEFAULT_PUBLIC_AGENT_ID } from "@/lib/voice/outbound";
import { closeTreningSession } from "@/lib/trening/postcall";
import { escapeHtml as esc } from "@/lib/text/escape";

export const dynamic = "force-dynamic";

/**
 * „Ели — входящ 0876“ (28.10.2026): вдига, когато Ивайло не може, на
 * пренасочените от Yettel обаждания към 0876 447 159. Повод и име идват от
 * „Data collection“ на агента; номерът на звъннал може да пристигне като
 * номера на Ивайло — тогава взимаме казания на глас (виж inboundInfo).
 */
const INBOUND_AGENT_ID = process.env.ELEVENLABS_INBOUND_AGENT_ID?.trim() || "agent_2801m616xhyeeqfa28asd3sg8v0x";

/**
 * Агентите, с които кодът работи по лийдове (от env или по подразбиране), са наши и без да са
 * в списъка. Демо агентите нарочно не са тук: разговорите им не влизат в CRM-а.
 */
const VINAGI_NASHI: string[] = [
  INBOUND_AGENT_ID,
  ELI_AGENT_ID,
  process.env.ELEVENLABS_PUBLIC_AGENT_ID?.trim() || DEFAULT_PUBLIC_AGENT_ID,
  process.env.ELEVENLABS_AGENT_ID?.trim() ?? "",
].filter(Boolean);

/**
 * POST /api/webhooks/elevenlabs — ElevenLabs ни казва какво е било казано.
 *
 * Когато разговор с гласовия агент приключи — по телефона на +1 475 426 9084
 * или от бутона на сайта — ElevenLabs праща транскрипта, резюмето и кой е бил
 * насреща. Оттук той влиза в картона на човека като активност `voice_call`:
 * резюмето първо, транскриптът дума по дума отдолу. Дотогава разговорите
 * оставаха само в ElevenLabs и Ивайло научаваше за тях чак ако човекът си
 * запише час.
 *
 * Кой е човекът: имейлът и телефонът от формата (динамичните променливи),
 * а при телефонно обаждане — номерът на линията. Непознат номер прави нов
 * картон с източник `voice_phone`. Един разговор = една активност:
 * `dedupe_key` е идентификаторът на разговора, ElevenLabs праща и повторно.
 *
 * Разговорът с агента НЕ е разговор с Ивайло: `last_heard_from_at` не се
 * пипа, студената поредица не спира, топлият кръг не тръгва от него.
 *
 * Подписът се проверява със `ELEVENLABS_WEBHOOK_SECRET` (виж `postcall.ts`).
 * Без секрет маршрутът отговаря 503 — по-добре шумна грешка в логовете от
 * тихо приемане на всичко, което някой реши да ни прати.
 */
export async function POST(request: Request) {
  const secret = process.env.ELEVENLABS_WEBHOOK_SECRET ?? "";
  if (!secret) {
    console.error("[webhooks/elevenlabs] ELEVENLABS_WEBHOOK_SECRET липсва");
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  const raw = await request.text();
  const sig = verifyElevenLabsSignature(raw, request.headers.get("elevenlabs-signature"), secret);
  if (!sig.ok) {
    console.warn("[webhooks/elevenlabs] отхвърлен подпис:", sig.reason);
    return NextResponse.json({ error: "bad_signature", reason: sig.reason }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const ev = parsePostCall(payload);
  // Аудио, неуспешно набиране и всичко друго — приемаме и не правим нищо.
  if (!ev) return NextResponse.json({ ok: true, ignored: true });

  // Тренировките остават само в техния дневник, преди всякаква CRM логика.
  const trainerAgentId = process.env.ELEVENLABS_TRAINER_AGENT_ID;
  if (trainerAgentId && ev.agentId === trainerAgentId) {
    try {
      const result = await closeTreningSession(ev, payload);
      if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
      return NextResponse.json({ ok: true, trening: true });
    } catch (error) {
      console.error("[webhooks/elevenlabs] тренировка", error);
      return NextResponse.json({ error: "Неуспешен запис на тренировката." }, { status: 500 });
    }
  }

  // Webhook-ът е за цялото пространство в ElevenLabs: разговорите на агент, който не е наш,
  // не влизат в CRM-а. Без ELEVENLABS_NASHI_AGENTI — както досега (виж nashi-agenti.ts).
  if (!eNashAgent(ev.agentId, process.env.ELEVENLABS_NASHI_AGENTI, ...VINAGI_NASHI)) {
    console.warn("[webhooks/elevenlabs] непознат агент, пропуснат:", ev.agentId, ev.conversationId);
    return NextResponse.json({ ok: true, ignored: true, reason: "unknown_agent" });
  }

  const inbound: InboundInfo | null = ev.agentId === INBOUND_AGENT_ID ? inboundInfo(ev) : null;
  const email = inbound ? null : contactEmail(ev);
  const phone = inbound ? inbound.phone : contactPhone(ev);
  const { title, body, minutes } = describeCall(ev, inbound);
  const name = inbound ? (inbound.name ?? contactName(ev)) : contactName(ev);
  if (!email && !phone) {
    // Скрит номер и без форма — няма към кого да го вържем. Остава в лога;
    // входящото на 0876 все пак стига до Ивайло — може да е важно.
    console.warn("[webhooks/elevenlabs] разговор без имейл и телефон", ev.conversationId);
    if (inbound) {
      after(async () => {
        await notifyOwner(ev, { name, email: null, phone: null, contactId: null, title, minutes }, inbound).catch((e) =>
          console.error("[webhooks/elevenlabs] notify", e)
        );
      });
    }
    return NextResponse.json({ ok: true, skipped: "no_identity" });
  }

  let contactId: string | null = null;
  try {
    const res = await upsertContactAndLog({
      full_name: name,
      email,
      phone,
      company: ev.dynamic.deynost || null,
      source: ev.channel === "telefon" ? "voice_phone" : "voice_web",
      source_ref: inbound ? "0876" : ev.channel === "telefon" ? "telefon" : null,
      initial_stage: "lead",
      activity: {
        type: "voice_call",
        title,
        body,
        occurred_at: ev.startedAt.toISOString(),
        created_by: "elevenlabs",
        dedupe_key: ev.conversationId,
        metadata: {
          conversation_id: ev.conversationId,
          agent_id: ev.agentId,
          duration_secs: ev.durationSecs,
          minutes,
          call_successful: ev.callSuccessful,
          booked: ev.booked,
          voicemail: ev.voicemail,
          channel: ev.channel,
          caller_number: ev.callerNumber,
          summary: ev.summary,
          ...(inbound
            ? { inbound_0876: true, povod: inbound.povod, kategoria: inbound.kategoria, obadi_se: inbound.obadiSe, koga: inbound.koga }
            : {}),
        },
      },
    });
    contactId = res.contact_id;
    if (res.error) console.error("[webhooks/elevenlabs] crm", res.error);
    // Вече записан разговор (повторно доставяне) — без второ известие.
    if (res.activity_id && !res.error && (await isDuplicateDelivery(res.activity_id, ev))) {
      return NextResponse.json({ ok: true, contact_id: contactId, duplicate: true });
    }
  } catch (err) {
    console.error("[webhooks/elevenlabs] crm хвърли", err);
  }

  // Обещано „Ивайло ще ви се обади“ → в списъка му за звънене още днес.
  if (inbound && contactId && !ev.booked && inbound.obadiSe) {
    try {
      await createServiceClient()
        .from("contacts")
        .update({ followup_status: "needs_call", next_followup_at: new Date().toISOString() })
        .eq("id", contactId);
    } catch (e) {
      console.error("[webhooks/elevenlabs] чуване за входящото", e);
    }
  }

  // Изходящо на Ели: „ще ви потърсим утре в единайсет“ или „не ме търсете“ влизат
  // в картона — дотогава обещанието оставаше само в транскрипта (Благой, 03.11.2026).
  if (!inbound && contactId && !ev.voicemail) {
    const promise = outboundInfo(ev);
    if (promise.doNotCall || promise.callbackWhen) {
      await applyOutboundPromise(contactId, promise, ev, name).catch((e) => console.error("[webhooks/elevenlabs] обещание", e));
    }
  }

  /**
   * Тефтерът се затваря тук и това е единственото място, където изговорените
   * минути стават известни. Дотук редът стои с `seconds = 0` — а личният
   * таван от десет минути се брои точно по тази колона.
   *
   * Ключът `sesia` е пътувал с разговора като динамична променлива и се
   * връща в същия payload; по телефона го няма и редът се сглобява по номер.
   */
  await closeVoiceSession({
    sessionKey: ev.dynamic.sesia ?? null,
    conversationId: ev.conversationId,
    seconds: ev.durationSecs,
    booked: ev.booked,
    email,
    phone,
    contactId,
    channel: ev.channel,
  }).catch((e) => console.error("[webhooks/elevenlabs] тефтер", e));

  // Известието към Ивайло тръгва СЛЕД отговора — ElevenLabs чака 200, не Resend.
  // Гласова поща не е разговор — стои в картона, не буди Ивайло.
  if (!ev.voicemail) {
    after(async () => {
      await notifyOwner(ev, { name, email, phone, contactId, title, minutes }, inbound).catch((e) =>
        console.error("[webhooks/elevenlabs] notify", e)
      );
    });
  }

  return NextResponse.json({ ok: true, contact_id: contactId, booked: ev.booked });
}

/** Следващият работен ден в 10:00 по София — когато часът от думите не се разбира. */
export function nextWorkMorning(from: Date): Date {
  const t = sofiaToday(from);
  for (let add = 1; add <= 4; add++) {
    const d = new Date(Date.UTC(t.y, t.m - 1, t.d + add));
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) return fromSofia(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 10, 0);
  }
  return fromSofia(t.y, t.m, t.d + 1, 10, 0);
}

/**
 * Обещанието от изходящия разговор влиза в картона:
 *   • „не ме търсете“ → `not_interested` (Ели не звъни пак — auto-call-rules; никой не пише първи);
 *   • „звъннете ми утре в единайсет“ → `needs_call` с час (в списъка на Георги), бележка
 *     и Telegram. Часът се разбира с `parseWhen`; не се ли разбере — следващият работен
 *     ден в 10:00, а думите на човека остават в бележката.
 */
async function applyOutboundPromise(contactId: string, out: OutboundInfo, ev: PostCallEvent, name: string | null): Promise<void> {
  const sb = createServiceClient();
  const who = name ?? ev.callerNumber ?? "човекът";
  const crm = `https://promarketing.pw/admin/clients/${contactId}`;
  const occurredAt = ev.startedAt.toISOString();

  if (out.doNotCall) {
    await sb.from("contacts").update({ followup_status: "not_interested" }).eq("id", contactId);
    await sb.from("contact_activities").insert({
      contact_id: contactId,
      activity_type: "note",
      title: "🚫 Не иска да го търсим · каза го на Ели",
      body: `Казано на Ели по телефона. Отбелязан „не се интересува“: Ели не звъни пак, никой не пише първи.${
        out.outcome ? ` Изход по Ели: ${out.outcome}.` : ""
      }`,
      occurred_at: occurredAt,
      created_by: "eli_auto",
      metadata: { kind: "do_not_call", conversation_id: ev.conversationId, outcome: out.outcome },
    });
    await sendTelegram(`🚫 <b>${esc(who)}</b> каза на Ели да не го търсим — отбелязан „не се интересува“.\n<a href="${crm}">Картонът</a>`, {
      puls: { tema: "zapitvane", vazhnost: "normalno", url: `/admin/clients/${contactId}`, dedupe_key: `netarsi:${ev.conversationId}` },
    });
    return;
  }

  if (!out.callbackWhen) return;
  const parsed = parseWhen(out.callbackWhen, { now: ev.startedAt, defaultHour: 10 });
  const understood = !!parsed && parsed.date.getTime() > ev.startedAt.getTime() - 60_000;
  const at = understood && parsed ? parsed.date : nextWorkMorning(ev.startedAt);
  const said = out.callbackWhen.slice(0, 80);
  await sb.from("contacts").update({ followup_status: "needs_call", next_followup_at: at.toISOString() }).eq("id", contactId);
  await sb.from("contact_activities").insert({
    contact_id: contactId,
    activity_type: "note",
    title: `📞 Обещано обаждане · ${speakDate(at)} · „${said}“ (Ели)`,
    body: `Човекът поиска да го потърсим: „${said}“. Ели обеща, че колегата ще звънне тогава. В списъка за звънене за ${speakDate(at)}.${
      understood ? "" : " Часът не се разбра от думите — сложен е следващият работен ден в 10:00; виж думите му."
    }`,
    occurred_at: occurredAt,
    created_by: "eli_auto",
    metadata: { kind: "callback_promise", when_said: out.callbackWhen, at: at.toISOString(), understood, conversation_id: ev.conversationId },
  });
  await sendTelegram(
    `📞 <b>${esc(who)}</b> иска да му се звънне: „${esc(said)}“ → <b>${esc(speakDate(at))}</b>. Ели обеща — в списъка за звънене.\n<a href="${crm}">Картонът</a>`,
    { puls: { tema: "zapitvane", vazhnost: "vazhno", url: `/admin/clients/${contactId}`, dedupe_key: `obeshtano:${ev.conversationId}` } }
  );
}

/**
 * `upsertContactAndLog` връща id на СЪЩЕСТВУВАЩАТА активност при повторение,
 * без да казва, че е било повторение. Различаваме ги по времето на запис:
 * прясно вкараната е на секунди от сега.
 */
async function isDuplicateDelivery(activityId: string, ev: PostCallEvent): Promise<boolean> {
  try {
    const { createServiceClient } = await import("@/lib/supabase/service");
    const sb = createServiceClient();
    const { data } = await sb.from("contact_activities").select("created_at").eq("id", activityId).maybeSingle();
    if (!data?.created_at) return false;
    const age = Date.now() - new Date(data.created_at).getTime();
    if (age > 60_000) {
      console.log("[webhooks/elevenlabs] повторно доставяне", ev.conversationId);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function notifyOwner(
  ev: PostCallEvent,
  c: { name: string | null; email: string | null; phone: string | null; contactId: string | null; title: string; minutes: number },
  inbound: InboundInfo | null = null
): Promise<void> {
  const to = process.env.EMAIL_REPLY_TO || "emmgivailopetev38@gmail.com";
  const who = c.name ?? c.phone ?? c.email ?? "непознат";
  const crm = c.contactId ? `https://promarketing.pw/admin/clients/${c.contactId}` : "https://promarketing.pw/admin";
  const where = ev.channel === "telefon" ? "по телефона" : "от сайта";
  const excerpt = ev.transcript.slice(0, 14);
  const rows = excerpt
    .map(
      (l) =>
        `<p style="margin:0 0 6px"><span style="color:${l.role === "agent" ? "#6b7772" : "#0b6b4a"};font-weight:600">${l.role === "agent" ? "Агент" : "Клиент"}:</span> ${escapeHtml(l.message)}</p>`
    )
    .join("");

  const subject = inbound
    ? `📲 ${ev.booked ? "Записа си час · " : inbound.obadiSe ? "Обади се · " : ""}Входящо на 0876 · ${who}${inbound.povod ? ` · ${inbound.povod.slice(0, 60)}` : ""}`
    : `🎙️ ${ev.booked ? "Записа си час · " : ""}Разговор с агента ${where} · ${who} · ${c.minutes} мин`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1d2320;max-width:620px">
<p style="margin:0 0 12px"><strong>${escapeHtml(c.title)}</strong></p>
<table style="border-collapse:collapse;margin:0 0 14px">
<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Кой:</td><td><strong>${escapeHtml(who)}</strong></td></tr>
${c.phone ? `<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Телефон:</td><td>${escapeHtml(c.phone)}</td></tr>` : ""}
${c.email ? `<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Имейл:</td><td>${escapeHtml(c.email)}</td></tr>` : ""}
${ev.dynamic.deynost ? `<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Дейност:</td><td>${escapeHtml(ev.dynamic.deynost)}</td></tr>` : ""}
<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Час записан:</td><td>${ev.booked ? "✅ да" : "не"}</td></tr>
</table>
<div style="background:#f2f7f4;border-left:3px solid #0b6b4a;padding:12px 16px;border-radius:0 6px 6px 0;margin:0 0 16px">
<strong>Резюме</strong><br>${escapeHtml(ev.summary ?? "ElevenLabs не върна резюме.")}
</div>
${rows ? `<p style="margin:0 0 6px;color:#6b7772;font-size:13px;text-transform:uppercase;letter-spacing:.06em">Транскрипт${ev.transcript.length > excerpt.length ? " (началото)" : ""}</p>${rows}` : ""}
<p style="margin:18px 0 0">📊 <a href="${crm}" style="color:#0b6b4a">Целият разговор е в картона →</a></p>
</div>`;
  const text = `${c.title}

Кой: ${who}${c.phone ? `\nТелефон: ${c.phone}` : ""}${c.email ? `\nИмейл: ${c.email}` : ""}${ev.dynamic.deynost ? `\nДейност: ${ev.dynamic.deynost}` : ""}
Час записан: ${ev.booked ? "да" : "не"}

РЕЗЮМЕ
${ev.summary ?? "ElevenLabs не върна резюме."}

${excerpt.map((l) => `${l.role === "agent" ? "Агент" : "Клиент"}: ${l.message}`).join("\n")}

Картонът: ${crm}`;

  const [mail] = await Promise.all([
    sendEmail({ to, subject, html, text }),
    sendTelegram(
      inbound
        ? `📲 <b>${esc(who)}</b> звъня на 0876 · ${c.minutes} мин${ev.booked ? " · ✅ записа си час" : inbound.obadiSe ? " · 📞 <b>обади му се</b>" : ""}${
            inbound.povod ? `\n📝 ${esc(inbound.povod)}` : ""
          }${inbound.koga ? `\n🕐 ${esc(inbound.koga)}` : ""}\n☎️ ${esc(c.phone ?? "номерът не дойде")}\n<a href="${crm}">Картонът</a>`
        : `🎙️ <b>${esc(who)}</b> говори с агента ${where} · ${c.minutes} мин${ev.booked ? " · ✅ записа си час" : ""}\n${esc(ev.summary ?? "без резюме")}\n<a href="${crm}">Картонът</a>`,
      {
        puls: {
          tema: "zapitvane",
          // Записаният час вече е дошъл като своя среща — тук шумно е само „обади му се“.
          vazhnost: inbound?.obadiSe && !ev.booked ? "vazhno" : "normalno",
          url: c.contactId ? `/admin/clients/${c.contactId}` : "/admin",
          dedupe_key: `razgovor:${ev.conversationId}`,
        },
      }
    ),
  ]);
  if (mail.error) {
    // Разговорът вече е в картона; тук само казваме, че писмото не е стигнало.
    console.error("[webhooks/elevenlabs] имейлът не тръгна", mail.error);
    await sendTelegram(`⚠️ Имейлът за разговора с ${esc(who)} не тръгна: ${esc(mail.error)}. Разговорът е в картона: ${crm}`, {
      puls: { tema: "sistema", vazhnost: "normalno", url: c.contactId ? `/admin/clients/${c.contactId}` : "/admin" },
    });
  }
}

