import { createServiceClient } from "@/lib/supabase/service";
import { defaultDueDate } from "./invoice-reminders-rules";
import { phoneVariants } from "@/lib/contacts/repository";
import { alignStage, alignStatus, dayKey, nextWorkingDayAt } from "@/lib/contacts/followup";
import type { ContactStage, FollowupStatus } from "@/lib/contacts/types";
import { evaluatePaymentMatch, invoiceStatusAfterPayment, type MatchConfidence } from "./match";
import { ePovtorenZapis, sameInstant, stampMsgsForMove } from "./booking-status";
import { pazenMeetLink, readZamrazenCloser, slejRawPayload, zamraziCloser } from "@/lib/team/sreshta-closer-rules";
import { KAMPANIA_KEY, type KampaniaSleda } from "@/lib/team/kampania-rules";
import { toEur, convertWith, fxColumns } from "./fx";
import { INVOICE_STATUSES, type InvoiceStatus } from "./types";
import {
  MAX_DOC_BYTES,
  buildDocumentKey,
  decodeBase64,
  isLocalPath,
  removeDocumentBlob,
  uploadDocumentBlob,
} from "./storage";
import { tgNotify } from "@/lib/notifications/telegram";
import {
  resolvePeriod,
  computeAccountingMetrics,
  type InvoiceLike,
  type PaymentLike,
  type ExpenseLike,
} from "./accounting-metrics";
import type {
  ActivityInput,
  InvoiceInput,
  PaymentInput,
  ManualReviewInput,
  RecurringServiceInput,
  MatchPaymentInput,
  UpsertResult,
  ExpenseInput,
  DocumentInput,
  MetaAdsReportInput,
  OfferInput,
  ProjectInput,
  OfferStatus,
  ProjectStatus,
  ProjectTaskStatus,
  InsightInput,
  InsightStatus,
  AgentRuleInput,
} from "./types";

type Sb = ReturnType<typeof createServiceClient>;

