import { NextResponse } from "next/server";
import { runLeadSequence } from "@/lib/email/lead-sequence";
import { runWarmSequence } from "@/lib/email/warm-sequence";
import { TRACK_LABEL } from "@/lib/email/warm-steps";
import { AUDIENCE_LABEL, FLOW_LABEL } from "@/lib/email/nurture-rules";
import { consistencySummary, runCrmConsistency } from "@/lib/crm/consistency";
import { pochistiVaprosi } from "@/lib/afiliat/pomoshtnik/zapis";
import { createServiceClient } from "@/lib/supabase/service";
import { syncAllSources } from "@/lib/leads/import";
import { sendEmail } from "@/lib/email/resend";
import { buildDailyCrmReport } from "@/lib/email/daily-crm-report";
import { denSofia } from "@/lib/puls/rules";
import { zapishiPuls } from "@/lib/puls/zapis";
import { loadDashboard } from "@/lib/team/dashboard";
import { engagementSummary, loadEngagement } from "@/lib/crm/email-replies";

export const dynamic = "force-dynamic";
// 300 сек като /api/cron/uebinar (11.12.2026): с v2 писмата са до ~2×40 на сутрин, по ~1 сек всяко.
export const maxDuration = 300;

type SeqOut = Awaited<ReturnType<typeof runLeadSequence>> | { error: string };
type WarmOut = Awaited<ReturnType<typeof runWarmSequence>> | { error: string };

/**
 * Какво свършиха двете поредици в този такт — кратък блок под сутрешния отчет.
 * В пробен режим (без WARM_SEQUENCE_ENABLED=true) показва кого БИ докоснал
 * топлият кръг, за да се види обхватът преди първото писмо.
 */
