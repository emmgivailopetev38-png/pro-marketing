/**
 * POST /api/lead — директната фуния от рекламата (03.12.2026):
 * формите на /konsultacia (име + имейл + телефон) и /programa (6 въпроса + име + имейл + телефон).
 *
 * Пътят е като /api/leads/obuchenie-az:
 *   - картон по телефона (всички формати); нов → stage „lead“, source „konsultacia“/„programa“;
 *     познат → остава, само празните полета се допълват;
 *   - активност `website_form` (metadata.form_id = sait-konsultacia / sait-programa) с отговорите;
 *   - след отговора: ротацията към сетъра (без 50/50 — лийдът от тази фуния е за екипа,
 *     виж lib/team/routing.ts) → картата излиза в „Звънене“ → „🆕 Нови“ (lib/team/queue.ts
 *     не филтрира по източник: стига stage „lead“, телефон и без опит за обаждане);
 *     познат картон, който вече НЕ е в „🆕 Нови“, се връща там като „🔁 Пак остави данни“
 *     по правилата на relead-rules.ts; писмото „нов човек за звънене“; Telegram до Ивайло;
 *   - Meta: стандартното събитие Lead и от сървъра (Conversions API) със СЪЩИЯ event_id,
 *     който браузърът праща с fbq('track','Lead') — Meta го брои веднъж.
 * Защита: скрито поле + лек таван на заявките от един IP.
 */
import { zakachiOtLink } from "@/lib/afiliat/zakachi";
import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { phoneVariants } from "@/lib/contacts/repository";
import { normalizeBgPhone } from "@/lib/leads/obuchenie-az";
import { sendCapiEvent } from "@/lib/meta/conversions-api";
import { UEBINAR_PIXEL_ID } from "@/lib/uebinar/domen";
import { izvorNaLead } from "@/lib/leads/direktna-izvor";
import { clientIp, cookieValue, fbcFor, safeEventId, splitName } from "@/lib/uebinar/capi";
import { routeNewLead } from "@/lib/team/routing";
import { notifyTeamNewLead } from "@/lib/team/notify";
import { giveToTeam } from "@/lib/team/assign";
import { ivailoClaimFor } from "@/lib/team/ivailo";
import { reLeadVerdict } from "@/lib/team/relead-rules";
import { sendTelegram } from "@/lib/notifications/telegram";
import { denSofia } from "@/lib/puls/rules";
import { escapeHtml } from "@/lib/text/escape";
import { PROGRAMA } from "@/lib/site/programa";
import { emailKeyFromParam, nurtureV2 } from "@/lib/email/nurture-rules";
import { sendProgramaFirstNow } from "@/lib/email/lead-sequence";
import {
  FORM_ID,
  IME,
  IMEIL_RE,
  PAGE,
  SOURCE,
  chistiOtgovori,
  isStranica,
  leadBody,
  telegramRed,
  type Stranica,
} from "@/lib/leads/direktna-funia";

export const dynamic = "force-dynamic";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
const utm = z.string().trim().max(200).optional();

const schema = z.object({
  stranica: z.string(),
  ime: z.string().trim().min(2).max(80),
  /** задължителен от 07.12.2026 (Ивайло: „име, имейл и телефон“) */
  imeil: z.string().trim().toLowerCase().max(200).regex(IMEIL_RE),
  telefon: z.string().trim().min(6).max(40),
  otgovori: z.record(z.string(), z.string().max(3000)).optional(),
  event_id: z.string().trim().max(100).optional(),
  utm_source: utm,
  utm_medium: utm,
  utm_campaign: utm,
  utm_content: utm,
  utm_term: utm,
  fbclid: z.string().trim().max(500).optional(),
  /** ключът на писмото от ?v= (11.12.2026) — кое писмо доведе заявката; невалиден → пропуска се, не чупи формата */
  v: z.string().trim().max(200).optional(),
  /** honeypot — човек не го вижда и не го попълва */
  website: z.string().max(200).optional(),
});

