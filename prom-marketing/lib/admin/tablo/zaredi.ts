import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { logGreshki, tekstNaGreshka } from "@/lib/supabase/log-greshki";
import { loadPari } from "@/lib/crm/pari-data";
import { loadDashboard } from "@/lib/team/dashboard";
import { DAY_MS } from "./obshto";
import type {
  AbonamentRed, AktivnostRed, FakturaRed, GpsRed, KontaktRed, MetaRed, OfertaRed, PlashtaneRed, ProektRed, RazhodRed, SreshtaRed, VhodTablo,
} from "./tipove";

/**
 * Данните на таблото /admin. Заявките са преместени дословно от стария page.tsx (24.12.2026):
 * същият Promise.all, същите филтри и граници; проектите носят и името, и началото си. Тук нищо не се смята.
 */
export async function zarediTablo(): Promise<VhodTablo> {
  const supabase = createServiceClient();
  const sega = new Date();
  const nowIso = sega.toISOString();
  const nowMs = sega.getTime();
  const sevenAgo = new Date(nowMs - 7 * DAY_MS).toISOString();
  const sixtyAgo = new Date(nowMs - 60 * DAY_MS).toISOString();
  const startOfYear = new Date(sega.getFullYear(), 0, 1);
  const startOfYearDate = startOfYear.toISOString().slice(0, 10);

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
  // При провалена заявка loadPari дава празен списък и вдига `greshka`: „Дължим общо 0 €“ би било
  // измислено, затова частта казва, че не се е заредила. Без грешка нулата е истинска.
  const pariPromise = loadPari(3).then((p) => {
    if (p.greshka) console.error("[tablo] парите: кредитите или движенията не се заредиха");
    return p.greshka ? null : p;
  }, () => null);
  // „🆕 Моите нови“ (50/50, lib/team/split-rules.ts) — колко нови лийда са дошли при Ивайло за 7 дни.
  const moiNoviPromise = supabase
    .from("contact_activities")
    .select("id", { count: "exact", head: true })
    .eq("activity_type", "team_assigned")
    .eq("metadata->>split", "true")
    .gte("occurred_at", sevenAgo)
    .then((r) => {
      if (r.error) console.error("[tablo] моите нови:", tekstNaGreshka(r.error));
      return r.error ? null : (r.count ?? 0);
    }, () => null);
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
    allRows<AktivnostRed>((from, to) =>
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
    supabase.from("projects").select("status, due_date, amount_gross, title, started_at"),
  ]);
  // Грешна заявка тук не хвърля, а дава нули: нека поне остави следа в логовете.
  const greshki = logGreshki("tablo", {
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

  return {
    sega,
    kontakti: contactsRes.rows as KontaktRed[],
    aktivnosti: activitiesRes.rows,
    sreshti: (bookingsRes.data ?? []) as SreshtaRed[],
    fakturi: (invoicesRes.data ?? []) as FakturaRed[],
    rachnaProverka: (manualReviewRes.data ?? []) as { id: string }[],
    plashtaniya: (paymentsRes.data ?? []) as PlashtaneRed[],
    razhodi: (expensesRes.data ?? []) as RazhodRed[],
    meta: (metaReportsRes.data ?? []) as MetaRed[],
    gps: (gpsRes.data ?? []) as GpsRed[],
    abonamenti: (recurringRes.data ?? []) as AbonamentRed[],
    oferti: (offersRes.data ?? []) as OfertaRed[],
    proekti: (projectsRes.data ?? []) as ProektRed[],
    pari: await pariPromise,
    moiNovi: await moiNoviPromise,
    ekip: await ekipPromise,
    greshki,
  };
}