// ── shared helper ──────────────────────────────────────────────────────────
async function logActivity(
  sb: Sb,
  args: {
    contact_id: string;
    type: string;
    title: string;
    body?: string | null;
    occurred_at?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await sb.from("contact_activities").insert({
    contact_id: args.contact_id,
    activity_type: args.type,
    title: args.title,
    body: args.body ?? null,
    occurred_at: args.occurred_at ?? new Date().toISOString(),
    metadata: args.metadata ?? null,
    created_by: "hermes",
  });
}

// ── activity (unified Gmail→CRM / manual write) ─────────────────────────────
export interface ActivityResult {
  contact_id: string | null;
  activity_id: string | null;
  created: boolean;
  error: string | null;
}

export async function recordActivity(input: ActivityInput): Promise<ActivityResult> {
  const sb = createServiceClient();
  const email = input.email?.trim().toLowerCase() || null;
  const phone = input.phone?.trim() || null;
  if (!email && !phone && !input.contact_id) {
    return { contact_id: null, activity_id: null, created: false, error: "email, phone or contact_id required" };
  }

  // Resolve the contact: an explicit contact_id wins (Hermes set-stage / set-followup /
  // add-note); otherwise find-or-create by email, then phone.
  let existing: { id: string } | null = null;
  if (input.contact_id) {
    const { data } = await sb.from("contacts").select("id").eq("id", input.contact_id).maybeSingle();
    if (!data) {
      return { contact_id: null, activity_id: null, created: false, error: "contact_id not found" };
    }
    existing = data;
  }
  if (!existing && email) {
    const { data } = await sb.from("contacts").select("id").eq("email", email).maybeSingle();
    existing = data;
  }
  if (!existing && phone) {
    // Един номер в два формата (0888… / +359888…) е един човек — иначе Хермес
    // прави втори картон на човека, който попъпът вече е записал.
    const { data } = await sb
      .from("contacts")
      .select("id")
      .in("phone", phoneVariants(phone))
      .order("created_at", { ascending: true })
      .limit(1);
    existing = data?.[0] ?? null;
  }

  let contactId: string;
  if (existing) {
    contactId = existing.id;
  } else {
    const { data, error } = await sb
      .from("contacts")
      .insert({
        full_name: input.full_name ?? null,
        email,
        phone,
        company: input.company ?? null,
        stage: input.stage ?? "lead",
        source: "hermes",
      })
      .select("id")
      .single();
    if (error || !data) {
      return { contact_id: null, activity_id: null, created: false, error: error?.message ?? "insert failed" };
    }
    contactId = data.id;
  }

  // Текущото състояние — правилата по-долу стъпват на него.
  const { data: currentRow } = await sb
    .from("contacts")
    .select("stage, followup_status, next_followup_at, last_heard_from_at")
    .eq("id", contactId)
    .maybeSingle();
  const current = {
    stage: ((currentRow?.stage as ContactStage | undefined) ?? input.stage ?? "lead") as ContactStage,
    followup_status: (currentRow?.followup_status as FollowupStatus | null | undefined) ?? null,
    next_followup_at: (currentRow?.next_followup_at as string | null | undefined) ?? null,
    last_heard_from_at: (currentRow?.last_heard_from_at as string | null | undefined) ?? null,
  };

  // Explicit patches (Hermes overrides; only fields actually provided).
  const patch: Record<string, unknown> = {};
  if (input.full_name) patch.full_name = input.full_name;
  if (input.company !== undefined) patch.company = input.company;
  if (input.stage) patch.stage = input.stage;
  if (input.followup_status) patch.followup_status = input.followup_status;
  if (input.next_followup_at) patch.next_followup_at = input.next_followup_at;
  if (input.mark_heard) patch.last_heard_from_at = new Date().toISOString();
  if (input.notes !== undefined) patch.notes = input.notes;
  if (input.deal_value_eur !== undefined) patch.deal_value_eur = input.deal_value_eur;

  /**
   * Правилата, които държат картона верен без ръчна работа.
   *
   * Досега Хермес записваше обаждането като активност, а полетата за
   * проследяване оставаха както са били: лийдът си стоеше „lead" след три
   * разговора, „изпратена оферта" стоеше при етап „contacted", а обещаното
   * обаждане стоеше „просрочено" завинаги, защото никой не му пипаше датата.
   * Сутрешният имейл показваше 49 просрочени, от които повечето отдавна
   * направени.
   */
  const isAttempt = input.activity_type === "call" || input.activity_type === "meeting";
  if (isAttempt) {
    const at = input.occurred_at ? new Date(input.occurred_at) : new Date();
    const now = new Date();
    const fs = input.followup_status ?? null;
    // Чут е човекът, с когото има среща, или чието състояние след обаждането
    // казва, че е отговорил: чака обратна връзка, заинтересован, не иска…
    // „да се обади" и „изпратен имейл" значат, че не сме го хванали.
    const heard =
      input.mark_heard === true ||
      input.activity_type === "meeting" ||
      (fs !== null && fs !== "needs_call" && fs !== "sent_email");

    if (heard && !patch.last_heard_from_at) {
      // Бъдеща среща също е контакт — но „чут" не може да е в бъдещето.
      const heardAt = at.getTime() > now.getTime() ? now : at;
      const prev = current.last_heard_from_at ? new Date(current.last_heard_from_at).getTime() : 0;
      if (heardAt.getTime() >= prev) patch.last_heard_from_at = heardAt.toISOString();
    }

    // Обаждане или среща на лийд — вече е „контактуван".
    if (!input.stage && current.stage === "lead") patch.stage = "contacted";

    // Обещаното обаждане е изпълнено, ако опитът е на деня му или след него.
    // Чут → напомнянето си е свършило работата. Нечут („не вдига", „в среща е")
    // → не изчезва тихо, а се мести на следващата работна сутрин.
    if (!input.next_followup_at && current.next_followup_at && dayKey(current.next_followup_at) <= dayKey(at)) {
      patch.next_followup_at = heard ? null : nextWorkingDayAt(at).toISOString();
      if (!heard && !fs) patch.followup_status = "needs_call";
    }
  }

  // Статусът дърпа етапа напред: „изпратена оферта" при lead е противоречие.
  // Само напред, никога назад; спечелен и загубен не се пипат.
  if (input.followup_status && !input.stage) {
    const base = (patch.stage as ContactStage | undefined) ?? current.stage;
    const aligned = alignStage(base, input.followup_status);
    if (aligned !== base) patch.stage = aligned;
  }
  // Спечеленият няма „да се обади" — статусът му се чисти.
  {
    const finalStage = ((patch.stage as ContactStage | undefined) ?? current.stage) as ContactStage;
    const finalStatus = (patch.followup_status as FollowupStatus | undefined) ?? current.followup_status;
    if (alignStatus(finalStage, finalStatus) !== finalStatus) patch.followup_status = null;
  }

  if (Object.keys(patch).length > 0) {
    await sb.from("contacts").update(patch).eq("id", contactId);
  }

  // Optionally log an activity (idempotent on dedupe_key).
  if (!input.activity_type || !input.title) {
    return { contact_id: contactId, activity_id: null, created: false, error: null };
  }
  if (input.dedupe_key) {
    const { data: dup } = await sb
      .from("contact_activities")
      .select("id")
      .eq("contact_id", contactId)
      .eq("activity_type", input.activity_type)
      .contains("metadata", { dedupe_key: input.dedupe_key })
      .maybeSingle();
    if (dup) return { contact_id: contactId, activity_id: dup.id, created: false, error: null };
  }
  const metadata = {
    ...(input.metadata ?? {}),
    ...(input.dedupe_key ? { dedupe_key: input.dedupe_key } : {}),
  };
  const { data: act, error: actErr } = await sb
    .from("contact_activities")
    .insert({
      contact_id: contactId,
      activity_type: input.activity_type,
      title: input.title,
      body: input.body ?? null,
      occurred_at: input.occurred_at ?? new Date().toISOString(),
      metadata,
      created_by: input.created_by ?? "hermes",
    })
    .select("id")
    .single();
  if (actErr) return { contact_id: contactId, activity_id: null, created: false, error: actErr.message };
  return { contact_id: contactId, activity_id: act?.id ?? null, created: true, error: null };
}

// ── invoices ────────────────────────────────────────────────────────────────
async function findExistingInvoice(sb: Sb, input: InvoiceInput): Promise<{ id: string } | null> {
  if (input.source_email_id) {
    const { data } = await sb.from("invoices").select("id").eq("source_email_id", input.source_email_id).maybeSingle();
    if (data) return data;
  }
  if (input.invoice_number) {
    const { data } = await sb
      .from("invoices")
      .select("id")
      .eq("invoice_number", input.invoice_number)
      .eq("invoice_type", input.invoice_type)
      .maybeSingle();
    if (data) return data;
  }
  if (input.dedupe_key) {
    const { data } = await sb.from("invoices").select("id").eq("dedupe_key", input.dedupe_key).maybeSingle();
    if (data) return data;
  }
  return null;
}

export interface InvoiceAudit {
  currency: string;
  amount_gross: number | null;
  original_amount: number | null;
  original_currency: string | null;
  fx_rate: number | null;
  fx_source: string | null;
}

export async function upsertInvoice(
  input: InvoiceInput
): Promise<UpsertResult & { contact_id: string | null; audit: InvoiceAudit | null }> {
  const sb = createServiceClient();

  // Resolve the contact so the invoice shows up on the contact profile.
  let contactId = input.contact_id ?? null;
  if (!contactId && input.client_email) {
    const { data } = await sb.from("contacts").select("id").eq("email", input.client_email.toLowerCase()).maybeSingle();
    if (data) contactId = data.id;
  }

  const existing = await findExistingInvoice(sb, input);
  if (existing) return { id: existing.id, created: false, error: null, contact_id: contactId, audit: null };

  const status = input.status ?? (input.source === "manual" ? "draft" : "awaiting_payment");
  // Everything is stored in EUR; the original currency/amount/rate is preserved.
  const fx = toEur(input.amount_gross, input.currency, input.fx_rate);
  const fxCols = fxColumns(fx);
  const row = {
    contact_id: contactId,
    client_name: input.client_name ?? null,
    client_email: input.client_email ?? null,
    invoice_number: input.invoice_number ?? null,
    invoice_type: input.invoice_type,
    issue_date: input.issue_date ?? null,
    // Без падеж никой не напомня (одит 24.10.2026: 8 от 11 неплатени бяха без) —
    // по подразбиране издаване + 7 дни.
    due_date: input.due_date ?? defaultDueDate(input.issue_date),
    amount_net: convertWith(input.amount_net, fx.fx_rate),
    amount_gross: fx.amount_eur,
    vat_amount: convertWith(input.vat_amount, fx.fx_rate),
    currency: "EUR",
    ...fxCols,
    service_type: input.service_type ?? null,
    status,
    source: input.source,
    source_email_id: input.source_email_id ?? null,
    source_pdf_name: input.source_pdf_name ?? null,
    recurring_service_id: input.recurring_service_id ?? null,
    notes: input.notes ?? null,
    dedupe_key: input.dedupe_key ?? null,
  };

  const { data, error } = await sb.from("invoices").insert(row).select("id").single();
  if (error || !data) {
    const again = await findExistingInvoice(sb, input);
    if (again) return { id: again.id, created: false, error: null, contact_id: contactId, audit: null };
    return { id: null, created: false, error: error?.message ?? "insert failed", contact_id: contactId, audit: null };
  }

  if (contactId) {
    const label = `Фактура ${input.invoice_number ?? ""}`.trim() + ` · ${input.invoice_type}`;
    await logActivity(sb, {
      contact_id: contactId,
      type: "invoice",
      title: label,
      body: input.notes ?? null,
      metadata: { dedupe_key: `invoice:${data.id}`, invoice_id: data.id, amount_gross: fx.amount_eur, currency: "EUR", status },
    }).catch(() => {});
  } else if (input.client_email || input.client_name) {
    // Surface unlinked invoices so they get attached to a profile.
    await createManualReviewItem({
      type: "missing_contact",
      title: `Фактура без контакт: ${input.client_name ?? input.client_email ?? input.invoice_number ?? "?"}`,
      description: `Свържи фактура ${input.invoice_number ?? data.id} към контакт в CRM.`,
      related_invoice_id: data.id,
      severity: "low",
    }).catch(() => {});
  }

  return {
    id: data.id,
    created: true,
    error: null,
    contact_id: contactId,
    audit: { currency: "EUR", amount_gross: fx.amount_eur, ...fxCols },
  };
}

// ── payments ──────────────────────────────────────────────────────────────
async function findExistingPayment(sb: Sb, input: PaymentInput): Promise<{ id: string } | null> {
  if (input.source_email_id) {
    const { data } = await sb.from("payments").select("id").eq("source_email_id", input.source_email_id).maybeSingle();
    if (data) return data;
  }
  if (input.dedupe_key) {
    const { data } = await sb.from("payments").select("id").eq("dedupe_key", input.dedupe_key).maybeSingle();
    if (data) return data;
  }
  return null;
}

export async function upsertPayment(input: PaymentInput): Promise<UpsertResult> {
  const sb = createServiceClient();

  const existing = await findExistingPayment(sb, input);
  if (existing) return { id: existing.id, created: false, error: null };

  const fx = toEur(input.amount, input.currency, input.fx_rate);
  const row = {
    contact_id: input.contact_id ?? null,
    invoice_id: input.invoice_id ?? null,
    amount: fx.amount_eur ?? input.amount,
    currency: "EUR",
    ...fxColumns(fx),
    paid_at: input.paid_at ?? null,
    counterparty_name: input.counterparty_name ?? null,
    payment_reference_redacted: input.payment_reference_redacted ?? null,
    bank_statement_file: input.bank_statement_file ?? null,
    match_confidence: input.match_confidence ?? null,
    match_status: input.match_status,
    source: input.source,
    source_email_id: input.source_email_id ?? null,
    notes: input.notes ?? null,
    dedupe_key: input.dedupe_key ?? null,
  };

  const { data, error } = await sb.from("payments").insert(row).select("id").single();
  if (error || !data) {
    const again = await findExistingPayment(sb, input);
    if (again) return { id: again.id, created: false, error: null };
    return { id: null, created: false, error: error?.message ?? "insert failed" };
  }

  if (input.contact_id) {
    await logActivity(sb, {
      contact_id: input.contact_id,
      type: "payment_received",
      title: `Плащане ${fx.amount_eur ?? input.amount} EUR`,
      metadata: { dedupe_key: `payment:${data.id}`, payment_id: data.id, match_status: input.match_status },
    }).catch(() => {});
  }

  return { id: data.id, created: true, error: null };
}

// ── manual review ───────────────────────────────────────────────────────────
export async function createManualReviewItem(input: ManualReviewInput): Promise<UpsertResult> {
  const sb = createServiceClient();
  const dedupe =
    input.dedupe_key ??
    `mr:${input.type}:${input.related_invoice_id ?? "-"}:${input.related_payment_id ?? "-"}:${input.related_contact_id ?? "-"}`;

  const { data: existing } = await sb
    .from("manual_review_items")
    .select("id")
    .eq("dedupe_key", dedupe)
    .in("status", ["open", "needs_user", "blocked"])
    .maybeSingle();
  if (existing) return { id: existing.id, created: false, error: null };

  const { data, error } = await sb
    .from("manual_review_items")
    .insert({
      type: input.type,
      title: input.title,
      description: input.description ?? null,
      related_contact_id: input.related_contact_id ?? null,
      related_invoice_id: input.related_invoice_id ?? null,
      related_payment_id: input.related_payment_id ?? null,
      severity: input.severity,
      status: "open",
      dedupe_key: dedupe,
      payload: input.payload ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    const { data: again } = await sb
      .from("manual_review_items")
      .select("id")
      .eq("dedupe_key", dedupe)
      .in("status", ["open", "needs_user", "blocked"])
      .maybeSingle();
    if (again) return { id: again.id, created: false, error: null };
    return { id: null, created: false, error: error?.message ?? "insert failed" };
  }
  if (input.severity === "high") await tgNotify.reviewNeeded(input.title);
  return { id: data.id, created: true, error: null };
}

// ── recurring services ──────────────────────────────────────────────────────
export async function upsertRecurringService(input: RecurringServiceInput): Promise<UpsertResult> {
  const sb = createServiceClient();

  const { data: existing } = await sb
    .from("recurring_services")
    .select("id")
    .eq("contact_id", input.contact_id)
    .eq("service_type", input.service_type)
    .maybeSingle();

  if (existing) {
    const patch: Record<string, unknown> = {};
    if (input.amount !== undefined) patch.amount = input.amount;
    if (input.currency !== undefined) patch.currency = input.currency;
    if (input.billing_period !== undefined) patch.billing_period = input.billing_period;
    if (input.billing_day !== undefined) patch.billing_day = input.billing_day;
    if (input.active !== undefined) patch.active = input.active;
    if (input.excluded_from_auto_send !== undefined) patch.excluded_from_auto_send = input.excluded_from_auto_send;
    if (input.excluded_reason !== undefined) patch.excluded_reason = input.excluded_reason;
    if (input.started_at !== undefined) patch.started_at = input.started_at;
    if (input.ended_at !== undefined) patch.ended_at = input.ended_at;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (Object.keys(patch).length > 0) {
      await sb.from("recurring_services").update(patch).eq("id", existing.id);
    }
    return { id: existing.id, created: false, error: null };
  }

  const { data, error } = await sb
    .from("recurring_services")
    .insert({
      contact_id: input.contact_id,
      service_type: input.service_type,
      amount: input.amount ?? null,
      currency: input.currency ?? "EUR",
      billing_period: input.billing_period ?? "monthly",
      billing_day: input.billing_day ?? null,
      active: input.active ?? true,
      excluded_from_auto_send: input.excluded_from_auto_send ?? false,
      excluded_reason: input.excluded_reason ?? null,
      started_at: input.started_at ?? null,
      ended_at: input.ended_at ?? null,
      notes: input.notes ?? null,
    })
    .select("id")
    .single();
  if (error || !data) return { id: null, created: false, error: error?.message ?? "insert failed" };
  return { id: data.id, created: true, error: null };
}

// ── match payment → invoice ─────────────────────────────────────────────────
export interface MatchPaymentResult {
  ok: boolean;
  decision: "auto_match" | "manual_review";
  confidence: MatchConfidence;
  signal_count: number;
  reasons: string[];
  blockers: string[];
  payment_id: string;
  invoice_id?: string;
  invoice_status?: "paid" | "partially_paid";
  manual_review_id?: string;
  error?: string;
}

export async function matchPayment(input: MatchPaymentInput): Promise<MatchPaymentResult> {
  const sb = createServiceClient();

  const { data: payment } = await sb.from("payments").select("*").eq("id", input.payment_id).maybeSingle();
  if (!payment) {
    return {
      ok: false,
      decision: "manual_review",
      confidence: "low",
      signal_count: 0,
      reasons: [],
      blockers: ["payment_not_found"],
      payment_id: input.payment_id,
      error: "payment not found",
    };
  }

  let invoice: Record<string, unknown> | null = null;
  if (input.invoice_id) {
    const { data } = await sb.from("invoices").select("*").eq("id", input.invoice_id).maybeSingle();
    invoice = data;
  }

  const candidateCount = input.candidate_invoice_count ?? (invoice ? 1 : undefined);
  const result = evaluatePaymentMatch(input.signals, { candidateInvoiceCount: candidateCount });

  // Auto-match: only when confident AND we have a concrete invoice to settle.
  if (result.decision === "auto_match" && invoice) {
    const invoiceId = invoice.id as string;
    const newStatus = invoiceStatusAfterPayment(payment.amount as number, invoice.amount_gross as number | null);
    await sb.from("invoices").update({ status: newStatus }).eq("id", invoiceId);

    const contactId = (payment.contact_id as string | null) ?? (invoice.contact_id as string | null) ?? null;
    await sb
      .from("payments")
      .update({
        match_status: "matched",
        match_confidence: result.confidence,
        invoice_id: invoiceId,
        contact_id: contactId,
      })
      .eq("id", payment.id);
    await tgNotify.paymentMatched(
      `${payment.amount} ${(payment.currency as string) ?? "EUR"}`,
      (invoice.invoice_number as string | null) ?? invoiceId
    );

    if (contactId) {
      await logActivity(sb, {
        contact_id: contactId,
        type: "payment_received",
        title: `Плащане засечено към фактура ${invoice.invoice_number ?? invoiceId}`,
        body: `${payment.amount} ${payment.currency} · увереност: ${result.confidence}`,
        metadata: {
          dedupe_key: `match:${payment.id}:${invoiceId}`,
          payment_id: payment.id,
          invoice_id: invoiceId,
          confidence: result.confidence,
        },
      }).catch(() => {});
    }

    return {
      ok: true,
      decision: "auto_match",
      confidence: result.confidence,
      signal_count: result.signalCount,
      reasons: result.reasons,
      blockers: [],
      payment_id: payment.id as string,
      invoice_id: invoiceId,
      invoice_status: newStatus,
    };
  }

  // Manual review path — invoice status is NEVER changed here.
  const blockers =
    result.decision === "auto_match" && !invoice ? [...result.blockers, "no_invoice_provided"] : result.blockers;
  const contactId = (payment.contact_id as string | null) ?? (invoice?.contact_id as string | null) ?? null;
  const ambiguous = candidateCount !== undefined && candidateCount > 1;

  const mr = await createManualReviewItem({
    type: ambiguous ? "ambiguous_pdf" : "payment_match",
    title: `Плащане за ръчна проверка: ${payment.amount} ${payment.currency}${payment.counterparty_name ? " · " + payment.counterparty_name : ""}`,
    description: `Сигнали: ${result.reasons.join(", ") || "няма"}. Причина за ръчна проверка: ${blockers.join(", ") || "—"}.`,
    related_payment_id: payment.id as string,
    related_invoice_id: (invoice?.id as string | undefined) ?? undefined,
    related_contact_id: contactId ?? undefined,
    severity: result.confidence === "medium" ? "medium" : "low",
  });

  if (ambiguous) {
    await sb.from("payments").update({ match_status: "ambiguous" }).eq("id", payment.id);
  }

  return {
    ok: true,
    decision: "manual_review",
    confidence: result.confidence,
    signal_count: result.signalCount,
    reasons: result.reasons,
    blockers,
    payment_id: payment.id as string,
    invoice_id: invoice?.id as string | undefined,
    manual_review_id: mr.id ?? undefined,
  };
}

// ── automation events (audit log) ───────────────────────────────────────────
export async function recordAutomationEvent(input: {
  event_type: string;
  status?: "success" | "failed" | "skipped";
  related_contact_id?: string | null;
  related_invoice_id?: string | null;
  related_payment_id?: string | null;
  related_document_id?: string | null;
  summary?: string;
  detail?: Record<string, unknown>;
  idempotency_key?: string;
}): Promise<{ id: string | null; created: boolean }> {
  const sb = createServiceClient();
  if (input.idempotency_key) {
    const { data } = await sb
      .from("automation_events")
      .select("id")
      .eq("idempotency_key", input.idempotency_key)
      .maybeSingle();
    if (data) return { id: data.id, created: false };
  }
  const { data, error } = await sb
    .from("automation_events")
    .insert({
      event_type: input.event_type,
      status: input.status ?? "success",
      related_contact_id: input.related_contact_id ?? null,
      related_invoice_id: input.related_invoice_id ?? null,
      related_payment_id: input.related_payment_id ?? null,
      related_document_id: input.related_document_id ?? null,
      summary: input.summary ?? null,
      detail: input.detail ?? null,
      idempotency_key: input.idempotency_key ?? null,
    })
    .select("id")
    .single();
  if (error || !data) return { id: null, created: false };
  return { id: data.id, created: true };
}

// ── expenses ────────────────────────────────────────────────────────────────
async function findExistingExpense(sb: Sb, input: ExpenseInput): Promise<{ id: string } | null> {
  if (input.source_email_id) {
    const { data } = await sb.from("expenses").select("id").eq("source_email_id", input.source_email_id).maybeSingle();
    if (data) return data;
  }
  if (input.dedupe_key) {
    const { data } = await sb.from("expenses").select("id").eq("dedupe_key", input.dedupe_key).maybeSingle();
    if (data) return data;
  }
  return null;
}

export async function upsertExpense(input: ExpenseInput): Promise<UpsertResult> {
  const sb = createServiceClient();
  const existing = await findExistingExpense(sb, input);
  if (existing) return { id: existing.id, created: false, error: null };

  const fx = toEur(input.amount_gross, input.currency, input.fx_rate);
  const { data, error } = await sb
    .from("expenses")
    .insert({
      contact_id: input.contact_id ?? null,
      supplier_name: input.supplier_name ?? null,
      category: input.category,
      description: input.description ?? null,
      invoice_number: input.invoice_number ?? null,
      amount_net: convertWith(input.amount_net, fx.fx_rate),
      amount_gross: fx.amount_eur,
      vat_amount: convertWith(input.vat_amount, fx.fx_rate),
      currency: "EUR",
      ...fxColumns(fx),
      expense_date: input.expense_date ?? null,
      due_date: input.due_date ?? null,
      status: input.status,
      source: input.source,
      source_email_id: input.source_email_id ?? null,
      document_id: input.document_id ?? null,
      notes: input.notes ?? null,
      dedupe_key: input.dedupe_key ?? null,
      is_personal: input.is_personal ?? false,
      paid_by: input.paid_by ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    const again = await findExistingExpense(sb, input);
    if (again) return { id: again.id, created: false, error: null };
    return { id: null, created: false, error: error?.message ?? "insert failed" };
  }
  await recordAutomationEvent({
    event_type: "expense_recorded",
    related_contact_id: input.contact_id ?? null,
    summary: `${input.is_personal ? "Лична покупка" : "Разход"} ${fx.amount_eur ?? "?"} EUR · ${input.supplier_name ?? input.category}`,
    idempotency_key: `expense:${data.id}`,
  }).catch(() => {});
  return { id: data.id, created: true, error: null };
}

// ── documents ────────────────────────────────────────────────────────────────
export async function upsertDocument(
  input: DocumentInput
): Promise<UpsertResult & { contact_id: string | null; warning?: string | null }> {
  const sb = createServiceClient();

  let contactId = input.contact_id ?? null;
  if (!contactId && input.client_email) {
    const { data } = await sb.from("contacts").select("id").eq("email", input.client_email.toLowerCase()).maybeSingle();
    if (data) contactId = data.id;
  }

  if (input.source_email_id) {
    const { data } = await sb.from("documents").select("id").eq("source_email_id", input.source_email_id).maybeSingle();
    if (data) return { id: data.id, created: false, error: null, contact_id: contactId };
  }
  if (input.dedupe_key) {
    const { data } = await sb.from("documents").select("id").eq("dedupe_key", input.dedupe_key).maybeSingle();
    if (data) return { id: data.id, created: false, error: null, contact_id: contactId };
  }

  const linked = !!(contactId || input.invoice_id || input.payment_id || input.expense_id);
  const matchStatus = input.match_status ?? (linked ? "matched" : "unmatched");

  // Съдържанието на файла отива в бъкета; в базата стои само ключът към него.
  // Без това качване документът е само ред в таблица — файл за сваляне няма.
  let storagePath = input.storage_path ?? null;
  let sizeBytes = input.size_bytes ?? null;
  let mimeType = input.mime_type ?? null;
  let uploadedKey: string | null = null;
  let warning: string | null = null;

  if (input.file_base64) {
    const { buf, mime } = decodeBase64(input.file_base64);
    if (buf.length === 0) {
      return { id: null, created: false, error: "file_base64 не се разчита", contact_id: contactId };
    }
    if (buf.length > MAX_DOC_BYTES) {
      return { id: null, created: false, error: "файлът е над 50 MB", contact_id: contactId };
    }
    mimeType = mimeType ?? mime;
    const key = buildDocumentKey(contactId, input.file_name ?? input.title ?? null);
    const { error: upErr } = await uploadDocumentBlob({ key, buf, mimeType });
    if (upErr) {
      return { id: null, created: false, error: `качване: ${upErr}`, contact_id: contactId };
    }
    uploadedKey = key;
    storagePath = key;
    sizeBytes = buf.length;
  } else if (isLocalPath(storagePath)) {
    // Стар навик: път по диска на VPS-а. Записваме го, за да не се губи следата,
    // но казваме ясно, че такъв файл не се сваля от CRM-а.
    warning =
      "storage_path е път по файловата система — файлът няма да се сваля от CRM-а. " +
      "Изпрати съдържанието във file_base64, за да влезе в хранилището.";
  }

  const { data, error } = await sb
    .from("documents")
    .insert({
      contact_id: contactId,
      invoice_id: input.invoice_id ?? null,
      payment_id: input.payment_id ?? null,
      expense_id: input.expense_id ?? null,
      doc_type: input.doc_type,
      title: input.title ?? null,
      file_name: input.file_name ?? null,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      ocr_text: input.ocr_text ?? null,
      extracted: input.extracted ?? null,
      match_status: matchStatus,
      match_confidence: input.match_confidence ?? null,
      source: input.source,
      source_email_id: input.source_email_id ?? null,
      notes: input.notes ?? null,
      dedupe_key: input.dedupe_key ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    // Качихме файл, но редът не влезе — не оставяй сирак в бъкета.
    if (uploadedKey) await removeDocumentBlob(uploadedKey);
    return { id: null, created: false, error: error?.message ?? "insert failed", contact_id: contactId };
  }

  if (!linked) {
    await createManualReviewItem({
      type: "ambiguous_pdf",
      title: `Документ за свързване: ${input.title ?? input.file_name ?? input.doc_type}`,
      description: `Документ без връзка към контакт/фактура/плащане. Тип: ${input.doc_type}.`,
      related_contact_id: contactId ?? undefined,
      severity: "low",
      dedupe_key: `mr:doc:${data.id}`,
    }).catch(() => {});
  }
  await recordAutomationEvent({
    event_type: "document_ingested",
    related_contact_id: contactId,
    related_document_id: data.id,
    related_invoice_id: input.invoice_id ?? null,
    summary: `Документ (${input.doc_type}) от ${input.source}`,
    idempotency_key: `doc:${data.id}`,
  }).catch(() => {});

  return { id: data.id, created: true, error: null, contact_id: contactId, warning };
}

// ── meta ads reports ─────────────────────────────────────────────────────────
export async function upsertMetaAdsReport(input: MetaAdsReportInput): Promise<UpsertResult> {
  const sb = createServiceClient();
  const campaign = input.campaign ?? null;
  const cpl =
    input.cpl ?? (input.spend != null && input.leads ? Number((input.spend / input.leads).toFixed(2)) : null);

  const row = {
    report_date: input.report_date,
    campaign,
    spend: input.spend ?? null,
    leads: input.leads ?? null,
    cpl,
    impressions: input.impressions ?? null,
    clicks: input.clicks ?? null,
    ctr: input.ctr ?? null,
    currency: input.currency,
    quality_notes: input.quality_notes ?? null,
    recommendations: input.recommendations ?? null,
    raw: input.raw ?? null,
    source: input.source,
    source_email_id: input.source_email_id ?? null,
    dedupe_key: input.dedupe_key ?? null,
  };

  // Upsert by (report_date, campaign) — re-ingesting the morning report refreshes it.
  let finder = sb.from("meta_ads_reports").select("id").eq("report_date", input.report_date);
  finder = campaign === null ? finder.is("campaign", null) : finder.eq("campaign", campaign);
  const { data: existing } = await finder.maybeSingle();
  if (existing) {
    await sb.from("meta_ads_reports").update(row).eq("id", existing.id);
    return { id: existing.id, created: false, error: null };
  }

  const { data, error } = await sb.from("meta_ads_reports").insert(row).select("id").single();
  if (error || !data) return { id: null, created: false, error: error?.message ?? "insert failed" };
  await recordAutomationEvent({
    event_type: "meta_report_ingested",
    summary: `Meta справка ${input.report_date}${campaign ? " · " + campaign : ""}`,
    idempotency_key: `metareport:${data.id}`,
  }).catch(() => {});
  return { id: data.id, created: true, error: null };
}

// ── корекции (PATCH ръцете на агентите) ─────────────────────────────────────

const CONTACT_PATCH_FIELDS = [
  "full_name",
  "company",
  "phone",
  "email",
  "notes",
  "deal_value_eur",
  "stage",
  "followup_status",
  "next_followup_at",
  "last_heard_from_at",
  "owner_id",
  "business",
] as const;

/**
 * Частична корекция на контакт (Hermes/админ). Пипа САМО подадените полета,
 * нормализира имейла и оставя активност като одитна следа.
 */
export async function updateContact(args: {
  id: string;
  full_name?: string;
  company?: string;
  phone?: string;
  email?: string;
  notes?: string;
  deal_value_eur?: number;
  stage?: string;
  /** `null` чисти статуса — спечеленият няма „да се обади". */
  followup_status?: string | null;
  /** `null` маха напомнянето — обещаното обаждане е направено. */
  next_followup_at?: string | null;
  /** Кога сме се чули за последно — Хермес го слага след истински разговор. */
  last_heard_from_at?: string | null;
  /** чий е картонът (team_members.id) */
  owner_id?: string | null;
  business?: string;
}): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { data: contact } = await sb
    .from("contacts")
    .select(["id", ...CONTACT_PATCH_FIELDS].join(", "))
    .eq("id", args.id)
    .maybeSingle();
  if (!contact) return { error: "contact not found" };

  const patch: Record<string, unknown> = {};
  for (const key of CONTACT_PATCH_FIELDS) {
    if (args[key] !== undefined) patch[key] = key === "email" ? String(args[key]).toLowerCase() : args[key];
  }

  // Статусът дърпа етапа напред, а спечеленият остава без статус — същите
  // правила като при активностите, за да не се разминават двата пътя.
  {
    const prevStage = (contact as unknown as { stage: ContactStage }).stage;
    if (typeof patch.followup_status === "string" && patch.stage === undefined) {
      const aligned = alignStage(prevStage, patch.followup_status);
      if (aligned !== prevStage) patch.stage = aligned;
    }
    const finalStage = ((patch.stage as ContactStage | undefined) ?? prevStage) as ContactStage;
    const finalStatus =
      patch.followup_status !== undefined
        ? (patch.followup_status as FollowupStatus | null)
        : ((contact as unknown as { followup_status: FollowupStatus | null }).followup_status ?? null);
    if (alignStatus(finalStage, finalStatus) !== finalStatus) patch.followup_status = null;
  }
  if (Object.keys(patch).length === 0) return { error: null };

  // Одитната следа трябва да казва ОТ КАКВО НА КАКВО, не само кое поле е пипнато —
  // иначе после няма как да се провери дали корекцията е била вярна.
  const prevRow = contact as unknown as Record<string, unknown>;
  const before: Record<string, unknown> = {};
  const after: Record<string, unknown> = {};
  const lines: string[] = [];
  const show = (v: unknown, max: number) => {
    if (v === null || v === undefined || v === "") return "(празно)";
    const s = String(v).replace(/\s+/g, " ").trim();
    return s.length > max ? `${s.slice(0, max)}…` : s;
  };
  const changed: string[] = [];
  for (const key of Object.keys(patch)) {
    const prev = prevRow[key] ?? null;
    const next = patch[key];
    if (String(prev ?? "") === String(next ?? "")) continue; // без промяна — не го брой
    changed.push(key);
    before[key] = typeof prev === "string" ? show(prev, 500) : prev;
    after[key] = typeof next === "string" ? show(next, 500) : next;
    lines.push(`${key}: ${show(prev, 160)} → ${show(next, 160)}`);
  }
  if (changed.length === 0) return { error: null };

  const { error } = await sb.from("contacts").update(patch).eq("id", args.id);
  if (error) return { error: error.message ?? "update failed" };

  await logActivity(sb, {
    contact_id: args.id,
    type: "note",
    title: `Корекция: ${changed.join(", ")}`,
    body: lines.join("\n"),
    metadata: { before, after, fields: changed },
  }).catch(() => {});
  return { error: null };
}

/**
 * Корекция на статус на фактура (анулиране на дубликат, връщане в чернова…).
 * ЗАБЕЛЕЖКА: „платена" по правило става през match-payment; този PATCH е за
 * административни корекции и затова логва automation event + бележка защо.
 */
export async function setInvoiceStatus(args: {
  id: string;
  status: InvoiceStatus;
  reason?: string;
}): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  if (!INVOICE_STATUSES.includes(args.status)) return { error: "invalid status" };
  const { data: invoice } = await sb.from("invoices").select("id, invoice_number, notes, contact_id").eq("id", args.id).maybeSingle();
  if (!invoice) return { error: "invoice not found" };

  const patch: Record<string, unknown> = { status: args.status };
  if (args.reason?.trim()) {
    const existing = (invoice as { notes?: string | null }).notes;
    patch.notes = `${existing ? existing + "\n\n" : ""}Статус → ${args.status}: ${args.reason.trim()}`;
  }
  const { error } = await sb.from("invoices").update(patch).eq("id", args.id);
  if (error) return { error: error.message ?? "update failed" };

  await recordAutomationEvent({
    event_type: "invoice_status_corrected",
    related_invoice_id: args.id,
    related_contact_id: ((invoice as { contact_id?: string | null }).contact_id as string | null) ?? null,
    summary: `Фактура ${(invoice as { invoice_number?: string | null }).invoice_number ?? args.id} → ${args.status}${args.reason ? ` (${args.reason})` : ""}`,
    idempotency_key: `invoice-status:${args.id}:${args.status}:${new Date().toISOString().slice(0, 10)}`,
  }).catch(() => {});
  return { error: null };
}

/** Пауза/изключване/корекция на абонамент (GPS и др.). */
export async function updateRecurringService(args: {
  id: string;
  active?: boolean;
  excluded_from_auto_send?: boolean;
  excluded_reason?: string;
  amount?: number;
  billing_day?: number;
  notes?: string;
  ended_at?: string;
}): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { data: row } = await sb.from("recurring_services").select("id").eq("id", args.id).maybeSingle();
  if (!row) return { error: "recurring service not found" };

  const patch: Record<string, unknown> = {};
  for (const key of ["active", "excluded_from_auto_send", "excluded_reason", "amount", "billing_day", "notes", "ended_at"] as const) {
    if (args[key] !== undefined) patch[key] = args[key];
  }
  if (Object.keys(patch).length === 0) return { error: null };

  const { error } = await sb.from("recurring_services").update(patch).eq("id", args.id);
  if (error) return { error: error.message ?? "update failed" };
  return { error: null };
}

// ── insights: табло „Оптимизация / Препоръки" ───────────────────────────────

/**
 * Записва препоръка в таблото. Идемпотентна по dedupe_key за ОТВОРЕНИ
 * (new/in_progress) — повторният одит не дублира една и съща находка.
 */
export async function upsertInsight(input: InsightInput): Promise<UpsertResult> {
  const sb = createServiceClient();
  if (input.dedupe_key) {
    const { data: existing } = await sb
      .from("insights")
      .select("id")
      .eq("dedupe_key", input.dedupe_key)
      .in("status", ["new", "in_progress"])
      .maybeSingle();
    if (existing) return { id: existing.id as string, created: false, error: null };
  }

  const { data, error } = await sb
    .from("insights")
    .insert({
      title: input.title,
      detail: input.detail ?? null,
      category: input.category ?? "other",
      severity: input.severity ?? "medium",
      status: "new",
      source: input.source ?? "manual",
      impact: input.impact ?? null,
      related_contact_id: input.related_contact_id ?? null,
      dedupe_key: input.dedupe_key ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    if (input.dedupe_key) {
      const { data: again } = await sb
        .from("insights")
        .select("id")
        .eq("dedupe_key", input.dedupe_key)
        .in("status", ["new", "in_progress"])
        .maybeSingle();
      if (again) return { id: again.id as string, created: false, error: null };
    }
    return { id: null, created: false, error: error?.message ?? "insert failed" };
  }
  await recordAutomationEvent({
    event_type: "insight_created",
    related_contact_id: input.related_contact_id ?? null,
    summary: `Препоръка [${input.category ?? "other"}]: ${input.title}`,
    idempotency_key: `insight:${data.id}`,
  }).catch(() => {});
  return { id: data.id as string, created: true, error: null };
}

export async function setInsightStatus(args: {
  id: string;
  status: InsightStatus;
}): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { data: row } = await sb.from("insights").select("id").eq("id", args.id).maybeSingle();
  if (!row) return { error: "insight not found" };
  const terminal = args.status === "done" || args.status === "dismissed";
  const { error } = await sb
    .from("insights")
    .update({ status: args.status, resolved_at: terminal ? new Date().toISOString() : null })
    .eq("id", args.id);
  if (error) return { error: error.message ?? "update failed" };
  return { error: null };
}

// ── agent rules: „уроци" за работниците (учебният цикъл) ────────────────────

/** Записва урок/правило, което работниците четат всеки цикъл. */
export async function createAgentRule(input: AgentRuleInput): Promise<UpsertResult> {
  const sb = createServiceClient();
  const { data, error } = await sb
    .from("agent_rules")
    .insert({
      scope: input.scope ?? "all",
      title: input.title,
      rule: input.rule,
      trigger_pattern: input.trigger_pattern ?? null,
      source_review_type: input.source_review_type ?? null,
      source_review_id: input.source_review_id ?? null,
      active: true,
      created_by: input.created_by ?? "owner",
    })
    .select("id")
    .single();
  if (error || !data) return { id: null, created: false, error: error?.message ?? "insert failed" };
  await recordAutomationEvent({
    event_type: "agent_rule_created",
    summary: `Урок за ${input.scope ?? "all"}: ${input.title}`,
    idempotency_key: `agent-rule:${data.id}`,
  }).catch(() => {});
  return { id: data.id as string, created: true, error: null };
}

/** Вкл./изкл. на правило (без да го трие — пази историята). */
export async function setAgentRuleActive(args: { id: string; active: boolean }): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { data: row } = await sb.from("agent_rules").select("id").eq("id", args.id).maybeSingle();
  if (!row) return { error: "rule not found" };
  const { error } = await sb.from("agent_rules").update({ active: args.active }).eq("id", args.id);
  if (error) return { error: error.message ?? "update failed" };
  return { error: null };
}

