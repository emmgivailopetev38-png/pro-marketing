import { zakachiOtLink } from "@/lib/afiliat/zakachi";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { sendEmail } from "@/lib/email/resend";
import { sendWelcomeEmail } from "@/lib/email/welcome";
import { escapeHtml } from "@/lib/email/escape";
import { safeForMail } from "@/lib/security/form-guard";
import { notifyTeamNewLead } from "@/lib/team/notify";
import { denSofia } from "@/lib/puls/rules";
import { zapishiPuls } from "@/lib/puls/zapis";
import { routeNewLead } from "@/lib/team/routing";
import { phoneVariants } from "@/lib/contacts/repository";
import { AKADEMIA_SOURCE, isAkademiaMessage } from "@/lib/team/ivailo-rules";

export const dynamic = "force-dynamic";

// Phone is the only required field — lowest-friction capture. Name/email are
// optional (richer forms still send them). Welcome email goes out only when we
// actually have an email address.
const schema = z.object({
  full_name: z.string().max(120).optional(),
  email: z.string().max(200).optional(),
  phone: z.string().min(6).max(40),
  company_activity: z.string().max(200).optional(),
  message: z.string().max(2000).optional(),
});

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.message }, { status: 400 });
  }

  const phone = parsed.data.phone.trim();
  const full_name = parsed.data.full_name?.trim() || "Уебсайт лийд";
  const emailRaw = parsed.data.email?.trim().toLowerCase() || "";
  const email = EMAIL_RE.test(emailRaw) ? emailRaw : null;
  const { company_activity, message } = parsed.data;
  const supabase = createServiceClient();
  // Академията (akademia.ivailopetev.com) праща заявките за достъп през тази
  // форма с „Академия · …“. Това е човек за менторската на Ивайло, не лийд за
  // звънене: без ротация към екипа, без писмо „нов човек за звънене“, без
  // приветствен и продажбени имейли (06.10.2026: Димитър звъня на четирима
  // от Академията и ги отбеляза „Не се интересува“).
  const akademia = isAkademiaMessage(message);

  // Dedup by email when present, else by phone (matches Meta lead behaviour).
  let existing: { id: string; full_name: string | null; phone: string | null; company: string | null } | null = null;
  if (email) {
    const { data } = await supabase
      .from("contacts")
      .select("id, full_name, phone, company")
      .eq("email", email)
      .maybeSingle();
    existing = data;
  }
  if (!existing && phone) {
    // Всички формати на същия номер (0889…, +359889…) — Академията праща „0…“,
    // Meta „+359…“; буквалното сравнение правеше втори картон (Румен Тодоров, 02.10).
    const { data: byPhone } = await supabase
      .from("contacts")
      .select("id, full_name, phone, company")
      .in("phone", phoneVariants(phone))
      .order("created_at", { ascending: true })
      .limit(1);
    existing = byPhone?.[0] ?? null;
  }

  let contactId: string;
  if (existing) {
    contactId = existing.id;
    const patch: { full_name?: string; phone?: string; company?: string } = {};
    if (!existing.full_name && full_name) patch.full_name = full_name;
    if (!existing.phone) patch.phone = phone;
    if (!existing.company && company_activity) patch.company = company_activity;
    if (Object.keys(patch).length > 0) {
      await supabase.from("contacts").update(patch).eq("id", contactId);
    }
  } else {
    const { data: created, error } = await supabase
      .from("contacts")
      .insert({
        full_name,
        email,
        phone,
        company: company_activity || null,
        stage: "lead",
        source: akademia ? AKADEMIA_SOURCE : "website_form",
        notes: message || null,
      })
      .select("id")
      .single();
    if (error || !created) {
      return NextResponse.json({ error: "Could not create contact" }, { status: 500 });
    }
    contactId = created.id;
  }

  await supabase.from("contact_activities").insert({
    contact_id: contactId,
    activity_type: "website_form",
    title: akademia ? "🎓 Заявка от Академията" : "Изпрати форма от уебсайта",
    body:
      [
        company_activity ? `Фирма/дейност: ${company_activity}` : null,
        message ? `Съобщение: ${message}` : null,
      ]
        .filter(Boolean)
        .join("\n") || null,
    created_by: "website",
    metadata: {
      full_name,
      email,
      phone,
      company_activity: company_activity || null,
      message: message || null,
    },
  });

  // Auto-welcome to the lead — only when we have an email (new contacts only).
  // Не и за Академията: писмото „ще се чуем скоро“ е за запитване към агенцията.
  if (!existing && email && !akademia) {
    await sendWelcomeEmail({
      supabase,
      contactId,
      to: email,
      fullName: safeForMail(full_name, 60, ""),
      source: "website",
    });
  }

  // Notify admin. Awaited on purpose: fire-and-forget dropped notifications,
  // because the serverless function is frozen as soon as the response returns
  // and the pending send never flushed. sendEmail never throws (it returns
  // { error }), so awaiting it cannot break the form.
  // Recipient falls back to EMAIL_REPLY_TO (the var the crons use and that is
  // known-good) instead of the old, dead Gmail address.
  const adminTo =
    (process.env.ALLOWED_ADMIN_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)[0] || process.env.EMAIL_REPLY_TO?.trim() || "";

  if (adminTo) {
    const notify = await sendEmail({
      to: adminTo,
      subject: akademia ? `🎓 Академия · ${full_name}` : `🚀 Нов lead от сайта · ${full_name}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d1221;">
<p><strong>${akademia ? "Заявка от Академията (akademia.ivailopetev.com) — за теб, не за екипа" : "Нов lead от формата на promarketing.pw"}</strong></p>
<table style="border-collapse:collapse;">
<tr><td style="padding:4px 12px 4px 0;color:#777;">Име:</td><td><strong>${escapeHtml(full_name)}</strong></td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#777;">Имейл:</td><td>${email ? `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>` : "—"}</td></tr>
<tr><td style="padding:4px 12px 4px 0;color:#777;">Телефон:</td><td><a href="tel:${escapeHtml(phone)}">${escapeHtml(phone)}</a></td></tr>
${company_activity ? `<tr><td style="padding:4px 12px 4px 0;color:#777;vertical-align:top;">Фирма/дейност:</td><td><strong>${escapeHtml(company_activity)}</strong></td></tr>` : ""}
${message ? `<tr><td style="padding:4px 12px 4px 0;color:#777;vertical-align:top;">Съобщение:</td><td>${escapeHtml(message).replace(/\n/g, "<br/>")}</td></tr>` : ""}
</table>
<p style="margin-top:18px;">📊 <a href="https://promarketing.pw/admin/clients/${contactId}">Виж в CRM-а</a></p>
</div>`,
      text: `${akademia ? "Заявка от Академията — за теб, не за екипа" : "Нов lead от promarketing.pw"}

Име: ${full_name}
Имейл: ${email || "—"}
Телефон: ${phone}${company_activity ? `\nФирма/дейност: ${company_activity}` : ""}${message ? `\n\nСъобщение:\n${message}` : ""}

CRM: https://promarketing.pw/admin/clients/${contactId}`,
    });
    if (notify.error) {
      console.error("[leads/submit] admin notification failed:", notify.error);
    }
  } else {
    console.error("[leads/submit] no admin recipient configured (ALLOWED_ADMIN_EMAILS / EMAIL_REPLY_TO)");
  }

  if (akademia) {
    // Екипът не научава за Академията (notifyTeamNewLead е долу), Ивайло — да.
    await zapishiPuls({
      tema: "zapitvane",
      vazhnost: "vazhno",
      zaglavie: `🎓 Заявка от Академията: ${full_name}`.slice(0, 200),
      tekst: [`📞 ${phone}`, company_activity, message].filter(Boolean).join("\n").slice(0, 2000),
      url: `/admin/clients/${contactId}`,
      dedupe_key: `liid:${contactId}:${denSofia()}`,
    });
    return NextResponse.json({ ok: true });
  }

  // Дошъл ли е през линк на афилиейт (/r/<код>). Без бисквитка излиза веднага, никога не хвърля.
  await zakachiOtLink(contactId);

  // Екипът, който звъни на лийдовете — с линк към опашката за звънене.
  // Първо ротацията (Димитър, Елена, Димитър…) — писмото отива само при него.
  await routeNewLead(contactId).catch(() => null);
  await notifyTeamNewLead({
    contactId,
    fullName: full_name,
    email: email || null,
    phone,
    sourceLabel: "Формата на сайта",
    produkt: "ai_avtomatizacii",
    extra: [
      { label: "Фирма / дейност", value: company_activity },
      { label: "Съобщение", value: message },
    ],
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
