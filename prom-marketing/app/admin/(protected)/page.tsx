import Link from "next/link";
import {
  LayoutDashboard, Users, Sparkles, Calendar, Inbox, Mail, Megaphone, Target,
  BarChart3, Receipt, SearchCheck, Calculator, Repeat, Satellite, FolderOpen,
  LineChart, Share2, Bot, MessageCircle, Clapperboard, PieChart, Activity, Bell,
  AlertTriangle, CheckCircle2, Star, Phone, PhoneCall, Clock, ExternalLink, Orbit,
  CalendarPlus, UserCheck, Handshake, Percent, Wallet, Briefcase, ArrowRight, Landmark,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { logGreshki, tekstNaGreshka } from "@/lib/supabase/log-greshki";
import { broiNetarseniMeta } from "@/lib/leads/netarseni";
import {
  CONTACT_STAGES,
  STAGE_COLOR,
  STAGE_LABEL,
  type ContactRow,
  type ContactStage,
} from "@/lib/contacts/types";
import { KpiCard } from "@/components/admin/KpiCard";
import { CommandCore } from "@/components/admin/CommandCore";
import { TabloPlochka, promyanaBroi, promyanaOtDelta } from "@/components/admin/TabloPlochka";
import { formatMoney } from "@/lib/crm/labels";
import {
  isBillableInvoice,
  isUnpaidInvoice,
  signedAmount,
  paidByInvoice,
  invoiceOutstanding,
} from "@/lib/crm/accounting-metrics";
import { PipelineBars } from "@/components/admin/charts/PipelineBars";
import { DonutChart } from "@/components/admin/charts/DonutChart";
import type { SparklinePoint } from "@/components/admin/charts/Sparkline";
import { loadPari } from "@/lib/crm/pari-data";
import { loadDashboard } from "@/lib/team/dashboard";
import type { DashDenRed, DashKpi } from "@/lib/team/dashboard-types";
import { tabloPoChovek, type TabloChovekRed } from "@/lib/team/tablo-po-chovek";
import { TabloPartnyori } from "./partnyori/TabloPartnyori";
import { TabloAfiliati } from "./afiliati/TabloAfiliati";
import { num, pct } from "@/components/ekip/dashboard/format";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

const SOURCE_PALETTE: Record<string, { label: string; color: string }> = {
  meta_lead: { label: "Meta реклама", color: "#1877F2" },
  website_form: { label: "Сайт", color: "#d9a74a" },
  akademia: { label: "Академия", color: "#f59e0b" },
  cal_booking: { label: "Cal.com", color: "#35c08c" },
  email: { label: "Имейл", color: "#8ea3c4" },
  manual: { label: "Ръчно", color: "#e5c069" },
  ekip_ruchno: { label: "Ръчно · екипът", color: "#9b8ec9" },
  afiliat: { label: "🤝 Афилиейт", color: "#35c08c" },
  afiliat_test: { label: "🧪 Афилиейт (проба)", color: "#64748b" },
  oferta: { label: "Оферта линк", color: "#c98e5a" },
  presentation: { label: "Презентация", color: "#e08a3c" },
};

function sourceMeta(source: string) {
  return SOURCE_PALETTE[source] ?? { label: source, color: "#64748b" };
}

const NAV_ICON: Record<string, LucideIcon> = {
  "/admin/clients": Users,
  "/admin/new-leads": Sparkles,
  "/admin/bookings": Calendar,
  "/admin/leads": Inbox,
  "/admin/email": Mail,
  "/admin/ads": Megaphone,
  "/admin/follow-up": Target,
  "/admin/accounting": BarChart3,
  "/admin/invoices": Receipt,
  "/admin/manual-review": SearchCheck,
  "/admin/expenses": Calculator,
  "/admin/recurring": Repeat,
  "/admin/gps": Satellite,
  "/admin/documents": FolderOpen,
  "/admin/meta-ads": LineChart,
  "/admin/social": Share2,
  "/admin/chatbots": Bot,
  "/admin/whatsapp": MessageCircle,
  "/admin/demo": Clapperboard,
};

// Build a YYYY-MM-DD bucket key in local time (Sofia). Avoids the "midnight
// UTC shifts to 02:00 local" off-by-one for activity timestamps near midnight.
function dayKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function buildSparkline(activities: { occurred_at: string }[], days: number): SparklinePoint[] {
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

export default async function AdminDashboard() {
  const supabase = createServiceClient();
  const nowIso = new Date().toISOString();
  const nowMs = new Date().getTime();
  const sevenAgo = new Date(nowMs - 7 * DAY_MS).toISOString();
  const fourteenAgo = new Date(nowMs - 14 * DAY_MS).toISOString();
  const thirtyAgo = new Date(nowMs - 30 * DAY_MS).toISOString();
  const sixtyAgo = new Date(nowMs - 60 * DAY_MS).toISOString();
  const startOfYear = new Date(new Date().getFullYear(), 0, 1);
  const startOfYearIso = startOfYear.toISOString();
  const startOfYearDate = startOfYearIso.slice(0, 10);

  // Auto-promote stale confirmed bookings → completed (also covers the admin
  // overview when nobody opened /admin/bookings recently).
  //
  // The write must still land BEFORE the bookings read, or the dashboard would
  // show a meeting that already happened as "confirmed". But nothing else on
  // this page depends on it, so instead of awaiting it up front — which put a
  // full Frankfurt round-trip in front of every other query — it is chained
  // only to the bookings read and runs alongside the rest.
  const bookingsPromise = supabase
    .from("bookings")
    .update({ status: "completed", updated_at: nowIso })
    .eq("status", "confirmed")
    .lt("scheduled_at", nowIso)
    .then(() =>
      supabase
        .from("bookings")
        .select("id, status, scheduled_at, attendee_name, attendee_email, business, meeting_url")
    );

  // „Пари · равносметка“ — кредитите, падежите и тегленото в брой (по банката).
  // Тръгва заедно с останалото; ако таблиците ги няма, таблото не пада.
  const pariPromise = loadPari(3).catch(() => null);
  // „🆕 Моите нови“ (50/50, lib/team/split-rules.ts) — колко нови лийда са дошли при Ивайло за 7 дни.
  const moiNoviPromise = supabase
    .from("contact_activities")
    .select("id", { count: "exact", head: true })
    .eq("activity_type", "team_assigned")
    .eq("metadata->>split", "true")
    .gte("occurred_at", sevenAgo)
    .then((r) => r.count ?? 0, () => 0);
  // „Екипът · продажби“ — същите числа като в /ekip/dashboard за последните 7 дни (целият екип,
  // погледът на собственика). Ако нещо гръмне — плочките не се показват, остава само линкът.
  const ekipPromise = loadDashboard({ viewer: { kind: "owner" }, p: "7d" }).catch((e: unknown) => {
    console.error("[tablo] екипът:", tekstNaGreshka(e));
    return null;
  });

  const [contactsRes, activitiesRes, bookingsRes, invoicesRes, manualReviewRes, paymentsRes, expensesRes, metaReportsRes, gpsRes, recurringRes, offersRes, projectsRes] = await Promise.all([
    // Беше select("*") — теглеше и `notes` (свободен текст, може да е дълъг),
    // `phone` и `source_ref` за ВСЕКИ контакт, при положение че таблото не
    // пипа нито едно от тях. Списъкът долу са точно колоните, които се ползват.
    // PostgREST реже тихо на 1000 реда — контактите и активностите отдавна са
    // повече (60 дни активности ≈ 5600), затова се четат на страници с allRows.
    allRows((from, to) =>
      supabase
        .from("contacts")
        .select(
          "id, full_name, email, company, stage, source, deal_value_eur, next_followup_at, followup_status, last_heard_from_at, created_at, updated_at"
        )
        .order("updated_at", { ascending: false })
        .order("id")
        .range(from, to)
    ),
    allRows<{ activity_type: string; occurred_at: string; contact_id: string }>((from, to) =>
      supabase
        .from("contact_activities")
        .select("activity_type, occurred_at, contact_id")
        .gte("occurred_at", sixtyAgo)
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    bookingsPromise,
    supabase.from("invoices").select("id, status, amount_gross, due_date, issue_date, contact_id, invoice_type, service_type, currency"),
    supabase.from("manual_review_items").select("id").in("status", ["open", "needs_user", "blocked"]),
    supabase.from("payments").select("invoice_id, amount, paid_at, created_at, match_status"),
    supabase.from("expenses").select("amount_gross, status, expense_date, created_at"),
    supabase
      .from("meta_ads_reports")
      .select("report_date, spend, leads, cpl, currency, raw")
      .gte("report_date", startOfYearDate)
      .order("report_date", { ascending: false }),
    supabase.from("gps_devices").select("status, monthly_fee, currency"),
    supabase.from("recurring_services").select("active, amount, currency, billing_period"),
    // Доставка: оферти + проекти (връзката продажба → изпълнение). Тези две
    // бяха в отделен, ВТОРИ Promise.all след първия — цяла излишна обиколка до
    // Франкфурт, при положение че не зависят от нищо в първия.
    supabase.from("offers").select("status, amount_gross, valid_until"),
    supabase.from("projects").select("status, due_date, amount_gross"),
  ]);
  // Грешна заявка тук не хвърля, а дава нули: нека поне остави следа в логовете.
  logGreshki("tablo", {
    contacts: contactsRes,
    activities: activitiesRes,
    bookings: bookingsRes,
    invoices: invoicesRes,
    manual_review: manualReviewRes,
    payments: paymentsRes,
    expenses: expensesRes,
    meta_reports: metaReportsRes,
    gps: gpsRes,
    recurring: recurringRes,
    offers: offersRes,
    projects: projectsRes,
  });

  const pari = await pariPromise;
  const moiNovi = await moiNoviPromise;
  const ekip = await ekipPromise;
  const pariSoon = pari ? pari.upcoming.filter((u) => u.daysLeft <= 7).reduce((s, u) => s + u.amount, 0) : 0;
  const pariFocus = pari ? ([...pari.summaries].reverse().find((s) => s.clientIncome > 0 || s.out > 0) ?? null) : null;

  const offersAll = (offersRes.data ?? []) as Array<{ status: string; amount_gross: number | null; valid_until: string | null }>;
  const projectsAll = (projectsRes.data ?? []) as Array<{ status: string; due_date: string | null; amount_gross: number | null }>;
  const openOffers = offersAll.filter((o) => o.status === "sent" || o.status === "viewed");
  const openOffersSum = openOffers.reduce((s, o) => s + (Number(o.amount_gross) || 0), 0);
  const activeProjects = projectsAll.filter((p) => ["planned", "in_progress", "waiting_client"].includes(p.status));
  const activeProjectsSum = activeProjects.reduce((s, p) => s + (Number(p.amount_gross) || 0), 0);
  const lateProjects = activeProjects.filter((p) => p.due_date && new Date(p.due_date) < new Date()).length;

  const allContacts = contactsRes.rows as ContactRow[];
  const active = allContacts.filter((c) => c.stage !== "lost");
  const allActivities = activitiesRes.rows;
  const allBookings = (bookingsRes.data ?? []) as Array<{
    id: string;
    status: string;
    scheduled_at: string;
    attendee_name: string;
    attendee_email: string;
    business: string | null;
    meeting_url: string | null;
  }>;
  const invoices = (invoicesRes.data ?? []) as Array<{
    id: string;
    status: string;
    amount_gross: number | null;
    due_date: string | null;
    issue_date: string | null;
    contact_id: string | null;
    invoice_type: string;
    service_type: string | null;
    currency: string;
  }>;
  const payments = (paymentsRes.data ?? []) as Array<{ invoice_id: string | null; amount: number | null; paid_at: string | null; created_at: string; match_status: string }>;
  const expenses = (expensesRes.data ?? []) as Array<{ amount_gross: number | null; status: string; expense_date: string | null; created_at: string | null }>;
  const metaReports = ((metaReportsRes.data ?? []) as Array<{ report_date: string; spend: number | null; leads: number | null; cpl: number | null; currency: string; raw?: Record<string, unknown> | null }>).filter((r) => r.raw?.audit_status !== "archived_duplicate" && r.currency !== "MIXED");
  const gpsDevices = (gpsRes.data ?? []) as Array<{ status: string; monthly_fee: number | null; currency: string }>;
  const recurringServices = (recurringRes.data ?? []) as Array<{ active: boolean | null; amount: number | null; currency: string; billing_period: string | null }>;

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
  const manualReviewOpen = (manualReviewRes.data ?? []).length;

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

  // ── Date label ─────────────────────────────────────────────────────────
  const todayLabel = new Date().toLocaleDateString("bg-BG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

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

  // ── Екипът · продажби (7 дни) ──────────────────────────────────────────
  const ekipKpi = ekip
    ? EKIP_KLUCHOVE.map((key) => ekip.kpi.find((k) => k.key === key)).filter((k): k is DashKpi => !!k)
    : [];
  const poChovek = ekip ? tabloPoChovek(ekip) : [];

  return (
    <div className="min-h-screen">
      <div className="cc-content space-y-6 p-5 md:p-8">
        {/* ─── Главата ─────────────────────────────────────────────────── */}
        <header className="cc-panel cc-panel-accent relative overflow-hidden px-5 py-4 md:px-6 md:py-5">
          <div className="cc-trace" aria-hidden />
          <CommandCore />
          <div className="relative z-[1]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="hud text-[var(--color-accent-cyan)]">ProMarketing · Команден център</p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h1 className="cc-title font-display text-3xl font-bold md:text-4xl">Табло</h1>
                  <span className="font-mono text-[11px] capitalize text-[var(--color-text-secondary)]">{todayLabel}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/admin/deck" className="cc-btn cc-btn-primary"><Orbit className="h-4 w-4" strokeWidth={2} /> Командна палуба</Link>
                <Link href="/admin/clients" className="cc-btn"><Users className="h-4 w-4" strokeWidth={1.75} /> Клиенти</Link>
                <Link href="/admin/bookings" className="cc-btn"><Calendar className="h-4 w-4" strokeWidth={1.75} /> Срещи · {upcomingBookings.length}</Link>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="cc-chip"><span style={{ color: "#d9a74a" }}>●</span> Активни <b>{active.length}</b></span>
              <span className="cc-chip"><span style={{ color: "#e5c069" }}>●</span> Pipeline <b>€{pipelineEur.toLocaleString("bg-BG")}</b></span>
              <span className="cc-chip"><span style={{ color: needToHearToday > 0 ? "#e2574e" : "#35c08c" }}>●</span> За чуване днес <b>{needToHearToday}</b></span>
              <span className="cc-chip"><span style={{ color: overdueFollowups.length > 0 ? "#e2574e" : "#35c08c" }}>●</span> Просрочени <b>{overdueFollowups.length}</b></span>
              <span className="cc-chip"><span style={{ color: "#35c08c" }}>●</span> Получени YTD <b>{formatMoney(receivedYtd)}</b></span>
            </div>
          </div>
        </header>

        {/* ─── Екипът · продажби (7 дни) — един клик до Sales екипа ───── */}
        <section className="cc-panel p-5" aria-label="Екипът · продажби">
          <SekciaGlava
            icon={Briefcase}
            title="Екипът · продажби"
            sub={ekip ? `последните 7 дни · ${ekip.period.opisanie} · сравнено с ${ekip.period.opisaniePredi}` : "последните 7 дни"}
          />
          {ekipKpi.length > 0 && ekip && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {ekipKpi.map((k) => (
                <TabloPlochka
                  key={k.key}
                  label={k.label}
                  value={k.vid === "procent" ? pct(k.value) : num(k.value)}
                  hint={k.poyasnenie || undefined}
                  icon={EKIP_IKONA[k.key]}
                  color={EKIP_CVYAT[k.key]}
                  promyana={promyanaOtDelta(k.delta, k.vid, k.nagoreEDobre)}
                  trend={ekipSeriya(k.key, ekip.dni)}
                  bar={k.key === "showup" ? k.value : undefined}
                  title={`${k.label}: ${k.vid === "procent" ? pct(k.value) : num(k.value)} · преди: ${k.vid === "procent" ? pct(k.predi) : num(k.predi)}`}
                />
              ))}
            </div>
          )}
          {poChovek.length > 0 && <EkipPoChovek redove={poChovek} />}
          <Link
            href="/ekip/dashboard"
            className="cc-btn cc-btn-primary mt-4 flex w-full items-center justify-center gap-2 py-3.5 text-[15px]"
          >
            Отвори таблото на екипа <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
          </Link>
        </section>

        {/* ─── Партньорите · други канали (само сървърът; празно → нищо) ─ */}
        <TabloPartnyori />

        {/* ─── Афилиейтите · препоръчват клиенти (само сървърът; стои винаги) ─ */}
        <TabloAfiliati />

        {/* ─── Моят бизнес — главните числа с мини-тенденции ──────────── */}
        <section aria-label="Моят бизнес">
          <h2 className="hud mb-3">Моят бизнес</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <TabloPlochka
              label="Конверсия"
              value={`${conversionPct}%`}
              hint={`${wonCount} спечелени от ${reachedContacted} контактувани`}
              icon={Percent}
              color="#35c08c"
              bar={conversionPct}
            />
            <TabloPlochka
              label="YTD марж"
              value={`${marginPct}%`}
              hint={`печалба ${formatMoney(profitYtd)} от получени ${formatMoney(receivedYtd)}`}
              icon={Wallet}
              color="#f0c87a"
              bar={marginPct}
              href="/admin/accounting"
            />
            <TabloPlochka
              label="Pipeline активен"
              value={`€${pipelineEur.toLocaleString("bg-BG")}`}
              hint={`${pipelineShare}% от pipeline + спечелени`}
              icon={Target}
              color="#e5c069"
              bar={pipelineShare}
              barColor="#e5c069"
              href="/admin/follow-up"
            />
            <TabloPlochka
              label="Нови контакти · 30 дни"
              value={num(newContacts30.length)}
              hint={`от ${thirtyLabel} · по дни`}
              icon={Sparkles}
              color="#d9a74a"
              trend={newContactsTrend}
              href="/admin/new-leads"
            />
            <TabloPlochka
              label="Активност · 30 дни"
              value={num(last30.length)}
              hint="имейли, разговори, бележки, срещи — по дни"
              icon={Activity}
              color="#8ea3c4"
              trend={activityTrend}
            />
          </div>
        </section>

        {/* ─── Днес: моите нови + 4-те числа за деня ──────────────────── */}
        <section aria-label="Днес">
          <h2 className="hud mb-3">Днес</h2>
          <div className="grid gap-3 lg:grid-cols-5">
            <Link
              href="/admin/moi-novi"
              className="cc-panel flex items-center justify-between gap-4 p-4 transition hover:brightness-110 lg:col-span-1 lg:flex-col lg:items-start lg:justify-center"
              style={{ borderLeft: "3px solid #f97316" }}
            >
              <div>
                <p className="font-display text-base font-bold" style={{ color: "#f97316" }}>🆕 Моите нови лийдове</p>
                <p className="mt-0.5 text-[11px] leading-tight text-[var(--color-text-secondary)]">Твоята половина от рекламата · кого Ели не записа · кого да звъннеш</p>
              </div>
              <span className="font-mono text-3xl font-bold tabular-nums" style={{ color: "#f97316" }}>{moiNovi}</span>
            </Link>
            <div className="grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-4">
              <KpiCard label="Днес ги чуй" value={needToHearToday} hint="просрочени + днешни, още не чути" color={needToHearToday > 0 ? "#e2574e" : "#35c08c"} href="/admin/follow-up" />
              <KpiCard label="Оферта изпратена" value={offerSentCount} hint="чакат решение" color="#e5c069" href="/admin/follow-up" />
              <KpiCard label="Презентация изпратена" value={presentationSentCount} hint="чакат фийдбек" color="#c98e5a" href="/admin/follow-up" />
              <KpiCard label="Чакаме плащане" value={awaitingPaymentCount} hint="неплатени фактури" color="#d9a74a" href="/admin/invoices" />
            </div>
          </div>
        </section>

        {/* ─── Днес и утре + Просрочени ────────────────────────────────── */}
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="cc-panel p-5">
            <SekciaGlava icon={Bell} title="Днес и утре" right={`${todayTomorrowBookings.length + todayTomorrowFollowups.length} ангажимента`} />
            {todayTomorrowBookings.length === 0 && todayTomorrowFollowups.length === 0 ? (
              <p className="text-sm text-[var(--color-text-tertiary)]">Свободен график — добра възможност за outreach.</p>
            ) : (
              <div className="space-y-1.5">
                {todayTomorrowBookings.map((b) => (
                  <Red
                    key={b.id}
                    icon={Calendar}
                    ton="#35c08c"
                    title={b.attendee_name}
                    sub={b.business ?? b.attendee_email}
                    right={
                      <>
                        <p className="font-mono text-xs" style={{ color: "#35c08c" }}>{formatBookingTime(b.scheduled_at)}</p>
                        {b.meeting_url && (
                          <a href={b.meeting_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-[var(--color-accent-cyan)] hover:underline">
                            отвори <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </>
                    }
                  />
                ))}
                {todayTomorrowFollowups.map((c) => (
                  <Red
                    key={c.id}
                    href={`/admin/clients/${c.id}`}
                    icon={Phone}
                    title={c.full_name || c.email || "—"}
                    sub={c.company ?? STAGE_LABEL[c.stage]}
                    right={<p className="font-mono text-xs text-[var(--color-accent-cyan)]">{formatFollowup(c.next_followup_at!)}</p>}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="cc-panel p-5" style={overdueFollowups.length > 0 ? { borderColor: "rgba(226, 87, 78, 0.4)" } : undefined}>
            <SekciaGlava
              icon={overdueFollowups.length > 0 ? AlertTriangle : CheckCircle2}
              iconColor={overdueFollowups.length > 0 ? "#e2574e" : "#35c08c"}
              title={overdueFollowups.length > 0 ? "Просрочени" : "Всичко чисто"}
              right={`${overdueFollowups.length} клиента`}
            />
            {overdueFollowups.length === 0 ? (
              <p className="text-sm text-[var(--color-text-tertiary)]">Няма просрочени follow-up. Продължавай в същия дух.</p>
            ) : (
              <div className="space-y-1.5">
                {overdueFollowups.slice(0, 5).map((c) => (
                  <Red
                    key={c.id}
                    href={`/admin/clients/${c.id}`}
                    icon={Clock}
                    ton="#e2574e"
                    title={c.full_name || c.email || "—"}
                    sub={`${STAGE_LABEL[c.stage]} · ${c.company ?? "—"}`}
                    right={<p className="font-mono text-xs" style={{ color: "#e2574e" }}>{formatFollowup(c.next_followup_at!)}</p>}
                  />
                ))}
                {overdueFollowups.length > 5 && (
                  <Link href="/admin/clients" className="block py-2 text-center text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-accent-cyan)]">
                    Виж всички {overdueFollowups.length} →
                  </Link>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ─── Продажби: ключовите метрики, фунията, Ели, етапи, източници ─ */}
        <section aria-label="Продажби" className="space-y-4">
          <h2 className="hud">Продажби</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <TabloPlochka label="Активни клиенти" value={num(active.length)} hint={`нови 7д · общо ${allContacts.length}`} promyana={promyanaBroi(activeDelta)} color="#d9a74a" icon={Users} href="/admin/clients" />
            <TabloPlochka label="Превърнати в сделка" value={`${conversionPct}%`} hint={`${wonCount} спечелени от ${reachedContacted}`} color="#35c08c" icon={Handshake} />
            <TabloPlochka label="Pipeline стойност" value={`€${pipelineEur.toLocaleString("bg-BG")}`} hint={`оферти + преговори · спечелени €${wonEur.toLocaleString("bg-BG")}`} color="#e5c069" icon={Target} />
            <TabloPlochka label="Срещи този месец" value={num(completedThisMonth)} hint={`предстоящи ${upcomingBookings.length}`} promyana={promyanaBroi(bookingsDelta)} color="#8ea3c4" icon={Calendar} href="/admin/bookings" />
            <TabloPlochka label="Имейли 7 дни" value={num(emailsLast7)} hint="пратени към клиенти" promyana={promyanaBroi(emailsDelta)} color="#c98e5a" icon={Mail} trend={emailsTrend} href="/admin/email" />
            <TabloPlochka label="Просрочени" value={num(overdueFollowups.length)} hint={overdueFollowups.length > 0 ? "нужно действие" : "всичко чисто"} color={overdueFollowups.length > 0 ? "#e2574e" : "#35c08c"} icon={overdueFollowups.length > 0 ? AlertTriangle : CheckCircle2} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="cc-panel p-5 lg:col-span-2">
              <SekciaGlava icon={Target} title="Фунията · последните 30 дни" right={<Link href="/admin/konversii" className="hud hover:text-[var(--color-accent-cyan)]">пълният анализ →</Link>} />
              <div className="cc-funnel">
                {funnelSteps.map((s, i) => (
                  <div key={s.label} className="cc-funnel-row">
                    <span className="cc-funnel-label">{s.label}</span>
                    <div className="cc-funnel-track">
                      <div
                        className="cc-funnel-bar"
                        style={{ width: `${Math.max(2, Math.round((s.value / funnelMax) * 100))}%`, "--fb": s.color, animationDelay: `${i * 0.08}s` } as CSSProperties}
                      />
                    </div>
                    <span className="cc-funnel-num">
                      {s.value}{" "}
                      <small>{i === 0 ? "100%" : `${Math.round((s.value / funnelMax) * 100)}%`}</small>
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-[var(--color-text-tertiary)]">Нови контакти от {thirtyLabel} насам и докъде са стигнали.</p>
            </div>

            <div className="cc-panel flex flex-col p-5">
              <SekciaGlava
                icon={Phone}
                title="Ели днес"
                right={<span className="inline-flex items-center gap-2"><span className="cc-livedot" /><span className="hud">на живо</span></span>}
              />
              <div className="grid grid-cols-3 gap-2 text-center">
                <EliChislo value={eliDials} label="Набирания" color="#d9a74a" />
                <EliChislo value={eliTalks} label="Разговори" color="#35c08c" />
                <EliChislo value={eliPickupPct == null ? "—" : `${eliPickupPct}%`} label="Вдигат" color="#e5c069" />
              </div>
              {eliPickupPct != null && (
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border-default)]" role="presentation">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(2, eliPickupPct)}%`, background: "#e5c069" }} />
                </div>
              )}
              <p className="mt-3 text-[11px] text-[var(--color-text-tertiary)]">Автоматичните набирания и истинските разговори от полунощ насам.</p>
              <Link href="/admin/zvanene" className="cc-btn mt-auto w-full justify-center pt-2.5 text-[13px]">
                <PhoneCall className="h-4 w-4" strokeWidth={1.75} /> Към звъненето
              </Link>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="cc-panel p-5">
              <SekciaGlava icon={BarChart3} title="Етапи на сделките" right={`${active.length} активни`} />
              <PipelineBars segments={pipelineSegments} />
            </div>
            <div className="cc-panel p-5">
              <SekciaGlava icon={PieChart} title="Източници на лидове" right="всичко" />
              {sourceSlices.length > 0 ? (
                <DonutChart slices={sourceSlices} centerValue={String(active.length)} centerLabel="лидове" />
              ) : (
                <p className="text-sm text-[var(--color-text-tertiary)]">Няма данни още</p>
              )}
            </div>
          </div>

          {topOpportunities.length > 0 && (
            <div className="cc-panel p-5">
              <SekciaGlava icon={Star} title="Топ възможности" right="най-близо до сделка" />
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
                {topOpportunities.map((c) => (
                  <Link key={c.id} href={`/admin/clients/${c.id}`} className="cc-navcard block p-3">
                    <p className="mb-1 font-mono text-[9px] uppercase tracking-wider" style={{ color: STAGE_COLOR[c.stage] }}>
                      {STAGE_LABEL[c.stage]}
                    </p>
                    <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">{c.full_name || c.email || "—"}</p>
                    {c.company && <p className="truncate text-[11px] text-[var(--color-text-tertiary)]">{c.company}</p>}
                    {c.deal_value_eur != null && Number(c.deal_value_eur) > 0 && (
                      <p className="mt-2 font-mono text-sm font-bold" style={{ color: "#35c08c" }}>
                        €{Number(c.deal_value_eur).toLocaleString("bg-BG")}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ─── Доставка (оферти → проекти) ─────────────────────────────── */}
        <section aria-label="Доставка">
          <h2 className="hud mb-3">Доставка · оферти → проекти</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard label="Отворени оферти" value={openOffers.length} hint={formatMoney(openOffersSum)} color="#e5c069" href="/admin/offers" />
            <KpiCard label="Активни проекти" value={activeProjects.length} hint={formatMoney(activeProjectsSum)} color="#d9a74a" href="/admin/projects" />
            <KpiCard label="Закъсняващи проекти" value={lateProjects} hint="минал краен срок" color={lateProjects > 0 ? "#e2574e" : "#35c08c"} href="/admin/projects" />
            <KpiCard label="Приети оферти" value={offersAll.filter((o) => o.status === "accepted").length} hint="станали проекти" color="#35c08c" href="/admin/offers" />
          </div>
        </section>

        {/* ─── Пари: счетоводството YTD и кредитите/падежите една до друга ─ */}
        <section className={`grid gap-4 ${pari ? "xl:grid-cols-2" : ""}`} aria-label="Пари">
          <div className="cc-panel p-5">
            <SekciaGlava icon={Receipt} title="Счетоводство · от началото на годината" right={`от ${startOfYearDate}`} />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
              <KpiCard label="Приход" value={formatMoney(revenueYtd)} hint={`от ${startOfYearDate}`} color="#e5c069" href="/admin/accounting" />
              <KpiCard label="Получени" value={formatMoney(receivedYtd)} hint="YTD плащания" color="#35c08c" href="/admin/payments" />
              <KpiCard label="Повтарящ се / мес" value={formatMoney(totalMrr)} hint={`GPS ${formatMoney(gpsMrr)} · абонаменти ${formatMoney(subsMrr)}`} color="#35c08c" href="/admin/recurring" />
              <KpiCard label="Разходи" value={formatMoney(expensesYtd)} hint="YTD разходи" color="#e08a3c" href="/admin/expenses" />
              <KpiCard label="Печалба" value={formatMoney(profitYtd)} hint="YTD получени − разходи" color={profitYtd >= 0 ? "#35c08c" : "#e2574e"} href="/admin/accounting" />
              <KpiCard label="Неплатени" value={formatMoney(unpaidInvoicesTotal)} hint="чакащи фактури" color="#e08a3c" href="/admin/invoices" />
              <KpiCard label="GPS YTD" value={formatMoney(gpsRevenueYtd)} hint={`${gpsInvoicesYtd.length} фактури · ${gpsOpenYtd} чакат`} color="#d9a74a" href="/admin/gps" />
              <KpiCard label="Meta лидове YTD" value={metaLeadsYtd || "—"} hint={`Разход: ${metaSpendHint} · отделни валути`} color="#1877F2" href="/admin/meta-ads" />
            </div>
          </div>

          {pari && (
            <div className="cc-panel p-5" style={redSignals.length > 0 ? { borderColor: "rgba(226, 87, 78, 0.4)" } : undefined}>
              <SekciaGlava icon={Landmark} title="Пари · кредити, падежи, теглено в брой" right={<Link href="/admin/pari" className="hud hover:text-[var(--color-accent-cyan)]">всичко →</Link>} />
              <div className="grid grid-cols-2 gap-3">
                <KpiCard label="Дълг общо" value={formatMoney(pari.totals.payableCompany + pari.totals.payablePersonal)} hint={`фирма ${formatMoney(pari.totals.payableCompany)} · лично ${formatMoney(pari.totals.payablePersonal)}`} color="#e08a3c" href="/admin/pari" />
                <KpiCard label="Плащания до 7 дни" value={formatMoney(pariSoon)} hint={`${pari.upcoming.filter((u) => u.daysLeft <= 7).length} падежа · вноски ${formatMoney(pari.totals.installmentsCompany + pari.totals.installmentsPersonal)}/мес`} color={pariSoon > 0 ? "#e5c069" : "#35c08c"} href="/admin/pari" />
                <KpiCard label="Ни дължат" value={formatMoney(pari.totals.receivable)} hint={pari.totals.potential > 0 ? `+ ${formatMoney(pari.totals.potential)} за договаряне` : "вземания по договори"} color="#35c08c" href="/admin/pari" />
                <KpiCard label="Теглени в брой" value={formatMoney(pariFocus?.cashWithdrawn ?? 0)} hint={pariFocus ? `${pariFocus.month} · от клиенти ${formatMoney(pariFocus.clientIncome)}` : "—"} color={(pariFocus?.cashWithdrawn ?? 0) > 1000 ? "#e2574e" : "#d9a74a"} href="/admin/pari" />
              </div>
              {redSignals.length > 0 && (
                <p className="mt-3 flex items-start gap-2 rounded-md px-3 py-2 text-xs" style={{ color: "#e2574e", background: "rgba(226, 87, 78, 0.08)" }}>
                  <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>
                    {redSignals.map((s) => s.title).join(" · ")}{" "}
                    <Link href="/admin/pari" className="underline">виж</Link>
                  </span>
                </p>
              )}
            </div>
          )}
        </section>

        {/* ─── Бързо към ───────────────────────────────────────────────── */}
        <section className="cc-panel p-5" aria-label="Бързо към">
          <h2 className="hud mb-3">Бързо към</h2>
          <div className="space-y-3">
            <BarzoRed title="CRM ядро">
              <NavChip href="/admin/clients" label="Клиенти" hint="всички контакти" />
              <NavChip href="/admin/new-leads" label="Нови лидове" hint={`72ч · ${newLeads72h}`} />
              <NavChip href="/admin/bookings" label="Срещи" hint={`${upcomingBookings.length} предстоящи`} />
              <NavChip href="/admin/leads" label="Meta лидове" hint={contactsRes.error ? "не се зареди" : netarseniMeta > 0 ? `${netarseniMeta} нетърсени` : "всички потърсени"} alert={!!contactsRes.error || netarseniMeta > 0} />
              <NavChip href="/admin/email" label="Имейли" hint="прати към клиент" />
              <NavChip href="/admin/ads" label="Реклами" hint="Meta кампании" />
            </BarzoRed>
            <BarzoRed title="Продажби и счетоводство">
              <NavChip href="/admin/follow-up" label="Sales follow-up" hint={needToHearToday > 0 ? `${needToHearToday} за чуване днес` : "всичко чисто"} alert={needToHearToday > 0} />
              <NavChip href="/admin/accounting" label="Счетоводно табло" hint="приходи и плащания" />
              <NavChip href="/admin/invoices" label="Фактури" hint={awaitingPaymentCount > 0 ? `${awaitingPaymentCount} чакат плащане` : "всичко платено"} />
              <NavChip href="/admin/manual-review" label="Ръчна проверка" hint={manualReviewOpen > 0 ? `${manualReviewOpen} отворени` : "чисто"} alert={manualReviewOpen > 0} />
              <NavChip href="/admin/expenses" label="Разходи" hint="към доставчици" />
              <NavChip href="/admin/recurring" label="Абонаменти" hint={subsActive.length > 0 ? `${subsActive.length} активни · ${formatMoney(subsMrr)}/мес` : "месечни услуги"} />
              <NavChip href="/admin/gps" label="GPS устройства" hint={gpsActive.length > 0 ? `${gpsActive.length} активни · ${formatMoney(gpsMrr)}/мес` : "монтажи, история"} />
              <NavChip href="/admin/documents" label="Документи" hint="фактури, OCR" />
              <NavChip href="/admin/meta-ads" label="Meta анализ" hint="реклами днес" />
            </BarzoRed>
            <BarzoRed title="Канали и автоматизация">
              <NavChip href="/admin/social" label="Социални мрежи" hint="скелет · готов за свързване" />
              <NavChip href="/admin/chatbots" label="Чатботове" hint="база знания + сесии" />
              <NavChip href="/admin/whatsapp" label="WhatsApp" hint="inbox · очаква верификация" />
              <NavChip href="/admin/demo" label="Demo за клиенти" hint="публични мостри" />
            </BarzoRed>
          </div>
        </section>
      </div>
    </div>
  );
}

// ── Екипът · продажби: кои 5 числа и как изглеждат ──────────────────────
const EKIP_KLUCHOVE: DashKpi["key"][] = ["liidove", "nabirania", "zapisani", "showup", "sdelki"];

const EKIP_IKONA: Record<DashKpi["key"], LucideIcon> = {
  liidove: Users,
  nabirania: PhoneCall,
  vdignali: PhoneCall,
  zapisani: CalendarPlus,
  showup: UserCheck,
  sdelki: Handshake,
};

const EKIP_CVYAT: Record<DashKpi["key"], string> = {
  liidove: "#338ced",
  nabirania: "#d9a74a",
  vdignali: "#d9a74a",
  zapisani: "#c98e5a",
  showup: "#35c08c",
  sdelki: "#e5c069",
};

/** Серията за мини-тенденцията — от редовете „По дни“ (най-новият ден идва пръв → обръщаме). Като в KpiTiles. */
function ekipSeriya(key: DashKpi["key"], dni: DashDenRed[]): (number | null)[] {
  const r = [...dni].reverse();
  switch (key) {
    case "liidove":
      return r.map((d) => d.liidove);
    case "nabirania":
      return r.map((d) => d.nabirania);
    case "vdignali":
      return r.map((d) => (d.nabirania > 0 ? (100 * d.vdignali) / d.nabirania : null));
    case "zapisani":
      return r.map((d) => d.zapisani);
    case "showup":
      return r.map((d) => {
        const n = d.provedeni + d.neDoshli;
        return n > 0 ? (100 * d.provedeni) / n : null;
      });
    case "sdelki":
      return r.map((d) => d.sdelki);
  }
}

/** „По човек“ под плочките на екипа — същите EOD числа като /ekip/dashboard, без пари. */
function EkipPoChovek({ redove }: { redove: TabloChovekRed[] }) {
  const kol: Array<{ k: keyof Omit<TabloChovekRed, "key" | "ime" | "bezRabota">; label: string; title: string }> = [
    { k: "nabirania", label: "Набирания", title: "Всички обаждания" },
    { k: "vdignali", label: "Вдигнали", title: "Човекът е вдигнал" },
    { k: "razgovori", label: "Разговори", title: "Истински разговор" },
    { k: "zapisani", label: "Записани", title: "Срещи, записани от него" },
    { k: "doshli", label: "Дошли", title: "Проведени срещи, които той е водил" },
    { k: "sdelki", label: "Сделки", title: "Затворени сделки" },
  ];
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-[var(--color-text-tertiary)]">
            <th className="py-2 pr-3 font-medium">По човек</th>
            {kol.map((c) => (
              <th key={c.k} className="px-2 py-2 text-right font-medium" title={c.title}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {redove.map((r) => (
            <tr key={r.key} className={`border-t border-[var(--color-border-default)]${r.bezRabota ? " opacity-60" : ""}`}>
              <td className="py-2 pr-3">
                <Link href={`/ekip/dashboard?kto=${encodeURIComponent(r.key)}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-accent-cyan)]">
                  {r.ime}
                </Link>
                {r.bezRabota && <span className="ml-1.5 text-[11px] text-[var(--color-text-tertiary)]">без работа за 7 дни</span>}
              </td>
              {kol.map((c) => (
                <td key={c.k} className="px-2 py-2 text-right font-mono tabular-nums" style={r[c.k] === 0 ? { color: "var(--color-text-tertiary)" } : undefined}>
                  {num(r[c.k])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Дребните части на страницата ─────────────────────────────────────────

function SekciaGlava({ icon: Icon, iconColor, title, sub, right }: { icon: LucideIcon; iconColor?: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 font-display text-base font-semibold">
          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} style={{ color: iconColor ?? "var(--color-accent-cyan)" }} /> {title}
        </h3>
        {sub && <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">{sub}</p>}
      </div>
      {right != null && (typeof right === "string" ? <span className="hud">{right}</span> : right)}
    </div>
  );
}

function EliChislo({ value, label, color }: { value: number | string; label: string; color: string }) {
  return (
    <div>
      <p className="cc-kpi-value font-mono text-2xl font-bold tabular-nums" style={{ "--kpi": color } as CSSProperties}>{value}</p>
      <p className="hud mt-1">{label}</p>
    </div>
  );
}

/** Ред в списъците „Днес и утре“ / „Просрочени“: икона, име, пояснение, час вдясно. */
function Red({ href, icon: Icon, ton, title, sub, right }: { href?: string; icon: LucideIcon; ton?: string; title: string; sub: string; right: ReactNode }) {
  const cls = "flex items-center gap-3 rounded-lg border border-[var(--color-border-default)] px-3 py-2.5 transition";
  const style: CSSProperties = ton ? { borderLeft: `3px solid ${ton}` } : {};
  const inner = (
    <>
      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} style={{ color: ton ?? "var(--color-accent-cyan)" }} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">{title}</p>
        <p className="truncate text-[11px] text-[var(--color-text-tertiary)]">{sub}</p>
      </div>
      <div className="shrink-0 text-right">{right}</div>
    </>
  );
  return href ? (
    <Link href={href} className={`${cls} hover:border-[var(--color-accent-cyan)]/50`} style={style}>
      {inner}
    </Link>
  ) : (
    <div className={cls} style={style}>
      {inner}
    </div>
  );
}

function BarzoRed({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-start">
      <p className="hud w-52 shrink-0 pt-2">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function NavChip({ href, label, hint, alert }: { href: string; label: string; hint: string; alert?: boolean }) {
  const Icon = NAV_ICON[href] ?? LayoutDashboard;
  return (
    <Link href={href} className="cc-chip transition hover:border-[var(--color-accent-cyan)]/50" title={`${label} · ${hint}`}>
      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent-cyan)]" strokeWidth={1.75} />
      <b>{label}</b>
      <span className="text-[var(--color-text-tertiary)]" style={alert ? { color: "#e2574e" } : undefined}>{hint}</span>
    </Link>
  );
}

function formatBookingTime(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tgt = new Date(d);
  tgt.setHours(0, 0, 0, 0);
  const diff = Math.floor((tgt.getTime() - today.getTime()) / DAY_MS);
  const time = d.toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" });
  if (diff === 0) return `днес ${time}`;
  if (diff === 1) return `утре ${time}`;
  return `${d.toLocaleDateString("bg-BG", { day: "2-digit", month: "short" })} ${time}`;
}

function formatFollowup(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tgt = new Date(d);
  tgt.setHours(0, 0, 0, 0);
  const diff = Math.floor((tgt.getTime() - today.getTime()) / DAY_MS);
  const time = d.toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit" });
  if (diff === 0) return `днес ${time}`;
  if (diff === 1) return `утре ${time}`;
  if (diff === -1) return `вчера ${time}`;
  if (diff < 0) return `преди ${Math.abs(diff)} дни`;
  return d.toLocaleDateString("bg-BG", { day: "2-digit", month: "short" }) + " " + time;
}