// ── правилни данни: view beacon + merge на дубликати ────────────────────────

/**
 * View beacon от /oferta/* страниците: изпратена оферта сама минава „viewed".
 * Никога не деградира по-напреднал статус (accepted/rejected остават).
 */
export async function markOfferViewed(path: string): Promise<{ marked: boolean }> {
  const sb = createServiceClient();
  const needle = path.toLowerCase().replace(/\/+$/, "");
  if (!needle.startsWith("/oferta/")) return { marked: false };

  const { data } = await sb.from("offers").select("*");
  const offers = (data ?? []) as Array<{ id: string; url: string | null; status: string; contact_id: string | null; title: string }>;
  const hit = offers.find((o) => o.url && o.url.toLowerCase().replace(/\/+$/, "").endsWith(needle) && o.status === "sent");
  if (!hit) return { marked: false };

  await sb.from("offers").update({ status: "viewed" }).eq("id", hit.id);
  let contactName: string | null = null;
  if (hit.contact_id) {
    const { data: c } = await sb.from("contacts").select("full_name, company").eq("id", hit.contact_id).maybeSingle();
    contactName = (c?.full_name as string | null) ?? (c?.company as string | null) ?? null;
    await logActivity(sb, {
      contact_id: hit.contact_id,
      type: "note",
      title: `Офертата „${hit.title}" е отворена 👀`,
    }).catch(() => {});
  }
  await recordAutomationEvent({
    event_type: "offer_viewed",
    related_contact_id: hit.contact_id ?? null,
    summary: `Оферта „${hit.title}" видяна (${path})`,
    idempotency_key: `offer-viewed:${hit.id}`,
  }).catch(() => {});
  await tgNotify.offerViewed(hit.title, contactName, hit.contact_id);
  return { marked: true };
}