const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse/i;
const ATTEMPT_TYPES = ["call", "meeting", "viber_sent"];

/* Лек таван в паметта на инстанцията: до 5 заявки за 10 минути от един IP. */
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();
function limited(ip: string, now = Date.now()): boolean {
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

function vaprosiZa(stranica: Stranica) {
  return stranica === "programa" ? PROGRAMA.questions : [];
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isStranica(parsed.data.stranica)) {
    return NextResponse.json({ ok: false, error: "Провери името, имейла и телефона." }, { status: 400 });
  }
  const d = parsed.data;
  const stranica = d.stranica as Stranica;
  if (d.website || BOT_UA.test(request.headers.get("user-agent") ?? "")) return NextResponse.json({ ok: true });

  const ip = clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip"));
  if (limited(ip ?? "unknown")) {
    return NextResponse.json({ ok: false, error: "Твърде много заявки. Опитай пак след няколко минути." }, { status: 429 });
  }

  const telefon = normalizeBgPhone(d.telefon);
  if (!telefon) {
    return NextResponse.json({ ok: false, error: "Телефонът не изглежда верен — напиши го като 0888 123 456." }, { status: 400 });
  }
  const ime = d.ime;
  const imeil = d.imeil;
  const vaprosi = vaprosiZa(stranica);
  const otgovori = chistiOtgovori(vaprosi, d.otgovori);
  // Истинската страница: /konsultacia е на ivailopetev.com от 07.12.2026 (preview и без referer — подразбирането).
  const izvor = izvorNaLead(stranica, request.headers.get("referer"), SITE);
  const body = leadBody(stranica, { ime, telefon, imeil }, vaprosi, otgovori, izvor.etiket);
  const formId = FORM_ID[stranica];

  const sb = createServiceClient();

  // Един човек = един картон: по всички формати на телефона, най-старият.
  // Първо по телефона (всички формати, най-старият), после по имейла — един човек = един картон.
  type Existing = { id: string; full_name: string | null; email: string | null; phone: string | null; stage: string | null; owner_id: string | null; created_at: string | null };
  const COLS = "id, full_name, email, phone, stage, owner_id, created_at";
  const { data: found } = await sb
    .from("contacts")
    .select(COLS)
    .in("phone", phoneVariants(telefon))
    .order("created_at", { ascending: true })
    .limit(1);
  let existing = ((found ?? []) as Existing[])[0] ?? null;
  if (!existing) {
    const { data: poImeil } = await sb.from("contacts").select(COLS).eq("email", imeil).order("created_at", { ascending: true }).limit(1);
    existing = ((poImeil ?? []) as Existing[])[0] ?? null;
  }

  let contactId: string;
  if (existing) {
    contactId = existing.id;
    // Само празните полета се допълват; имейлът е уникален — сблъсък не спира заявката.
    const patch: { full_name?: string; email?: string; phone?: string } = {};
    if (!existing.full_name?.trim()) patch.full_name = ime;
    if (!existing.phone?.trim()) patch.phone = telefon;
    if (!existing.email?.trim()) patch.email = imeil;
    if (Object.keys(patch).length) {
      const { error: pErr } = await sb.from("contacts").update(patch).eq("id", contactId);
      if (pErr && patch.email) {
        console.error("[api/lead] contact patch", pErr.message);
        const ostanalo = { ...patch };
        delete ostanalo.email;
        if (Object.keys(ostanalo).length) await sb.from("contacts").update(ostanalo).eq("id", contactId);
      }
    }
    // Двойно натиснат бутон / презаредена страница: същата форма до 10 минути не се записва втори път.
    const { data: recent } = await sb
      .from("contact_activities")
      .select("id")
      .eq("contact_id", contactId)
      .eq("activity_type", "website_form")
      .eq("metadata->>form_id", formId)
      .gte("occurred_at", new Date(Date.now() - WINDOW_MS).toISOString())
      .limit(1);
    if (recent?.length) return NextResponse.json({ ok: true, already: true });
  } else {
    const { data: created, error } = await sb
      .from("contacts")
      .insert({ full_name: ime, phone: telefon, email: imeil, stage: "lead", source: SOURCE[stranica], notes: IME[stranica] })
      .select("id")
      .single();
    let nov = created as { id: string } | null;
    // Имейлът е уникален: ако вече е на друг картон, новият се прави без него (имейлът остава в активността).
    if (error && !nov) {
      const retry = await sb
        .from("contacts")
        .insert({ full_name: ime, phone: telefon, stage: "lead", source: SOURCE[stranica], notes: IME[stranica] })
        .select("id")
        .single();
      nov = retry.data as { id: string } | null;
      if (!nov) console.error("[api/lead] contact insert", error.message, retry.error?.message);
    }
    if (!nov) {
      console.error("[api/lead] contact insert", error?.message);
      return NextResponse.json({ ok: false, error: "Не успяхме да запишем заявката. Опитай пак след малко." }, { status: 500 });
    }
    contactId = nov.id;
  }

  const eventId = safeEventId(d.event_id) ?? `lead-${stranica}-${contactId}-${Date.now()}`;
  const utmMap = {
    utm_source: d.utm_source ?? null,
    utm_medium: d.utm_medium ?? null,
    utm_campaign: d.utm_campaign ?? null,
    utm_content: d.utm_content ?? null,
    utm_term: d.utm_term ?? null,
  };
  const metadata: Record<string, unknown> = {
    form_id: formId,
    kanal: SOURCE[stranica],
    page: PAGE[stranica],
    full_name: ime,
    email: imeil,
    phone: telefon,
    otgovori,
    ...utmMap,
    fbclid: d.fbclid ?? null,
    event_id: eventId,
    // Кое писмо от поредиците доведе заявката (bookingLink → /konsultacia?v=<ключ>).
    v: emailKeyFromParam(d.v),
  };
  const { data: act, error: actErr } = await sb
    .from("contact_activities")
    .insert({
      contact_id: contactId,
      activity_type: "website_form",
      title: stranica === "konsultacia" ? "📞 Безплатна консултация · заявка от рекламата" : "📝 Програмата „Пари с AI“ · кандидатура",
      body,
      created_by: "website",
      metadata,
    })
    .select("id")
    .single();
  if (actErr) console.error("[api/lead] activity insert", actErr.message);
  const activityId = (act as { id: string } | null)?.id ?? null;

  // Дошъл ли е през линк на афилиейт (/r/<код>). Без бисквитка излиза веднага, никога не хвърля.
  await zakachiOtLink(contactId);

  const cookie = request.headers.get("cookie");
  const userAgent = request.headers.get("user-agent");
  const sourceUrl = izvor.url;

  // Всичко странично — след отговора, за да не чака човекът.
  after(async () => {
    // 0) 🎓 Първото писмо (g1) веднага — само при NURTURE_V2=on. Идемпотентно по ключа,
    //    спират го клиент / отписан / дубликат (lib/email/lead-sequence.ts). Не чака нищо друго.
    if (nurtureV2()) {
      await sendProgramaFirstNow(sb, contactId).catch((e) => {
        console.error("[api/lead] g1", e instanceof Error ? e.message : e);
      });
    }

    // 1) Към екипа: само нов човек или такъв, който още може да е „нов“ (не клиент, не в тръбата).
    const stage = existing?.stage ?? "lead";
    let relead = false;
    if (!existing || stage === "lead") await routeNewLead(contactId, { split: false }).catch(() => null);
    if (existing) {
      try {
        const { count } = await sb
          .from("contact_activities")
          .select("id", { count: "exact", head: true })
          .eq("contact_id", contactId)
          .in("activity_type", ATTEMPT_TYPES);
        const now = new Date();
        const claim = await ivailoClaimFor(contactId, { now });
        const verdict = reLeadVerdict({
          stage: existing.stage,
          ownerId: existing.owner_id,
          createdAt: existing.created_at,
          hasPhone: true,
          attempts: count ?? 0,
          ivailo: !!claim && claim.why !== "taken",
          taken: claim?.why === "taken",
          now,
        });
        if (verdict.give) {
          const r = await giveToTeam({
            contactId,
            reason: `🔁 Пак остави данни · ${IME[stranica]} (${PAGE[stranica]}) — звънни като на нов лийд.`,
            kind: "relead",
            createdBy: "website",
            extra: { form_id: formId },
          });
          relead = r.ok;
        }
      } catch (e) {
        console.error("[api/lead] relead", e instanceof Error ? e.message : e);
      }
    }
    if (!existing || stage === "lead" || relead) {
      await notifyTeamNewLead({
        contactId,
        fullName: ime,
        email: imeil,
        phone: telefon,
        sourceLabel: `${IME[stranica]} · ${izvor.etiket}`,
        campaignName: d.utm_campaign ?? null,
        adName: d.utm_content ?? null,
        offerLabel: IME[stranica],
        // И двете страници са програмата „Пари с AI“ (lib/leads/produkt.ts).
        produkt: "programa",
        extra: [
          { label: "Отговори", value: Object.keys(otgovori).length ? body.split("\n").slice(3).join("\n") : null },
          {
            label: "Кога се звъни",
            value:
              stranica === "konsultacia"
                ? "Същия или следващия работен ден — така пише на страницата."
                : "След въпросите човекът си избира час при клоузъра. Ако не си е записал — звънни същия или следващия работен ден.",
          },
          { label: "Картонът", value: relead ? "🔁 Има го от преди — пак остави данни. Стои най-горе в „🆕 Нови“." : null },
        ],
      }).catch(() => {});
    }

    // 2) Telegram до Ивайло (готовата sendTelegram; без токен — тихо не минава).
    await sendTelegram(`<b>${escapeHtml(telegramRed(stranica, ime, telefon))}</b>`, {
      buttons: [{ text: "Отвори картона", url: `${SITE}/admin/clients/${contactId}` }],
      // Същият ключ като в notifyTeamNewLead — едно събитие на човек на ден.
      puls: { tema: "zapitvane", vazhnost: "vazhno", dedupe_key: `liid:${contactId}:${denSofia()}` },
    }).catch(() => false);

    // 3) Meta Lead от сървъра — същият event_id като fbq('track','Lead') в браузъра.
    // Към УЕБИНАРНИЯ пиксел (29198929629764170): рекламата „Консултация“ оптимизира по
    // него и браузърът на тези страници зарежда него (MetaPixel → DIREKTNA_PATHS).
    const capiToken = process.env.META_UEBINAR_CAPI_TOKEN || process.env.META_CAPI_TOKEN;
    if (capiToken) {
      const { firstName, lastName } = splitName(ime);
      const r = await sendCapiEvent({
        event_name: "Lead",
        event_id: eventId,
        event_source_url: sourceUrl,
        action_source: "website",
        user_data: {
          phone: telefon,
          email: imeil,
          firstName,
          lastName,
          country: "bg",
          external_id: contactId,
          client_ip: ip,
          client_user_agent: userAgent,
          fbp: cookieValue(cookie, "_fbp"),
          fbc: fbcFor(cookie, d.fbclid),
        },
        custom_data: { content_name: SOURCE[stranica], content_category: "direktna_funia" },
      }, { pixelId: UEBINAR_PIXEL_ID, token: capiToken });
      if (!r.ok) console.error("[api/lead] capi", r.error);
      if (activityId) {
        await sb
          .from("contact_activities")
          .update({ metadata: { ...metadata, capi: r.ok ? "ok" : `грешка: ${(r.error ?? "").slice(0, 200)}` } })
          .eq("id", activityId);
      }
    }
  });

  return NextResponse.json({ ok: true });
}
