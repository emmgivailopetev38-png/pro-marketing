/**
 * СТАРИТЕ сметки на /admin, копирани дословно от page.tsx отпреди 24.12.2026.
 * Само за теста staro.test.ts: доказва, че новият модел дава същите числа. Не се ползва в страницата.
 */
import { broiNetarseniMeta } from "@/lib/leads/netarseni";
import { CONTACT_STAGES, type ContactStage } from "@/lib/contacts/types";
import { formatMoney } from "@/lib/crm/labels";
import { invoiceOutstanding, isBillableInvoice, isUnpaidInvoice, paidByInvoice, signedAmount } from "@/lib/crm/accounting-metrics";
import type { KontaktRed, VhodTablo } from "./tipove";

type ContactRow = KontaktRed;
const DAY_MS = 24 * 60 * 60 * 1000;
const sourceMeta = (source: string) => ({ label: source, color: source });
function dayKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function buildSparkline(activities: { occurred_at: string }[], days: number) {
  const buckets = new Map<string, number>();
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY_MS);
    buckets.set(dayKey(d.toISOString()), 0);
  }
  for (const a of activities) {
    const k = dayKey(a.occurred_at);
    if (buckets.has(k)) buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }
  return Array.from(buckets.entries()).map(([date, value]) => ({ date, value }));
}