/** Таблици с връзка към contacts — пълният списък за merge. */
const CONTACT_FK_TABLES: Array<{ table: string; column: string }> = [
  { table: "contact_activities", column: "contact_id" },
  { table: "contact_files", column: "contact_id" },
  { table: "invoices", column: "contact_id" },
  { table: "payments", column: "contact_id" },
  { table: "expenses", column: "contact_id" },
  { table: "documents", column: "contact_id" },
  { table: "recurring_services", column: "contact_id" },
  { table: "offers", column: "contact_id" },
  { table: "dogovori", column: "contact_id" },
  { table: "projects", column: "contact_id" },
  { table: "gps_devices", column: "contact_id" },
  { table: "gps_events", column: "contact_id" },
  { table: "manual_review_items", column: "related_contact_id" },
  { table: "automation_events", column: "related_contact_id" },
];

/** Полета, които се попълват от дубликата САМО ако оцеляващият ги няма. */
const CONTACT_FILL_FIELDS = ["full_name", "phone", "company", "notes", "deal_value_eur", "next_followup_at"] as const;

/**
 * Слива дубликат в оцеляващ контакт: премества всички 14 връзки, попълва
 * празните полета на оцеляващия, трие дубликата и оставя одитна следа.
 * Имейлът на оцеляващия НЕ се пипа (уникален ключ) — този на дубликата се
 * записва в merge бележката, за да не се губи информация.
 */
