import { NextResponse, after } from "next/server";
import { z } from "zod";
import { zakachiOtLink } from "@/lib/afiliat/zakachi";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { escapeHtml } from "@/lib/email/escape";
import { sendEmail } from "@/lib/email/resend";
import { isCapiConfigured, sendCapiEvent } from "@/lib/meta/conversions-api";
import { sendTelegram } from "@/lib/notifications/telegram";
import { denSofia } from "@/lib/puls/rules";
import { checkAgentCredits, CREDITS_SPOKEN } from "@/lib/voice/credits";
import { checkVoiceBudget, isPublicVoiceEnabled, VOICE_WEB_ACTIVITY } from "@/lib/voice/public-auth";
import { isOutboundConfigured } from "@/lib/voice/outbound";
import { clientIp, openVoiceSession } from "@/lib/voice/quota";

export const dynamic = "force-dynamic";

/**
 * POST /api/voice/public/session — отваря разговор с рецепцията от сайта.
 *
 * Реда на нещата тук е нарочен: първо се пише лийдът, чак после се отваря
 * линията. Ако човекът затвори след трийсет секунди, ние вече имаме името,
 * телефона и повода — а гласовият разговор, който никой не е чул докрай, е
 * най-скъпият начин да загубиш контакт.
 *
 * Формата е и предпазителят пред 275-те минути: без нея всеки минувач по
 * страницата отваря линия. С нея — човек, който си е написал телефона.
 *
 * Данните се подават на агента като динамични променливи, за да НЕ се
 * диктува имейл на глас. Продиктуваният имейл е най-честата счупена среща:
 * „ай ви ей ел о" става „ivailo", „ivaylo" или „и вайло" през ден.
 */

const DEFAULT_AGENT_ID = "agent_4401m0fym8eqfeebgfqx4jnwqreg";

const schema = z.object({
  name: z.string().trim().min(2, "име").max(120),
  email: z.string().trim().email("имейл").max(160),
  phone: z.string().trim().min(6, "телефон").max(40),
  /** С какво се занимава — агентът стъпва на това в първия си въпрос. */
  business: z.string().trim().max(200).optional(),
  /**
   * Откъде идва човекът. Началната страница не го подава („sait"); лендингът
   * на рекламата подава „reklama", за да се вижда в CRM-а кой лийд е платен
   * и колко струва. Стига до агента като {{kanal}}.
   */
  channel: z.string().trim().regex(/^[a-z0-9_-]{1,40}$/i).optional(),
  /** Пътят на страницата — влиза в event_source_url към Meta. */
  page: z.string().trim().max(120).optional(),
  /**
   * Идентификатор на събитието, генериран в браузъра. Пикселът го праща със
   * същото id; Meta слепва двете и брои един лийд, не два.
   */
  event_id: z.string().trim().max(80).optional(),
});