export function staroTablo(v: VhodTablo) {
  const pari = v.pari;
  const nowIso = new Date().toISOString();
  const nowMs = new Date(nowIso).getTime();
  const sevenAgo = new Date(nowMs - 7 * DAY_MS).toISOString();
  const fourteenAgo = new Date(nowMs - 14 * DAY_MS).toISOString();
  const thirtyAgo = new Date(nowMs - 30 * DAY_MS).toISOString();
  const startOfYear = new Date(new Date().getFullYear(), 0, 1);
  const allContacts = v.kontakti;
  const active = allContacts.filter((c) => c.stage !== "lost");
  const allActivities = v.aktivnosti;
  const allBookings = v.sreshti;
  const invoices = v.fakturi;
  const payments = v.plashtaniya;
  const expenses = v.razhodi;
  const metaReports = v.meta.filter((r) => r.raw?.audit_status !== "archived_duplicate" && r.currency !== "MIXED");
  const gpsDevices = v.gps;
  const recurringServices = v.abonamenti;
  const offersAll = v.oferti;
  const projectsAll = v.proekti;
  const pariSoon = pari ? pari.upcoming.filter((u) => u.daysLeft <= 7).reduce((s, u) => s + u.amount, 0) : 0;
  const pariFocus = pari ? ([...pari.summaries].reverse().find((s) => s.clientIncome > 0 || s.out > 0) ?? null) : null;

  const openOffers = offersAll.filter((o) => o.status === "sent" || o.status === "viewed");
  const openOffersSum = openOffers.reduce((s, o) => s + (Number(o.amount_gross) || 0), 0);
  const activeProjects = projectsAll.filter((p) => ["planned", "in_progress", "waiting_client"].includes(p.status));
  const activeProjectsSum = activeProjects.reduce((s, p) => s + (Number(p.amount_gross) || 0), 0);
  const lateProjects = activeProjects.filter((p) => p.due_date && new Date(p.due_date) < new Date()).length;

  // ── Pipeline distribution ──────────────────────────────────────────────
  const byStage = new Map<ContactStage, ContactRow[]>();
  for (const s of CONTACT_STAGES) byStage.set(s, []);
  for (const c of active) byStage.get(c.stage)?.push(c);
  const pipelineSegments = (
    ["won", "negotiating", "offer_sent", "presentation_sent", "discovery", "contacted", "lead"] as ContactStage[]
  ).map((s) => ({ stage: s, count: byStage.get(s)?.length ?? 0 }));

  // ── KPI: active contacts + 7d delta ────────────────────────────────────
  const createdLast7 = active.filter((c) => c.created_at >= sevenAgo).length;
  const createdPrev7 = active.filter((c) => c.created_at >= fourteenAgo && c.created_at < sevenAgo).length;
  const activeDelta = createdLast7 - createdPrev7;

  // ── KPI: Conversion ────────────────────────────────────────────────────
  const reachedContacted = allContacts.filter((c) =>
    ["contacted", "discovery", "presentation_sent", "offer_sent", "negotiating", "won"].includes(c.stage)
  ).length;
  const wonCount = allContacts.filter((c) => c.stage === "won").length;
  const conversionPct = reachedContacted > 0 ? Math.round((wonCount / reachedContacted) * 100) : 0;

  // ── KPI: Deal value pipeline ───────────────────────────────────────────
  const pipelineEur = active
    .filter((c) => ["offer_sent", "negotiating", "presentation_sent"].includes(c.stage))
    .reduce((sum, c) => sum + (Number(c.deal_value_eur) || 0), 0);
  const wonEur = allContacts
    .filter((c) => c.stage === "won")
    .reduce((sum, c) => sum + (Number(c.deal_value_eur) || 0), 0);

  // ── KPI: Срещи ─────────────────────────────────────────────────────────
  const upcomingBookings = allBookings.filter(
    (b) => b.status !== "cancelled" && b.scheduled_at >= nowIso
  );
  const completedThisMonth = allBookings.filter((b) => {
    if (b.status !== "completed") return false;
    const d = new Date(b.scheduled_at);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
  const completedPrevMonth = allBookings.filter((b) => {
    if (b.status !== "completed") return false;
    const d = new Date(b.scheduled_at);
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
  }).length;
  const bookingsDelta = completedThisMonth - completedPrevMonth;

  // ── KPI: Имейли пратени ────────────────────────────────────────────────
  const emailsLast7 = allActivities.filter(
    (a) => a.activity_type === "email_sent" && a.occurred_at >= sevenAgo
  ).length;
  const emailsPrev7 = allActivities.filter(
    (a) => a.activity_type === "email_sent" && a.occurred_at >= fourteenAgo && a.occurred_at < sevenAgo
  ).length;
  const emailsDelta = emailsLast7 - emailsPrev7;

  // ── KPI: Просрочени followup-и ─────────────────────────────────────────
  const heardSinceDue = (c: ContactRow) =>
    !!c.last_heard_from_at && !!c.next_followup_at && c.last_heard_from_at >= c.next_followup_at;
  const overdueFollowups = active
    .filter((c) => {
      if (!c.next_followup_at) return false;
      if (c.next_followup_at >= new Date(nowMs - DAY_MS).toISOString()) return false;
      // requirement #7 — not overdue if Ivailo has already heard from them.
      if (heardSinceDue(c)) return false;
      return true;
    })
    .sort((a, b) => (a.next_followup_at! > b.next_followup_at! ? 1 : -1));

  // ── Today/Tomorrow agenda ──────────────────────────────────────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrowEnd = new Date(today.getTime() + 2 * DAY_MS);
  const todayTomorrowBookings = upcomingBookings
    .filter((b) => new Date(b.scheduled_at) < tomorrowEnd)
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const todayTomorrowFollowups = active
    .filter((c) => {
      if (!c.next_followup_at) return false;
      const t = new Date(c.next_followup_at).getTime();
      return t >= today.getTime() && t < tomorrowEnd.getTime();
    })
    .sort((a, b) => (a.next_followup_at! > b.next_followup_at! ? 1 : -1));

  // ── Daily focus widget ─────────────────────────────────────────────────
  const startTomorrow = new Date(today.getTime() + DAY_MS);
  const needToHearToday = active.filter(
    (c) => c.next_followup_at && new Date(c.next_followup_at) < startTomorrow && !heardSinceDue(c)
  ).length;
  const offerSentCount = active.filter(
    (c) => c.stage === "offer_sent" || c.followup_status === "sent_offer"
  ).length;
  const presentationSentCount = active.filter(
    (c) => c.stage === "presentation_sent" || c.followup_status === "sent_presentation"
  ).length;
  // Проформите и кредитните известия не са дълг — виж isUnpaidInvoice.
  const awaitingPaymentCount = invoices.filter(isUnpaidInvoice).length;
  const manualReviewOpen = v.rachnaProverka.length;

  // ── Accounting + Meta (YTD за обединения Преглед) ──────────────────────
  const isYtd = (iso: string | null | undefined) => {
    if (!iso) return false;
    const d = new Date(iso);
    return d >= startOfYear && d <= new Date(nowIso);
  };
  const isGpsInvoice = (i: { invoice_type: string; service_type: string | null }) =>
    i.invoice_type === "gps_fee" || /gps/i.test(i.service_type ?? "");
  // Приход = само данъчни документи (без проформи, без чернови/анулирани);
  // кредитното известие влиза с минус.
  const ytdInvoices = invoices.filter((i) => isYtd(i.issue_date) && isBillableInvoice(i));
  const revenueYtd = ytdInvoices.reduce((s, i) => s + signedAmount(i, i.amount_gross), 0);
  const receivedYtd = payments
    .filter((p) => p.match_status !== "ignored" && isYtd(p.paid_at ?? p.created_at))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const expensesYtd = expenses
    .filter((e) => e.status !== "cancelled" && isYtd(e.expense_date ?? e.created_at))
    .reduce((s, e) => s + (Number(e.amount_gross) || 0), 0);
  const profitYtd = receivedYtd - expensesYtd;
  // Неплатено = остатъкът по фактурата след вече получените плащания,
  // не цялото бруто (960 € с 300 € платени дължи 660 €, не 960 €).
  const paidPerInvoice = paidByInvoice(payments);
  const unpaidInvoicesTotal = invoices
    .filter(isUnpaidInvoice)
    .reduce((s, i) => s + invoiceOutstanding(i, paidPerInvoice), 0);
  const gpsInvoicesYtd = ytdInvoices.filter(isGpsInvoice);
  const gpsRevenueYtd = gpsInvoicesYtd.reduce((s, i) => s + (Number(i.amount_gross) || 0), 0);
  const gpsOpenYtd = gpsInvoicesYtd.filter(isUnpaidInvoice).length;
  const metaSpendByCurrency = metaReports.reduce((acc, r) => {
    const cur = r.currency || "EUR";
    acc[cur] = (acc[cur] ?? 0) + (Number(r.spend) || 0);
    return acc;
  }, {} as Record<string, number>);
  const metaSpendHint = Object.entries(metaSpendByCurrency).map(([cur, amount]) => formatMoney(amount, cur)).join(" + ") || "—";
  const metaLeadsYtd = metaReports.reduce((s, r) => s + (Number(r.leads) || 0), 0);

  // ── Повтарящ се приход (MRR): GPS устройства + Абонаменти ───────────────
  const gpsActive = gpsDevices.filter((d) => d.status === "active");
  const gpsMrr = gpsActive.reduce((s, d) => s + (Number(d.monthly_fee) || 0), 0);
  const subsActive = recurringServices.filter((r) => r.active !== false);
  const monthlyEquivalent = (amount: number, period: string | null) => {
    if (period === "yearly" || period === "annual") return amount / 12;
    if (period === "quarterly") return amount / 3;
    if (period === "weekly") return amount * 4.33;
    return amount; // monthly / null
  };
  const subsMrr = subsActive.reduce((s, r) => s + monthlyEquivalent(Number(r.amount) || 0, r.billing_period), 0);
  const totalMrr = gpsMrr + subsMrr;

  // ── Lead sources donut ─────────────────────────────────────────────────
  const sourceCounts = new Map<string, number>();
  for (const c of active) {
    sourceCounts.set(c.source, (sourceCounts.get(c.source) ?? 0) + 1);
  }
  const sourceSlices = Array.from(sourceCounts.entries())
    .map(([source, value]) => ({
      label: sourceMeta(source).label,
      color: sourceMeta(source).color,
      value,
    }))
    .sort((a, b) => b.value - a.value);

  // ── Activity 30d sparkline ─────────────────────────────────────────────
  const last30 = allActivities.filter((a) => a.occurred_at >= thirtyAgo);
  const activitySparkline = buildSparkline(last30, 30);

  // ── Top opportunities ──────────────────────────────────────────────────
  const topOpportunities = active
    .filter((c) => ["presentation_sent", "offer_sent", "negotiating"].includes(c.stage))
    .sort((a, b) => {
      const va = Number(a.deal_value_eur) || 0;
      const vb = Number(b.deal_value_eur) || 0;
      if (va !== vb) return vb - va;
      return a.updated_at < b.updated_at ? 1 : -1;
    })
    .slice(0, 5);

  // ── Meta лийдове без нито едно обаждане (последните 30 дни) ─────────────
  const netarseniMeta = broiNetarseniMeta(allContacts);

  // ── Фуния · кохортата от последните 30 дни ─────────────────────────────
  // Смята се от вече заредените контакти и активности — нула нови заявки.
  const cohort = allContacts.filter((c) => c.created_at >= thirtyAgo);
  const cohortIds = new Set(cohort.map((c) => c.id));
  const talkedTypes = new Set(["call", "voice_call", "meeting"]);
  const talkedIds = new Set(
    allActivities.filter((a) => talkedTypes.has(a.activity_type) && cohortIds.has(a.contact_id)).map((a) => a.contact_id)
  );
  const meetingIds = new Set(
    allActivities.filter((a) => a.activity_type === "meeting" && cohortIds.has(a.contact_id)).map((a) => a.contact_id)
  );
  const offerStages = new Set<ContactStage>(["offer_sent", "negotiating", "won"]);
  const offers30 = cohort.filter((c) => offerStages.has(c.stage) || c.followup_status === "sent_offer").length;
  const won30 = cohort.filter((c) => c.stage === "won").length;
  const funnelSteps = [
    { label: "Лийдове", value: cohort.length, color: "#879cba" },
    { label: "Говорихме", value: talkedIds.size, color: "#d9a74a" },
    { label: "Срещи", value: meetingIds.size, color: "#c98e5a" },
    { label: "Оферти", value: offers30, color: "#e5c069" },
    { label: "Клиенти", value: won30, color: "#35c08c" },
  ];
  const funnelMax = Math.max(1, cohort.length);

  // ── Ели днес (гласовите активности от полунощ) ─────────────────────────
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const midnightIso = midnight.toISOString();
  const eliDials = allActivities.filter((a) => a.activity_type === "voice_outbound" && a.occurred_at >= midnightIso).length;
  const eliTalks = allActivities.filter((a) => a.activity_type === "voice_call" && a.occurred_at >= midnightIso).length;
  const eliPickupPct = eliDials > 0 ? Math.round((eliTalks / eliDials) * 100) : null;

  const newLeads72h = active.filter(
    (c) => c.created_at >= new Date(nowMs - 72 * 3600 * 1000).toISOString()
  ).length;

  const marginPct = receivedYtd > 0 ? Math.round((profitYtd / receivedYtd) * 100) : 0;
  const pipelineShare =
    pipelineEur + wonEur > 0 ? Math.round((pipelineEur / (pipelineEur + wonEur)) * 100) : 0;

  // ── Мини-тенденциите в „Моят бизнес“ ───────────────────────────────────
  // Смятат се от вече заредените активности и контакти — нула нови заявки.
  const activityTrend = activitySparkline.map((p) => p.value);
  const newContacts30 = active.filter((c) => c.created_at >= thirtyAgo);
  const newContactsTrend = buildSparkline(newContacts30.map((c) => ({ occurred_at: c.created_at })), 30).map((p) => p.value);
  const emailsTrend = buildSparkline(
    allActivities.filter((a) => a.activity_type === "email_sent" && a.occurred_at >= fourteenAgo),
    14
  ).map((p) => p.value);
  const thirtyLabel = new Date(nowMs - 30 * DAY_MS).toLocaleDateString("bg-BG", { day: "2-digit", month: "short" });
  const redSignals = pari ? pari.signals.filter((s) => s.level === "red") : [];
  return {
    pariSoon, pariFocus, openOffers, openOffersSum, activeProjects, activeProjectsSum, lateProjects, pipelineSegments, createdLast7, activeDelta,
    reachedContacted, wonCount, conversionPct, pipelineEur, wonEur, upcomingBookings, completedThisMonth, bookingsDelta, emailsLast7, emailsDelta,
    overdueFollowups, todayTomorrowBookings, todayTomorrowFollowups, needToHearToday, offerSentCount, presentationSentCount, awaitingPaymentCount,
    manualReviewOpen, revenueYtd, receivedYtd, expensesYtd, profitYtd, unpaidInvoicesTotal, gpsRevenueYtd, gpsInvoicesYtd, gpsOpenYtd, metaSpendHint, metaSpendByCurrency,
    metaLeadsYtd, gpsActive, gpsMrr, subsActive, subsMrr, totalMrr, sourceSlices, last30, topOpportunities, netarseniMeta, funnelSteps, funnelMax,
    eliDials, eliTalks, eliPickupPct, newLeads72h, marginPct, pipelineShare, activityTrend, newContacts30, newContactsTrend, emailsTrend, redSignals, thirtyLabel,
  };
}