export async function mergeContacts(args: {
  survivor_id: string;
  duplicate_id: string;
}): Promise<{ error: string | null }> {
  if (args.survivor_id === args.duplicate_id) return { error: "cannot merge into self" };
  const sb = createServiceClient();

  const { data: survivor } = await sb.from("contacts").select("*").eq("id", args.survivor_id).maybeSingle();
  if (!survivor) return { error: "survivor not found" };
  const { data: dup } = await sb.from("contacts").select("*").eq("id", args.duplicate_id).maybeSingle();
  if (!dup) return { error: "duplicate not found" };

  // 1) Премести всички връзки.
  for (const fk of CONTACT_FK_TABLES) {
    await sb.from(fk.table).update({ [fk.column]: args.survivor_id }).eq(fk.column, args.duplicate_id);
  }

  // 2) Попълни празните полета на оцеляващия от дубликата.
  const fills: Record<string, unknown> = {};
  for (const f of CONTACT_FILL_FIELDS) {
    const sv = (survivor as Record<string, unknown>)[f];
    const dv = (dup as Record<string, unknown>)[f];
    if ((sv === null || sv === undefined || sv === "") && dv !== null && dv !== undefined && dv !== "") fills[f] = dv;
  }

  // 3) Изтрий дубликата (преди update-а — заради уникалния email).
  await sb.from("contacts").delete().eq("id", args.duplicate_id);
  if (Object.keys(fills).length > 0) {
    await sb.from("contacts").update(fills).eq("id", args.survivor_id);
  }

  // 4) Одитна следа.
  const dupRec = dup as { full_name?: string | null; email?: string | null; phone?: string | null };
  await logActivity(sb, {
    contact_id: args.survivor_id,
    type: "note",
    title: `Слят дубликат: ${dupRec.full_name ?? dupRec.email ?? args.duplicate_id}`,
    body: [dupRec.email && `имейл на дубликата: ${dupRec.email}`, dupRec.phone && `телефон: ${dupRec.phone}`]
      .filter(Boolean)
      .join("\n") || null,
  }).catch(() => {});
  await recordAutomationEvent({
    event_type: "contact_merged",
    related_contact_id: args.survivor_id,
    summary: `Слят дубликат ${dupRec.email ?? args.duplicate_id} → ${args.survivor_id}`,
    idempotency_key: `merge:${args.duplicate_id}`,
  }).catch(() => {});
  return { error: null };
}

