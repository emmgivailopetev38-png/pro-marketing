/**
 * POST /api/kampania/liid — заявката от въпросника на страницата на кампанията (02.01.2027).
 *
 * Страницата е на маркетинг екипа, на друг адрес; вика ни през PMKalendar.liid(...) от
 * public/vgradi/kalendar.js. Затова CORS е отворен: входът е публична форма, пазят го скритото
 * поле и лекият таван на заявките, както /api/lead.
 *
 * Пътят е като на /api/lead:
 *   - картон по телефона (всички формати), после по имейла; нов → stage „lead“, source „kampania“;
 *     познат → остава, само празните полета се допълват;
 *   - активност `website_form` (metadata.form_id = kampania-vaprosnik) с отговорите и откъде е;
 *     metadata.message започва с KAMPANIA_LIID, за да не звъни Ели (lib/leads/zvani-chovek.ts);
 *   - след отговора: ротацията към сетъра без 50/50 (Ивайло: „да може да им звъни селс екипът
 *     веднага“) → „Звънене“ → „🆕 Нови“; познат картон, който вече не е там, се връща като
 *     „🔁 Пак остави данни“ по relead-rules.ts; писмото до екипа; Telegram до Ивайло.
 * Без събитие към Meta: пикселът на страницата е на маркетинг екипа и го брои той.
 * `test: true` (пробна заявка) минава проверките и не записва нищо.
 */
import { NextResponse, after } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { phoneVariants } from "@/lib/contacts/repository";
import { clientIp } from "@/lib/uebinar/capi";
import { routeNewLead } from "@/lib/team/routing";
import { notifyTeamNewLead } from "@/lib/team/notify";
import { giveToTeam } from "@/lib/team/assign";
import { ivailoClaimFor } from "@/lib/team/ivailo";
import { reLeadVerdict } from "@/lib/team/relead-rules";
import { sendTelegram } from "@/lib/notifications/telegram";
import { denSofia } from "@/lib/puls/rules";
import { escapeHtml } from "@/lib/text/escape";
import {
  KAMPANIA_FORM_ID,
  KAMPANIA_IME,
  KAMPANIA_IZVOR,
  kampaniaLiidBody,
  kampaniaLiidEtiket,
  kampaniaLiidOt,
  kampaniaOtgovoriTekst,
  kampaniaSaobshtenie,
  kampaniaTelegramRed,
} from "@/lib/leads/kampania-liid";

export const dynamic = "force-dynamic";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
};

const otgovor = (telo: Record<string, unknown>, status = 200) => NextResponse.json(telo, { status, headers: CORS });

const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse/i;
const ATTEMPT_TYPES = ["call", "meeting", "viber_sent"];
/** Най-много толкова знака от тялото на заявката: въпросникът е шест къси полета. */
const MAX_TYALO = 20_000;