async function notifyOwner(d: z.infer<typeof schema>, channel: string, contactId: string | null): Promise<void> {
  const to = process.env.EMAIL_REPLY_TO || "emmgivailopetev38@gmail.com";
  const from = channel === "reklama" ? "от рекламата" : "от сайта";
  const crm = contactId ? `https://promarketing.pw/admin/clients/${contactId}` : "https://promarketing.pw/admin";
  const subject = `🎙️ Гласов лийд ${from} · ${d.name}`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1d2320;max-width:620px">
<p style="margin:0 0 12px"><strong>Човек отвори гласовия агент ${from}</strong> и остави данните си. Разговорът ще влезе в картона му, когато приключи.</p>
<table style="border-collapse:collapse">
<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Име:</td><td><strong>${escapeHtml(d.name)}</strong></td></tr>
<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Телефон:</td><td>${escapeHtml(d.phone)}</td></tr>
<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Имейл:</td><td>${escapeHtml(d.email)}</td></tr>
${d.business ? `<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Дейност:</td><td>${escapeHtml(d.business)}</td></tr>` : ""}
${d.page ? `<tr><td style="padding:3px 12px 3px 0;color:#6b7772">Страница:</td><td>${escapeHtml(d.page)}</td></tr>` : ""}
</table>
<p style="margin:18px 0 0">📊 <a href="${crm}" style="color:#0b6b4a">Виж в CRM-а →</a></p>
</div>`;
  const text = `Гласов лийд ${from}\nИме: ${d.name}\nТелефон: ${d.phone}\nИмейл: ${d.email}${d.business ? `\nДейност: ${d.business}` : ""}${d.page ? `\nСтраница: ${d.page}` : ""}\n\nCRM: ${crm}`;
  const tg = `🎙️ <b>${d.name.replace(/</g, "&lt;")}</b> отвори гласовия агент ${from}\n☎️ ${d.phone}${d.business ? `\n🏢 ${d.business.replace(/</g, "&lt;")}` : ""}\n<a href="${crm}">Картонът</a>`;
  const [mail] = await Promise.all([
    sendEmail({ to, subject, html, text }),
    sendTelegram(tg, {
      // Същият ключ като в notifyTeamNewLead — едно събитие на човек на ден.
      puls: { tema: "zapitvane", vazhnost: "vazhno", url: contactId ? `/admin/clients/${contactId}` : "/admin", dedupe_key: contactId ? `liid:${contactId}:${denSofia()}` : null },
    }),
  ]);
  if (mail.error) {
    /**
     * Четири лийда от рекламата (04–07.09.2026) останаха без имейл, а Ивайло
     * ги видя чак в сутрешния отчет. Resend не е Telegram — когато мълчи,
     * поне Telegram казва, че е мълчал, и с кого.
     */
    console.error("[voice/public/session] имейлът не тръгна", mail.error);
    await sendTelegram(`⚠️ Имейлът за гласовия лийд ${d.name.replace(/</g, "&lt;")} (${d.phone}) не тръгна: ${mail.error.replace(/</g, "&lt;")}`, {
      puls: { tema: "sistema", vazhnost: "normalno" },
    });
  }
}

/** `_fbp`/`_fbc` са бисквитки на пиксела на същия домейн — четат се от заявката. */
function cookie(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie") ?? "";
  const m = raw.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function POST(request: Request) {
  if (!isPublicVoiceEnabled()) {
    return NextResponse.json({ error: "disabled", spoken: "Гласовото демо е спряно в момента." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid", detail: parsed.error.issues.map((i) => i.message).join(", ") },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const channel = d.channel ?? "sait";

  // Лийдът влиза пръв — виж коментара най-горе. Но CRM-ът никога не е
  // причина да откажем клиент: и грешката, и хвърленото изключение само се
  // журналират. `createServiceClient()` хвърля при липсващи ключове.
  let contactId: string | null = null;
  try {
    const lead = await upsertContactAndLog({
      full_name: d.name,
      email: d.email,
      phone: d.phone,
      company: d.business || null,
      source: "voice_web",
      // Каналът стои в source_ref, а не в source: справките броят „voice_web"
      // като едно и не бива да се разцепват на две колони заради рекламата.
      source_ref: channel === "sait" ? null : channel,
      initial_stage: "lead",
      activity: {
        type: VOICE_WEB_ACTIVITY,
        title: channel === "reklama" ? "Отвори гласовия агент от рекламата" : "Отвори гласовия агент от сайта",
        body: d.business ? `Дейност: ${d.business}` : null,
        created_by: "website",
        metadata: {
          name: d.name,
          email: d.email,
          phone: d.phone,
          business: d.business ?? null,
          channel,
          page: d.page ?? null,
        },
      },
    });
    contactId = lead.contact_id;
    if (lead.error) console.error("[voice/public/session] lead", lead.error);
  } catch (err) {
    console.error("[voice/public/session] lead хвърли", err);
  }
  // Дошъл ли е през линк на афилиейт (/r/<код>). Никога не хвърля.
  await zakachiOtLink(contactId);

  /**
   * Известие до Ивайло — като „🔥 Нов Meta lead", но за гласовите лийдове,
   * които дотук влизаха в CRM-а безшумно. Тръгва СЛЕД отговора (`after`),
   * защото човекът чака линията да се отвори, а не Resend да отговори; и
   * НЕ е fire-and-forget без `await` — така изчезнаха известията за лийдовете
   * от сайта през август.
   */
  const notify = notifyOwner(d, channel, contactId).catch((e) => console.error("[voice/public/session] notify", e));
  after(async () => {
    await notify;
  });

  /**
   * Лийдът се връща и към Meta през Conversions API — с имейл и телефон,
   * за да има с какво да го съпостави. Пикселът в браузъра праща същото
   * събитие със същото event_id; без сървърната половина Meta вижда само
   * „някой подаде форма" и оптимизира рекламата по сляп сигнал.
   * `void`: отговорът към човека не чака Meta.
   */
  if (isCapiConfigured()) {
    const origin = new URL(request.url).origin;
    void sendCapiEvent({
      event_name: "Lead",
      event_id: d.event_id,
      event_source_url: `${origin}${d.page ?? "/"}`,
      action_source: "website",
      user_data: {
        email: d.email,
        phone: d.phone,
        firstName: d.name.split(/\s+/)[0] ?? null,
        lastName: d.name.split(/\s+/).slice(1).join(" ") || null,
        country: "bg",
        external_id: contactId,
        client_ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        client_user_agent: request.headers.get("user-agent"),
        fbp: cookie(request, "_fbp"),
        fbc: cookie(request, "_fbc"),
      },
      custom_data: { content_name: channel === "reklama" ? "glas_reklama" : "voice_web", content_category: "voice_agent" },
    }).then((r) => {
      if (!r.ok) console.error("[voice/public/session] capi", r.error);
    });
  }

  /**
   * Двата тавана се проверяват СЛЕД записа: човек над лимита е пак истински
   * лийд и остава в CRM-а, само че вместо линия получава линк към календара.
   *
   * Редът е нарочен. ЛИЧНИЯТ таван е пръв, защото на човека, който сам е
   * изговорил десетте си минути, се казва друго изречение — благодарност и
   * покана към Ивайло, не „демото е заето". Общият таван идва след него.
   */
  /**
   * Без кредити в ElevenLabs агентът мълчи — човекът се праща към календара,
   * а Ивайло научава веднага (27.10.2026 разбрахме чак на сутринта). Лийдът
   * вече е записан и известен по-горе. Проверката е преди мястото в тефтера,
   * за да не яде от личните му опити.
   */
  const agentForCheck = process.env.ELEVENLABS_PUBLIC_AGENT_ID ?? DEFAULT_AGENT_ID;
  const credits = await checkAgentCredits(agentForCheck);
  if (credits.state === "out") {
    if (credits.freshOutage) {
      const alert = sendTelegram(
        "⚠️ <b>Гласовият агент мълчи</b> — свършиха кредитите в ElevenLabs. Хората от сайта отиват към календара, докато не добавиш кредити.\n<a href=\"https://elevenlabs.io/app/subscription\">ElevenLabs → Subscription</a>",
        { puls: { tema: "sistema", vazhnost: "vazhno" } }
      ).catch((e) => console.error("[voice/public/session] credits alert", e));
      after(async () => {
        await alert;
      });
    }
    return NextResponse.json({ error: "credits", spoken: CREDITS_SPOKEN }, { status: 429 });
  }

  const seat = await openVoiceSession({
    email: d.email,
    phone: d.phone,
    ip: clientIp(request),
    contactId,
    channel,
  });
  if (!seat.ok) {
    return NextResponse.json({ error: `quota_${seat.reason}`, spoken: seat.spoken }, { status: 429 });
  }

  const budget = await checkVoiceBudget();
  if (!budget.ok) {
    return NextResponse.json({ error: "budget", spoken: budget.spoken }, { status: 429 });
  }

  const agentId = process.env.ELEVENLABS_PUBLIC_AGENT_ID ?? DEFAULT_AGENT_ID;
  const minutes = Math.max(1, Math.floor(seat.seconds / 60));

  /**
   * Известието тръгна още при записа на лийда; тук само го изчакваме до две
   * секунди и половина, за да е пратено ПРЕДИ отговора. Ако Resend се бави
   * повече — `after()` по-горе го довършва, а човекът не чака.
   */
  await Promise.race([notify, new Promise<void>((r) => setTimeout(r, 2500))]);

  /**
   * Връща се ИДЕНТИФИКАТОРЪТ на агента, не подписан адрес — и това е
   * съзнателна размяна, направена на 03.09.2026.
   *
   * Подписаният адрес се вади с `ELEVENLABS_API_KEY`, а той връщаше 401:
   * ключът във Vercel е остарял и бутонът просто не отваряше разговор.
   * Агентът обаче е публичен (`enable_auth: false`) и вече носи собствената
   * си ограда — allowlist за promarketing.pw със задължителна заглавка
   * `Origin`. Тоест идентификаторът, видим в кода на страницата, е безполезен
   * от чужд домейн, а разговорът тръгва без нито един ключ по веригата.
   *
   * Ако някой ден authentication бъде включена от страната на ElevenLabs,
   * тук отново трябва подписан адрес — и жив API ключ.
   */
  return NextResponse.json({
    ok: true,
    agent_id: agentId,
    /** Може ли Коста да набере човека, ако микрофонът не тръгне. */
    callback: isOutboundConfigured(),
    /**
     * Таймерът за браузъра. Той е ИСТИНСКОТО спиране: ElevenLabs таксува
     * свързаното време, а единственият, който може да затвори линията, е
     * страницата, която я е отворила. Промптът само прави края красив.
     *
     * `seconds` е остатъкът на този човек, а не таванът — на втория му
     * разговор остават по-малко минути и той трябва да ги знае.
     */
    limit: {
      seconds: seat.seconds,
      warn_at: seat.warnAt,
      used_seconds: seat.usage.usedSeconds,
    },
    // Имената съвпадат с плейсхолдърите в промпта на агента. Смениш ли ги
    // тук, агентът започва да казва „{{ime}}" на глас.
    variables: {
      ime: d.name,
      imeil: d.email,
      telefon: d.phone,
      deynost: d.business ?? "",
      // За агента рекламният лендинг е пак „сайтът": полетата са попълнени
      // по същия начин и промптът разпознава само „sait". Каналът за
      // отчетите живее в CRM-а (source_ref), не тук.
      kanal: "sait",
      /**
       * Колко минути има този разговор — агентът го казва в началото и по
       * него преценява кога да започне да приключва. Низ, защото
       * динамичните променливи на ElevenLabs се заместват като текст.
       */
      minuti: String(minutes),
      /**
       * Ключът на реда в тефтера. Пътува с разговора и се връща в post-call
       * webhook-а, така че изговорените минути се залепят за точния човек
       * без никакво гадаене по имейл.
       *
       * Ако някой ден `zapishi_chas` получи поле `sesia`, същият ключ прави
       * и записания час неподправяем — сървърът взима имейла от тефтера,
       * вместо от това, което агентът е бил убеден да напише.
       */
      sesia: seat.sessionKey,
    },
  });
}