// ── offers → projects (ERP Фаза 3) ──────────────────────────────────────────

async function resolveContactId(sb: Sb, contactId?: string, email?: string): Promise<string | null> {
  if (contactId) return contactId;
  if (!email) return null;
  const { data } = await sb.from("contacts").select("id").eq("email", email.toLowerCase()).maybeSingle();
  return data ? (data.id as string) : null;
}

export async function upsertOffer(input: OfferInput): Promise<UpsertResult & { contact_id: string | null }> {
  const sb = createServiceClient();
  const contactId = await resolveContactId(sb, input.contact_id, input.client_email);

  if (input.dedupe_key) {
    const { data } = await sb.from("offers").select("id, contact_id").eq("dedupe_key", input.dedupe_key).maybeSingle();
    if (data) return { id: data.id as string, created: false, error: null, contact_id: (data.contact_id as string | null) ?? null };
  }

  const fx = toEur(input.amount_gross, input.currency, input.fx_rate);
  const { data, error } = await sb
    .from("offers")
    .insert({
      contact_id: contactId,
      title: input.title,
      description: input.description ?? null,
      amount_net: convertWith(input.amount_net, fx.fx_rate),
      amount_gross: fx.amount_eur,
      vat_amount: convertWith(input.vat_amount, fx.fx_rate),
      currency: "EUR",
      ...fxColumns(fx),
      status: input.status ?? "draft",
      sent_at: input.sent_at ?? null,
      valid_until: input.valid_until ?? null,
      url: input.url ?? null,
      source: input.source,
      notes: input.notes ?? null,
      dedupe_key: input.dedupe_key ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    if (input.dedupe_key) {
      const { data: again } = await sb.from("offers").select("id").eq("dedupe_key", input.dedupe_key).maybeSingle();
      if (again) return { id: again.id as string, created: false, error: null, contact_id: contactId };
    }
    return { id: null, created: false, error: error?.message ?? "insert failed", contact_id: contactId };
  }
  if (contactId) {
    await logActivity(sb, { contact_id: contactId, type: "offer_created", title: `Оферта: ${input.title}` }).catch(() => {});
  }
  await recordAutomationEvent({
    event_type: "offer_created",
    related_contact_id: contactId,
    summary: `Оферта „${input.title}" · ${fx.amount_eur ?? "?"} EUR`,
    idempotency_key: `offer:${data.id}`,
  }).catch(() => {});
  return { id: data.id as string, created: true, error: null, contact_id: contactId };
}

/**
 * Смяна на статус на оферта. „accepted" автоматично създава проект И чернова
 * фактура от офертата (веднъж — повторно приемане връща съществуващите).
 * Черновата носи offer_id/project_id, за да е затворен кръгът пари↔доставка.
 */
export async function setOfferStatus(args: {
  id: string;
  status: OfferStatus;
}): Promise<{ error: string | null; project_id: string | null; invoice_id: string | null }> {
  const sb = createServiceClient();
  const { data: offer } = await sb.from("offers").select("*").eq("id", args.id).maybeSingle();
  if (!offer) return { error: "offer not found", project_id: null, invoice_id: null };

  const patch: Record<string, unknown> = { status: args.status };
  if (args.status === "sent" && !offer.sent_at) patch.sent_at = new Date().toISOString();

  let projectId: string | null = null;
  let invoiceId: string | null = null;
  if (args.status === "accepted") {
    patch.accepted_at = (offer.accepted_at as string | null) ?? new Date().toISOString();
    const { data: existing } = await sb.from("projects").select("id").eq("offer_id", args.id).maybeSingle();
    if (existing) {
      projectId = existing.id as string;
    } else {
      const { data: proj } = await sb
        .from("projects")
        .insert({
          contact_id: (offer.contact_id as string | null) ?? null,
          offer_id: args.id,
          title: offer.title as string,
          description: (offer.description as string | null) ?? null,
          status: "planned",
          amount_gross: (offer.amount_gross as number | null) ?? null,
          currency: (offer.currency as string) ?? "EUR",
          dedupe_key: `from-offer:${args.id}`,
        })
        .select("id")
        .single();
      projectId = (proj?.id as string | undefined) ?? null;
      await recordAutomationEvent({
        event_type: "offer_accepted",
        related_contact_id: (offer.contact_id as string | null) ?? null,
        summary: `Приета оферта „${offer.title}" → проект + чернова фактура`,
        idempotency_key: `offer-accept:${args.id}`,
      }).catch(() => {});
      await tgNotify.offerAccepted(offer.title as string, (offer.contact_id as string | null) ?? null);
    }

    // Чернова фактура (веднъж) — Ивайло/Счетоводителят само я преглежда и праща.
    const { data: existingInv } = await sb.from("invoices").select("id").eq("offer_id", args.id).maybeSingle();
    if (existingInv) {
      invoiceId = existingInv.id as string;
    } else {
      const { data: inv } = await sb
        .from("invoices")
        .insert({
          contact_id: (offer.contact_id as string | null) ?? null,
          offer_id: args.id,
          project_id: projectId,
          invoice_type: "invoice",
          status: "draft",
          amount_net: (offer.amount_net as number | null) ?? null,
          vat_amount: (offer.vat_amount as number | null) ?? null,
          amount_gross: (offer.amount_gross as number | null) ?? null,
          currency: (offer.currency as string) ?? "EUR",
          service_type: null,
          source: "hermes",
          notes: `Чернова от приета оферта „${offer.title}"`,
          dedupe_key: `from-offer:${args.id}`,
        })
        .select("id")
        .single();
      invoiceId = (inv?.id as string | undefined) ?? null;
    }
  }

  await sb.from("offers").update(patch).eq("id", args.id);
  return { error: null, project_id: projectId, invoice_id: invoiceId };
}

export async function upsertProject(input: ProjectInput): Promise<UpsertResult & { contact_id: string | null }> {
  const sb = createServiceClient();
  const contactId = await resolveContactId(sb, input.contact_id, input.client_email);

  if (input.dedupe_key) {
    const { data } = await sb.from("projects").select("id, contact_id").eq("dedupe_key", input.dedupe_key).maybeSingle();
    if (data) return { id: data.id as string, created: false, error: null, contact_id: (data.contact_id as string | null) ?? null };
  }

  const fx = toEur(input.amount_gross, input.currency);
  const { data, error } = await sb
    .from("projects")
    .insert({
      contact_id: contactId,
      offer_id: input.offer_id ?? null,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? "planned",
      amount_gross: fx.amount_eur,
      currency: "EUR",
      started_at: input.started_at ?? null,
      due_date: input.due_date ?? null,
      notes: input.notes ?? null,
      dedupe_key: input.dedupe_key ?? null,
    })
    .select("id")
    .single();
  if (error || !data) {
    if (input.dedupe_key) {
      const { data: again } = await sb.from("projects").select("id").eq("dedupe_key", input.dedupe_key).maybeSingle();
      if (again) return { id: again.id as string, created: false, error: null, contact_id: contactId };
    }
    return { id: null, created: false, error: error?.message ?? "insert failed", contact_id: contactId };
  }

  const tasks = input.tasks ?? [];
  for (let i = 0; i < tasks.length; i++) {
    await sb.from("project_tasks").insert({
      project_id: data.id as string,
      title: tasks[i].title,
      status: "todo",
      due_date: tasks[i].due_date ?? null,
      sort_order: i,
    });
  }

  if (contactId) {
    await logActivity(sb, { contact_id: contactId, type: "project_created", title: `Проект: ${input.title}` }).catch(() => {});
  }
  await recordAutomationEvent({
    event_type: "project_created",
    related_contact_id: contactId,
    summary: `Проект „${input.title}"${tasks.length ? ` · ${tasks.length} задачи` : ""}`,
    idempotency_key: `project:${data.id}`,
  }).catch(() => {});
  return { id: data.id as string, created: true, error: null, contact_id: contactId };
}

export async function setProjectStatus(args: {
  id: string;
  status: ProjectStatus;
}): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { data: project } = await sb.from("projects").select("id, done_at").eq("id", args.id).maybeSingle();
  if (!project) return { error: "project not found" };
  const patch: Record<string, unknown> = { status: args.status };
  if (args.status === "done") patch.done_at = (project.done_at as string | null) ?? new Date().toISOString();
  await sb.from("projects").update(patch).eq("id", args.id);
  return { error: null };
}

