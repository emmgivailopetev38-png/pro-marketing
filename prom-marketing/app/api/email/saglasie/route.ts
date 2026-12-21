import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { verifyConsentToken } from "@/lib/email/unsubscribe-token";

export const dynamic = "force-dynamic";

/**
 * „Да, пращай ми“ — съгласието за седмичните писма на 🎓 програмата (11.12.2026).
 *
 * Хората от формите за програмата са поискали разговор, не бюлетин. Седмичните
 * писма (PROGRAMA_WARM) тръгват само след изрично „да“ (ЗЕС чл. 261, GDPR) —
 * линкът е в долната част на 🎓 писмата до хора без съгласие (sequence-layout.ts,
 * `ctx.consentUrl`).
 *
 * GET показва страница с бутон, POST записва. Разделени са по същата причина като
 * отписването: Gmail и Outlook отварят линковете предварително, за да ги проверят —
 * GET, който записва, би дал „съгласие“ без човек.
 *
 * Съгласието е бележка в картона (`metadata.marketing_consent=true`, created_by
 * „saglasie“) — вижда се в историята кога е дадено; двигателят го чете оттам
 * (sequence-data.ts → loadConsents).
 */

function page(title: string, body: string, form?: { id: string; token: string }): Response {
  const html = `<!doctype html><html lang="bg"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} · Ивайло Петев</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f7f5;
       font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d2320;padding:24px}
  .card{background:#fff;border-radius:14px;padding:34px;max-width:460px;box-shadow:0 4px 24px rgba(13,34,25,.08)}
  h1{font-size:21px;margin:0 0 12px}
  p{line-height:1.65;color:#31413a;margin:0 0 14px}
  button{background:#0b6b4a;color:#fff;border:0;padding:13px 26px;border-radius:7px;
         font-size:15px;font-weight:600;cursor:pointer;font-family:inherit}
  small{color:#5b6a63;line-height:1.5;display:block;margin-top:16px}
</style></head><body><div class="card"><h1>${title}</h1>${body}${
    form
      ? `<form method="post"><input type="hidden" name="c" value="${form.id}"><input type="hidden" name="t" value="${form.token}"><button type="submit">Да, пращай ми</button></form>
         <small>По едно писмо седмично: истории, уроци с AI и какво правят хората в програмата. Отписваш се с един клик от всяко писмо.</small>`
      : ""
  }</div></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}

const INVALID = () => page("Линкът не е валиден", "<p>Отговори на имейла с „да“ и ще те добавя на ръка.</p>");

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("c") ?? "";
  const token = url.searchParams.get("t") ?? "";
  if (!verifyConsentToken(id, token)) return INVALID();
  return page(
    "Да ти пращам ли седмичните писма?",
    `<p>Веднъж седмично ти пиша по нещо полезно за AI, продажбите и маркетинга, с истински примери от хората в програмата.</p>`,
    { id, token }
  );
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const form = await request.formData().catch(() => null);
  const id = url.searchParams.get("c") || String(form?.get("c") ?? "");
  const token = url.searchParams.get("t") || String(form?.get("t") ?? "");
  if (!verifyConsentToken(id, token)) {
    return NextResponse.json({ error: "invalid_token" }, { status: 403 });
  }

  const supabase = createServiceClient();
  // Веднъж: второ натискане не прави втора бележка.
  const { data: already } = await supabase
    .from("contact_activities")
    .select("id")
    .eq("contact_id", id)
    .eq("metadata->>marketing_consent", "true")
    .limit(1);
  if (!already || already.length === 0) {
    const { error } = await supabase.from("contact_activities").insert({
      contact_id: id,
      activity_type: "note",
      title: "Даде съгласие за седмичните писма (🎓)",
      body: "Натисна „Да, пращай ми“ в писмо от поредицата. Седмичните писма на програмата тръгват; отписва се от всяко писмо.",
      metadata: { marketing_consent: true, consent_source: "email_link", consent_at: new Date().toISOString() },
      created_by: "saglasie",
    });
    if (error) {
      return page("Нещо не се записа", "<p>Опитай пак след минута или просто отговори на имейла с „да“.</p>");
    }
  }

  return page(
    "Готово, добавих те",
    `<p>Следващото писмо идва до седмица.</p>
     <p>Ако някое не ти е полезно, отписваш се с един клик най-долу.</p>
     <p style="margin-top:20px;color:#4a5651">Ивайло Петев</p>`
  );
}