/* Лек таван в паметта на инстанцията: до 30 заявки за 10 минути от един IP. По-висок от /api/lead:
   хората идват от реклама през мобилна мрежа, където много телефони излизат с един адрес, а
   отказана заявка тук е изгубен лийд (скриптът не повтаря при 4xx). */
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, number[]>();
function limited(ip: string, now = Date.now()): boolean {
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(request: Request) {
  const tyalo = await request.text().catch(() => "");
  let raw: unknown = null;
  if (tyalo.length <= MAX_TYALO) {
    try {
      raw = JSON.parse(tyalo);
    } catch {
      raw = null;
    }
  }
  const r = kampaniaLiidOt(raw);
  if (!r.ok) return otgovor({ ok: false, error: r.greshka }, 400);
  const l = r.liid;
  if (l.robot || BOT_UA.test(request.headers.get("user-agent") ?? "")) return otgovor({ ok: true });

  const ip = clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip"));
  if (limited(ip ?? "unknown")) return otgovor({ ok: false, error: "Твърде много заявки. Опитай пак след няколко минути." }, 429);

  // Пробната заявка стига дотук: данните са верни и адресът отговаря. Нищо не се записва.
  if (l.test) return otgovor({ ok: true, test: true });

  const etiket = kampaniaLiidEtiket(l);
  const body = kampaniaLiidBody(l);
  const sb = createServiceClient();

  // Един човек = един картон: по всички формати на телефона (най-старият), после по имейла.
  type Existing = {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    company: string | null;
    stage: string | null;
    owner_id: string | null;
    created_at: string | null;
  };
  const COLS = "id, full_name, email, phone, company, stage, owner_id, created_at";
  const NE_STANA = { ok: false, error: "Не успяхме да запишем заявката. Опитай пак след малко." };
  /** Картонът на човека: по телефона, после по имейла. greshka = някое четене падна и не знаем дали го има. */
  const nameri = async (): Promise<{ kontakt: Existing | null; greshka: boolean }> => {
    const { data: found, error: findErr } = await sb
      .from("contacts")
      .select(COLS)
      .in("phone", phoneVariants(l.telefon))
      .order("created_at", { ascending: true })
      .limit(1);
    if (findErr) {
      console.error("[api/kampania/liid] contact find", findErr.message);
      return { kontakt: null, greshka: true };
    }
    const poTelefon = ((found ?? []) as Existing[])[0] ?? null;
    if (poTelefon || !l.imeil) return { kontakt: poTelefon, greshka: false };
    const { data: poImeil, error: imeilErr } = await sb.from("contacts").select(COLS).eq("email", l.imeil).order("created_at", { ascending: true }).limit(1);
    if (imeilErr) {
      console.error("[api/kampania/liid] contact find by email", imeilErr.message);
      return { kontakt: null, greshka: true };
    }
    return { kontakt: ((poImeil ?? []) as Existing[])[0] ?? null, greshka: false };
  };

  // Без тези четения не знаем дали човекът го има: по-добре грешка, отколкото втори картон.
  const parvo = await nameri();
  if (parvo.greshka) return otgovor(NE_STANA, 500);
  let existing = parvo.kontakt;

  let contactId: string = existing?.id ?? "";
  if (!existing) {
    const osnova = { full_name: l.ime, phone: l.telefon, company: l.firma, stage: "lead", source: KAMPANIA_IZVOR, notes: KAMPANIA_IME };
    const { data: created, error } = await sb
      .from("contacts")
      .insert({ ...osnova, email: l.imeil })
      .select("id")
      .single();
    contactId = (created as { id: string } | null)?.id ?? "";
    if (!contactId) {
      // Вмъкването падна. Най-честата причина: друга заявка за същия човек е минала току-що
      // (двоен клик) и имейлът вече е зает. Търсим пак, преди да правим картон без имейл.
      const pak = await nameri();
      if (pak.greshka) return otgovor(NE_STANA, 500);
      if (pak.kontakt) {
        existing = pak.kontakt;
        contactId = existing.id;
      } else if (l.imeil) {
        // Имейлът е на картон, който не намираме с точното изписване: новият се прави без него (остава в активността).
        const retry = await sb.from("contacts").insert(osnova).select("id").single();
        contactId = (retry.data as { id: string } | null)?.id ?? "";
        if (!contactId) console.error("[api/kampania/liid] contact insert", error?.message, retry.error?.message);
      }
    }
    if (!contactId) {
      console.error("[api/kampania/liid] contact insert", error?.message);
      return otgovor(NE_STANA, 500);
    }
  }

  if (existing) {
    // Само празните полета се допълват; имейлът е уникален — сблъсък не спира заявката.
    const patch: { full_name?: string; email?: string; phone?: string; company?: string } = {};
    if (!existing.full_name?.trim()) patch.full_name = l.ime;
    if (!existing.phone?.trim()) patch.phone = l.telefon;
    if (!existing.email?.trim() && l.imeil) patch.email = l.imeil;
    if (!existing.company?.trim() && l.firma) patch.company = l.firma;
    if (Object.keys(patch).length) {
      const { error: pErr } = await sb.from("contacts").update(patch).eq("id", contactId);
      if (pErr && patch.email) {
        console.error("[api/kampania/liid] contact patch", pErr.message);
        const ostanalo = { ...patch };
        delete ostanalo.email;
        if (Object.keys(ostanalo).length) await sb.from("contacts").update(ostanalo).eq("id", contactId);
      }
    }
    // Двойно натиснат бутон / презаредена страница: същият въпросник до 10 минути не се записва втори път.
    const { data: recent } = await sb
      .from("contact_activities")
      .select("id")
      .eq("contact_id", contactId)
      .eq("activity_type", "website_form")
      .eq("metadata->>form_id", KAMPANIA_FORM_ID)
      .gte("occurred_at", new Date(Date.now() - WINDOW_MS).toISOString())
      .limit(1);
    if (recent?.length) return otgovor({ ok: true, already: true });
  }

  const metadata: Record<string, unknown> = {
    form_id: KAMPANIA_FORM_ID,
    kanal: KAMPANIA_IZVOR,
    page: l.sleda.stranica ?? null,
    message: kampaniaSaobshtenie(l),
    full_name: l.ime,
    email: l.imeil,
    phone: l.telefon,
    company: l.firma,
    otgovori: l.otgovori,
    kampania: l.sleda,
    utm_source: l.sleda.utm.utm_source ?? null,
    utm_medium: l.sleda.utm.utm_medium ?? null,
    utm_campaign: l.sleda.utm.utm_campaign ?? null,
    utm_content: l.sleda.utm.utm_content ?? null,
    utm_term: l.sleda.utm.utm_term ?? null,
  };
  const { error: actErr } = await sb.from("contact_activities").insert({
    contact_id: contactId,
    activity_type: "website_form",
    title: `📝 ${KAMPANIA_IME} · заявка за разговор`,
    body,
    created_by: "website",
    metadata,
  });
  if (actErr) console.error("[api/kampania/liid] activity insert", actErr.message);

  // Всичко странично — след отговора, за да не чака страницата на маркетинга.
  after(async () => {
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
          const g = await giveToTeam({
            contactId,
            reason: `🔁 Пак остави данни · ${KAMPANIA_IME} (${etiket}) — звънни като на нов лийд.`,
            kind: "relead",
            createdBy: "website",
            extra: { form_id: KAMPANIA_FORM_ID },
          });
          relead = g.ok;
        }
      } catch (e) {
        console.error("[api/kampania/liid] relead", e instanceof Error ? e.message : e);
      }
    }
    if (!existing || stage === "lead" || relead) {
      await notifyTeamNewLead({
        contactId,
        fullName: l.ime,
        email: l.imeil,
        phone: l.telefon,
        sourceLabel: `${KAMPANIA_IME} · ${etiket}`,
        campaignName: l.sleda.utm.utm_campaign ?? null,
        adName: l.sleda.utm.utm_content ?? null,
        offerLabel: KAMPANIA_IME,
        // Страницата е за фирми: какво от работата на екипа може да поеме AI.
        produkt: "ai_avtomatizacii",
        extra: [
          { label: "Фирма", value: l.firma },
          { label: "Отговори", value: kampaniaOtgovoriTekst(l.otgovori) || null },
          {
            label: "Кога се звъни",
            value: "Веднага. След въпросника човекът избира час в календара на същата страница: виж в картона дали вече има среща. Няма ли, звънни и го запиши.",
          },
          { label: "Картонът", value: relead ? "🔁 Има го от преди — пак остави данни. Стои най-горе в „🆕 Нови“." : null },
        ],
      }).catch(() => {});
    }

    // 2) Telegram до Ивайло (без токен — тихо не минава). Същият ключ като в notifyTeamNewLead.
    await sendTelegram(`<b>${escapeHtml(kampaniaTelegramRed(l))}</b>`, {
      buttons: [{ text: "Отвори картона", url: `${SITE}/admin/clients/${contactId}` }],
      puls: { tema: "zapitvane", vazhnost: "vazhno", dedupe_key: `liid:${contactId}:${denSofia()}` },
    }).catch(() => false);
  });

  return otgovor({ ok: true });
}