/**
 * Кой от екипа движи проекта. Празно = при Ивайло — така беше досега и така
 * остава, докато някой не го поеме.
 */
export async function setProjectOwner(args: {
  id: string;
  owner_id: string | null;
}): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { error } = await sb.from("projects").update({ owner_id: args.owner_id }).eq("id", args.id);
  return { error: error?.message ?? null };
}

export async function addProjectTask(args: {
  project_id: string;
  title: string;
  due_date?: string;
}): Promise<{ id: string | null; error: string | null }> {
  const sb = createServiceClient();
  const { data: project } = await sb.from("projects").select("id").eq("id", args.project_id).maybeSingle();
  if (!project) return { id: null, error: "project not found" };
  const { data: existing } = await sb.from("project_tasks").select("sort_order").eq("project_id", args.project_id);
  const next = ((existing ?? []) as Array<{ sort_order: number }>).reduce((m, t) => Math.max(m, Number(t.sort_order) + 1), 0);
  const { data, error } = await sb
    .from("project_tasks")
    .insert({
      project_id: args.project_id,
      title: args.title,
      status: "todo",
      due_date: args.due_date ?? null,
      sort_order: next,
    })
    .select("id")
    .single();
  if (error || !data) return { id: null, error: error?.message ?? "insert failed" };
  return { id: data.id as string, error: null };
}

export async function setProjectTaskStatus(args: {
  id: string;
  status: ProjectTaskStatus;
}): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { data: task } = await sb.from("project_tasks").select("id, done_at").eq("id", args.id).maybeSingle();
  if (!task) return { error: "task not found" };
  const patch: Record<string, unknown> = { status: args.status };
  if (args.status === "done") patch.done_at = (task.done_at as string | null) ?? new Date().toISOString();
  await sb.from("project_tasks").update(patch).eq("id", args.id);
  return { error: null };
}

// ── read summaries (for Hermes / daily reports) ──────────────────────────────

/**
 * Счетоводно резюме за период (подразбиране: текущ месец). Агрегатите идват
 * от lib/crm/accounting-metrics (единственият източник на истина) — ДДС,
 * касова/начислена печалба, лични покупки и разбивка по категории.
 * Старите ключове (revenue_expected, expenses, profit…) остават като алиаси,
 * за да не се чупят съществуващите Hermes отчети.
 */
export async function getAccountingSummary(opts?: {
  period?: string;
  from?: string;
  to?: string;
}): Promise<Record<string, unknown>> {
  const sb = createServiceClient();
  const now = new Date();

  const [{ data: inv }, { data: pay }, { data: exp }] = await Promise.all([
    sb.from("invoices").select("id, invoice_type, status, amount_gross, amount_net, vat_amount, issue_date, due_date"),
    sb.from("payments").select("invoice_id, amount, paid_at, created_at, match_status"),
    sb.from("expenses").select("amount_gross, amount_net, vat_amount, category, status, expense_date, created_at, is_personal"),
  ]);

  const period = resolvePeriod({ period: opts?.period, from: opts?.from, to: opts?.to, now });
  const m = computeAccountingMetrics({
    invoices: (inv ?? []) as InvoiceLike[],
    payments: (pay ?? []) as PaymentLike[],
    expenses: (exp ?? []) as ExpenseLike[],
    period,
    now,
  });

  return {
    ...m,
    // ── легаси алиаси (Hermes дневни отчети) ──
    month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    revenue_expected: m.revenue_accrued,
    expenses: m.business_expenses_gross,
    profit: m.profit_cash,
    unpaid_invoices_count: m.unpaid.count,
    unpaid_invoices_total: m.unpaid.gross_total,
    overdue_invoices_count: m.unpaid.overdue_count,
    currency: "EUR",
  };
}

export async function getSalesSummary(): Promise<Record<string, unknown>> {
  const sb = createServiceClient();
  const now = Date.now();
  const { data } = await sb
    .from("contacts")
    .select("stage, followup_status, next_followup_at, last_heard_from_at");
  const contacts = (data ?? []) as Array<{
    stage: string;
    followup_status: string | null;
    next_followup_at: string | null;
    last_heard_from_at: string | null;
  }>;

  const byStage: Record<string, number> = {};
  for (const c of contacts) byStage[c.stage] = (byStage[c.stage] ?? 0) + 1;

  const heardSince = (c: { next_followup_at: string | null; last_heard_from_at: string | null }) =>
    !!c.last_heard_from_at && !!c.next_followup_at && c.last_heard_from_at >= c.next_followup_at;
  const overdueNotHeard = contacts.filter(
    (c) => c.next_followup_at && new Date(c.next_followup_at).getTime() < now && !heardSince(c)
  ).length;

  return {
    total_contacts: contacts.length,
    by_stage: byStage,
    offer_sent: contacts.filter((c) => c.stage === "offer_sent" || c.followup_status === "sent_offer").length,
    negotiating: byStage["negotiating"] ?? 0,
    overdue_followups: overdueNotHeard,
    ready_to_close: contacts.filter((c) => c.followup_status === "ready_to_close").length,
  };
}

// ── срещи ────────────────────────────────────────────────────────────────────

/**
 * Записва среща, уговорена извън Cal.com — по телефона, на място, по имейл.
 * Cal.com пълни същата таблица през webhook-а си, затова ключът `cal_booking_id`
 * тук получава префикс `manual:`, за да не се блъснат двата източника.
 * Идемпотентно по този ключ.
 */