function automationSummary(sequence: SeqOut, warm: WarmOut): { html: string; text: string } {
  // 11.12.2026 (имейл маркетинг v2): броят по аудитория (🏢 / 🎓) и по поток —
  // за да се вижда коя машина работи, а не само общото число.
  const cold =
    "error" in sequence
      ? `Студената поредица: грешка — ${sequence.error}`
      : `Студената поредица: ${sequence.sent} изпратени (🏢 ${sequence.byAudience.ai_avtomatizacii} · 🎓 ${sequence.byAudience.programa}) · ${sequence.checked} проверени · v2 ${sequence.v2 ? "ВКЛ" : "изкл"}`;

  let warmLine: string;
  let warmList: string[] = [];
  let warmCounts = "";
  if ("error" in warm) {
    warmLine = `Топлият кръг: грешка — ${warm.error}`;
  } else if (warm.mode === "off") {
    warmLine = "Топлият кръг: изключен (WARM_SEQUENCE_ENABLED=false)";
  } else {
    const label = warm.mode === "dry" ? "ПРОБЕН режим — би пратил" : "изпратени";
    warmLine = `Топлият кръг: ${label} ${warm.details.length} писма · ${warm.checked} проверени`;
    // По аудитория → поток: „🏢 път. Не вдигна 4 · 🏢 общ кръг 12 · 🎓 9 думи 3“.
    const counts = new Map<string, number>();
    for (const d of warm.details) {
      const k = `${AUDIENCE_LABEL[d.audience]} ${d.flow === "pateka" ? `пътека „${TRACK_LABEL[d.track]}“` : FLOW_LABEL[d.flow]}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    warmCounts = [...counts.entries()].map(([k, n]) => `${k}: ${n}`).join(" · ");
    warmList = warm.details
      .slice(0, 25)
      .map((d) => `${AUDIENCE_LABEL[d.audience]} ${d.name ?? d.contact_id} · ${TRACK_LABEL[d.track]} · ${d.step}`);
  }

  const html = `<div style="font-family:Arial,sans-serif;font-size:13px;line-height:1.6;color:#0d1221;max-width:680px;background:#f5f7fa;border-radius:8px;padding:14px 18px;margin-top:12px">
    <h2 style="margin:0 0 6px;font-size:15px;color:#0066cc">✉️ Автоматичните писма тази сутрин</h2>
    <p style="margin:0 0 4px">${cold}</p>
    <p style="margin:0">${warmLine}</p>
    ${warmCounts ? `<p style="margin:4px 0 0;color:#444">${warmCounts}</p>` : ""}
    ${warmList.length ? `<ul style="margin:6px 0 0;padding-left:20px;color:#444">${warmList.map((l) => `<li>${l}</li>`).join("")}</ul>` : ""}
  </div>`;
  const text = `\n\n✉️ АВТОМАТИЧНИТЕ ПИСМА ТАЗИ СУТРИН\n${cold}\n${warmLine}${warmCounts ? `\n${warmCounts}` : ""}${warmList.length ? `\n${warmList.map((l) => `  ${l}`).join("\n")}` : ""}\n`;
  return { html, text };
}

/** Вчерашните числа за Пулс; null = таблото не се зареди, обзорът излиза без тях. */
async function chislaVchera(): Promise<{ liidove: number; nabirania: number; zapisani: number } | null> {
  try {
    const d = await loadDashboard({ viewer: { kind: "owner" }, p: "vchera" });
    const n = (k: string) => d.kpi.find((x) => x.key === k)?.value ?? 0;
    return { liidove: n("liidove"), nabirania: n("nabirania"), zapisani: n("zapisani") };
  } catch {
    return null;
  }
}

/**
 * Vercel Cron: GET /api/cron/daily-lead-summary
 *
 * Triggered daily at 05:00 UTC (≈ 8 AM Sofia summer / 7 AM winter).
 *
 * What it does:
 *   1. Pulls fresh Meta leads from configured Google Sheets
 *   2. Builds a full CRM morning report:
 *      - Yesterday's activities per type
 *      - Today's follow-ups / meetings
 *      - 7-day offer follow-up reminders (auto-logs a note on each contact)
 *      - Overdue follow-ups
 *      - Pipeline snapshot
 *   3. Emails the report to emmgivailopetev38@gmail.com (via EMAIL_REPLY_TO env)
 *   4. Дава един такт на продажбената поредица към новите лийдове
 *      (`runLeadSequence`) — тук е, защото Hobby дава само 2 крона.
 *   5. Дава един такт и на топлия кръг (`runWarmSequence`) — писмата към
 *      хората, с които вече сме говорили и които не са спечелени.
 *   6. Чисти въпросите към помощника в /afiliat, по-стари от 6 месеца
 *      (`pochistiVaprosi`): срокът е обещан в /privacy, 2г.
 *
 * Auth: Vercel cron sends `Authorization: Bearer ${CRON_SECRET}` automatically.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  const internalToken = process.env.INTERNAL_SEND_TOKEN;
  const isVercelCron = cronSecret && authHeader === `Bearer ${cronSecret}`;
  const isManualTest = internalToken && authHeader === `Bearer ${internalToken}`;
  if (!isVercelCron && !isManualTest) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 1. Sync Meta leads first so the report includes the latest data
  const syncResult = await syncAllSources();

  // 1b. Рутинното изравняване на CRM-а — ПРЕДИ отчета, за да брои върху
  // верни данни: етапи според случилото се, спечелени без „да се обади",
  // изпълнени напомняния, фирма от домейна, стойност на сделката от офертата.
  // Никога не бива да събори отчета.
  let tidy: Awaited<ReturnType<typeof runCrmConsistency>> | { error: string };
  try {
    tidy = await runCrmConsistency();
  } catch (e) {
    tidy = { error: e instanceof Error ? e.message : "unknown" };
  }

  // 2. Build the comprehensive CRM report (includes 7-day reminders)
  const report = await buildDailyCrmReport();

  // 2b. Продажбената поредица към лийдовете — един такт на ден.
  // Живее тук, защото Vercel Hobby дава 2 крона и двата са заети. Никога не
  // бива да събори отчета, затова е в try/catch.
  // Двата двигателя делят ~200 сек от 300-те на функцията — след срока писмата се
  // оставят за утре (броят се като „deadline“), а отчетът тръгва навреме.
  const sendDeadline = Date.now() + 200_000;
  let sequence: Awaited<ReturnType<typeof runLeadSequence>> | { error: string };
  try {
    sequence = await runLeadSequence(createServiceClient(), { deadline: sendDeadline });
  } catch (e) {
    sequence = { error: e instanceof Error ? e.message : "unknown" };
  }

  // 2c. Топлият кръг — писмата към хората, с които ВЕЧЕ сме говорили. Студената
  // поредица спира при първия разговор; оттам нататък поема този кръг, за да не
  // изстива никой между обажданията. Пази се в същия try/catch по същата
  // причина: сутрешният отчет е по-важен от всяко писмо.
  let warm: Awaited<ReturnType<typeof runWarmSequence>> | { error: string };
  try {
    warm = await runWarmSequence(createServiceClient(), { deadline: sendDeadline });
  } catch (e) {
    warm = { error: e instanceof Error ? e.message : "unknown" };
  }

  // 3. Send the report to the user's Gmail — с какво са направили автоматичните
  // писма тази сутрин, за да се вижда, че машината работи (или че е на празен ход).
  const recipient = process.env.EMAIL_REPLY_TO || "emmgivailopetev38@gmail.com";
  const auto = automationSummary(sequence, warm);
  const tidySummary = consistencySummary(tidy);
  // Кой отговори на писмата и кой отвори демото по личния линк — последните 24 ч.
  // Отговорът на Стефан Христов (16.10) стоя 4 дни непрочетен; оттук нататък
  // всеки отговор стои в този отчет, освен в Telegram.
  let engaged = { html: "", text: "" };
  try {
    engaged = engagementSummary(await loadEngagement(new Date(Date.now() - 24 * 3_600_000).toISOString()));
  } catch {
    // отчетът е по-важен от този блок
  }

  const emailResult = await sendEmail({
    to: recipient,
    subject: report.subject,
    html: report.html + auto.html + engaged.html + tidySummary.html,
    text: report.text + auto.text + engaged.text + tidySummary.text,
  });

  // Пулс: числата са от таблото на екипа — същите, които се виждат в /ekip/dashboard.
  const st = report.stats;
  const vchera = await chislaVchera();
  await zapishiPuls({
    tema: "obzor",
    vazhnost: "normalno",
    zaglavie: `Сутрешен обзор: ${vchera ? `${vchera.liidove} нови лийда вчера, ` : ""}${st.todayBookings} срещи днес`,
    tekst: [
      `За звънене днес: ${st.todayFollowups} · просрочени: ${st.overdueFollowups}`,
      vchera ? `Вчера: ${vchera.nabirania} набирания, ${vchera.zapisani} записани срещи` : null,
      `Просрочени фактури: ${st.overdueInvoices}`,
      emailResult.error ? "⚠️ Писмото с отчета не тръгна" : "Целият отчет е в пощата ти",
    ]
      .filter(Boolean)
      .join("\n"),
    url: "/admin",
    izvor: "cron",
    dedupe_key: `obzor:${denSofia()}`,
  });

  // Накрая, след писмото: чистенето не бива да бави или да събори отчета.
  try {
    await pochistiVaprosi();
  } catch (e) {
    console.error("[daily-lead-summary] въпросите към помощника:", e instanceof Error ? e.message : e);
  }

  return NextResponse.json({
    ok: !emailResult.error,
    sync: {
      newLeads: syncResult.totalNewLeads,
      mirrored: syncResult.mirroredToContacts,
    },
    report: report.stats,
    sequence,
    warm,
    tidy,
    email: {
      to: recipient,
      id: emailResult.id,
      error: emailResult.error,
    },
  });
}