export async function upsertBooking(input: {
  cal_booking_id?: string;
  attendee_name: string;
  attendee_email: string;
  attendee_phone?: string;
  scheduled_at: string;
  duration_minutes?: number;
  status?: string;
  business?: string;
  automation_goal?: string;
  timeline?: string;
  meeting_url?: string;
  services_interested?: unknown;
  notes?: string;
  /** `uid`-ът от Cal.com — без него отмяната не може да стигне до календара. */
  cal_uid?: string;
  /** Кой записва срещата: `hermes` (по подразбиране), `ekip` (човек от екипа)… */
  source?: string;
  /** `false`, когато извикващият сам записва по-богата активност `meeting` в картона. */
  log_activity?: boolean;
  /** „ivailo“ = срещата е в календара на Ивайло (Cal.com consultation, 50/50) — клоузърът не я получава. */
  vodi?: "ivailo";
  /** Кой я записа от /ekip — id на човека или „owner“ (филтърът „👤 Мои“ в „💜 Срещите“, 09.12.2026). */
  booked_by?: { id: string; name: string };
  /** Ключът на писмото от `?v=` на /booking (11.12.2026) — кое писмо доведе часа. */
  v?: string | null;
  /**
   * При кой клоузър е записана срещата — замразява се в raw_payload.closer (11.12.2026,
   * lib/team/sreshta-closer-rules.ts). null = води Ивайло. Без него (undefined) ключът не
   * се пише и клоузърът идва от базата (тригерът) или от даването на картона. `vodi: "ivailo"` = null.
   */
  closer?: { id: string; full_name: string } | null;
  /** Кой замразява клоузъра (raw_payload.closer.by) — човекът от екипа, „сайта“, „Ели“. */
  closer_by?: string;
  /**
   * Следата от календара на кампанията (/kampania, 01.01.2027): откъде е дошъл човекът —
   * `?ot=` и utm_* от адреса (lib/team/kampania-rules.ts). Пази се при повторен запис.
   */
  kampania?: KampaniaSleda | null;
}): Promise<{ id: string | null; created: boolean; error: string | null; povtoren?: boolean }> {
  const sb = createServiceClient();

  const when = new Date(input.scheduled_at);
  if (Number.isNaN(when.getTime())) return { id: null, created: false, error: "невалидна дата" };

  const key =
    input.cal_booking_id?.trim() ||
    `manual:${when.toISOString().slice(0, 16)}:${input.attendee_email.trim().toLowerCase()}`;

  const { data: existing } = await sb
    .from("bookings")
    .select("id, raw_payload, status, attendee_phone")
    .eq("cal_booking_id", key)
    .maybeSingle();

  // Клоузърът е известен при записа → замразява се в срещата; „води Ивайло“ = без клоузър.
  const closer = input.closer !== undefined ? input.closer : input.vodi === "ivailo" ? null : undefined;

  const payload: Record<string, unknown> = {
    cal_booking_id: key,
    attendee_name: input.attendee_name.trim(),
    attendee_email: input.attendee_email.trim().toLowerCase(),
    attendee_phone: input.attendee_phone?.trim() ?? null,
    scheduled_at: when.toISOString(),
    duration_minutes: input.duration_minutes ?? 60,
    status: input.status ?? "accepted",
    business: input.business?.trim() ?? null,
    automation_goal: input.automation_goal?.trim() ?? null,
    timeline: input.timeline?.trim() ?? null,
    meeting_url: input.meeting_url?.trim() ?? null,
    services_interested: input.services_interested ?? null,
    raw_payload: {
      source: input.source ?? "hermes",
      notes: input.notes ?? null,
      cal_uid: input.cal_uid ?? null,
      ...(input.booked_by ? { booked_by: input.booked_by } : {}),
      ...(input.v ? { v: input.v } : {}),
      ...(input.kampania ? { [KAMPANIA_KEY]: input.kampania } : {}),
      ...(closer !== undefined ? { closer: zamraziCloser(closer, input.closer_by ?? input.source ?? "система") } : {}),
    },
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    // Повторен запис на същата среща (синхронът на календара, Хермес, второ „Записах среща“)
    // не забравя нищо, което новият не носи изрично: кой я води и кой я записа (и подписа
    // „Записа: …“), поканите в календарите (иначе се пращат втори път), отметката от общия
    // календар, бележките и изхода — lib/team/sreshta-closer-rules.ts → slejRawPayload.
    const prevRaw = (existing as { raw_payload?: Record<string, unknown> | null }).raw_payload ?? null;
    payload.raw_payload = slejRawPayload(prevRaw, payload.raw_payload as Record<string, unknown>);
    // Срещата е минала при друг клоузър и е в неговата Meet стая („🔁 При друг клоузър“) —
    // повторният запис не връща стария линк, докато я води той.
    const pazen = pazenMeetLink(payload.raw_payload);
    if (pazen) payload.meeting_url = pazen;
    const { error } = await sb.from("bookings").update(payload).eq("id", existing.id);
    if (error) return { id: existing.id, created: false, error: error.message ?? "update failed" };
    // „Повторен“ = същият жив час за същия човек (същият телефон). Съживен отменен ред или
    // друг човек без имейл в същия час (общ ключ) НЕ е повторен: за него търговецът трябва да научи.
    const prev = existing as { status?: string | null; attendee_phone?: string | null };
    const povtoren = ePovtorenZapis(prev, input.attendee_phone, {
      predi: readZamrazenCloser(prevRaw)?.id,
      sega: closer === undefined ? undefined : (closer?.id ?? null),
    });
    return { id: existing.id, created: false, error: null, povtoren };
  }

  const { data, error } = await sb.from("bookings").insert(payload).select("id").single();
  if (error || !data) {
    return { id: null, created: false, error: error?.message ?? "insert failed" };
  }

  // Срещата се отразява и в картона на контакта — по истински имейл, иначе по телефон.
  // Ели не пита за имейл (от 28.10): часът идва с `bez-imeil@…` или `…+glas-<номер>@…`,
  // а търсенето само по имейл оставяше картона без среща и без клоузър (03.11.2026).
  const attendeeEmail = payload.attendee_email as string;
  const realMail = /^(bez-imeil@promarketing\.pw|unknown@unknown)$|\+glas-/.test(attendeeEmail) ? null : attendeeEmail;
  let contact: { id: string } | null = null;
  if (realMail) {
    const { data: byEmail } = await sb.from("contacts").select("id").eq("email", realMail).maybeSingle();
    contact = byEmail;
  }
  if (!contact && payload.attendee_phone) {
    const { data: byPhone } = await sb
      .from("contacts")
      .select("id")
      .in("phone", phoneVariants(payload.attendee_phone as string))
      .order("created_at", { ascending: true })
      .limit(1);
    contact = byPhone?.[0] ?? null;
  }
  if (contact && input.log_activity !== false) {
    await logActivity(sb, {
      contact_id: contact.id,
      type: "meeting",
      title: `Среща · ${when.toISOString().slice(0, 10)}`,
      body: input.notes ?? null,
      occurred_at: when.toISOString(),
      metadata: { booking_id: data.id, meeting_url: payload.meeting_url, source: input.source ?? "hermes" },
    }).catch(() => {});
  }

  // Срещата е на клоузъра: картонът отива в неговите „Продажби · моите хора“
  // (lib/team/closer.ts). Важи за всички входове — Cal.com синхрон, екипа, гласовия агент.
  if (contact && input.vodi === "ivailo") {
    // Срещата е при Ивайло (50/50, lib/team/split-rules.ts) — тиха следа, екипът не вижда човека.
    const { isIvailoSplitLead } = await import("@/lib/team/closer");
    if (!(await isIvailoSplitLead(contact.id).catch(() => false))) {
      const { takenMark } = await import("@/lib/team/ivailo-rules");
      const reason = "Среща в календара на Ивайло (сайта) · 50/50 → води Ивайло";
      await sb.from("contact_activities").insert({
        contact_id: contact.id,
        activity_type: "team_assigned",
        title: "👤 Води: Ивайло",
        body: reason,
        metadata: takenMark(reason, { split: true }),
        created_by: "система",
      });
    }
  } else if (contact) {
    const { assignMeetingToCloser } = await import("@/lib/team/closer");
    await assignMeetingToCloser({
      contactId: contact.id,
      reason: `Среща на ${when.toISOString().slice(0, 16).replace("T", " ")} UTC (${input.source ?? "hermes"})`,
      createdBy: "система",
    }).catch(() => null);
  }

  await recordAutomationEvent({
    event_type: "booking_created",
    related_contact_id: (contact?.id as string | undefined) ?? null,
    summary: `Среща с ${payload.attendee_name} на ${when.toISOString().slice(0, 16)}`,
    idempotency_key: `booking:${data.id}`,
  }).catch(() => {});

  return { id: data.id, created: true, error: null };
}

/** Мести час, отменя или потвърждава вече записана среща. */
export async function updateBooking(args: {
  id: string;
  scheduled_at?: string;
  duration_minutes?: number;
  status?: string;
  meeting_url?: string;
  notes?: string;
  /** Записва се при създаване в Cal.com; после отваря пътя към отмяната. */
  cal_uid?: string;
  /** Изход на минала среща, отбелязан от екипа: поканата на човека не се пипа — към него не тръгва писмо. */
  bezPismoKamLead?: boolean;
}): Promise<{ error: string | null; cal_uid: string | null }> {
  const sb = createServiceClient();
  const { data: row } = await sb
    .from("bookings")
    .select("id, scheduled_at, status, raw_payload")
    .eq("id", args.id)
    .maybeSingle();
  if (!row) return { error: "booking not found", cal_uid: null };

  // Връща се нагоре, за да може рутът да отмени и в Cal.com — CRM-ът не
  // говори с чужди системи, това е работа на рута.
  const rawNow = ((row as { raw_payload?: Record<string, unknown> }).raw_payload ?? {}) as Record<string, unknown>;
  const calUid = typeof rawNow.cal_uid === "string" && rawNow.cal_uid ? rawNow.cal_uid : null;

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  let rawNext: Record<string, unknown> = rawNow;
  if (args.scheduled_at) {
    const when = new Date(args.scheduled_at);
    if (Number.isNaN(when.getTime())) return { error: "невалидна дата", cal_uid: calUid };
    patch.scheduled_at = when.toISOString();
    // Преместена среща: пратените напомняния важат за стария час — за новия
    // „ден преди“ и „малко преди“ трябва да излязат пак (виж booking-status.ts).
    const oldIso = String((row as { scheduled_at?: string }).scheduled_at ?? "");
    if (oldIso && !sameInstant(oldIso, when)) rawNext = stampMsgsForMove(rawNext, oldIso);
  }
  if (args.duration_minutes !== undefined) patch.duration_minutes = args.duration_minutes;
  if (args.status) patch.status = args.status;
  if (args.meeting_url !== undefined) patch.meeting_url = args.meeting_url;
  if (args.notes || args.cal_uid) {
    rawNext = {
      ...rawNext,
      ...(args.notes ? { notes: args.notes } : {}),
      ...(args.cal_uid ? { cal_uid: args.cal_uid } : {}),
    };
  }
  if (rawNext !== rawNow) patch.raw_payload = rawNext;
  if (Object.keys(patch).length === 1) return { error: null, cal_uid: calUid };

  const { error } = await sb.from("bookings").update(patch).eq("id", args.id);
  if (error) return { error: error.message ?? "update failed", cal_uid: calUid };

  await recordAutomationEvent({
    event_type: "booking_updated",
    summary:
      `Среща ${args.id.slice(0, 8)} → ` +
      [args.status, patch.scheduled_at ? String(patch.scheduled_at).slice(0, 16) : null]
        .filter(Boolean)
        .join(", "),
    idempotency_key: `booking-upd:${args.id}:${Date.now()}`,
  }).catch(() => {});

  // Срещата е в календара на клоузъра от наша покана (lib/team/closer-calendar.ts) →
  // нов час или отмяна стигат и до календара му. Само за такива срещи — другите ги води Cal.com.
  if ((args.status || args.scheduled_at) && (rawNow.closer_invite || rawNow.lead_invite || rawNow.owner_invite)) {
    const { syncCloserInvite } = await import("@/lib/team/closer-calendar");
    await syncCloserInvite(args.id, new Date(), { bezPismoKamLead: args.bezPismoKamLead }).catch(() => {});
  }
  return { error: null, cal_uid: calUid };
}
