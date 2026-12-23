import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/service";
import { CommandDeck, type DeckBoard } from "@/components/admin/CommandDeck";
import { isDemoViewer } from "@/lib/admin/demo-access";
import { DEMO_DECK_STATS } from "@/lib/admin/demo-data";
import { netarseniOt } from "@/lib/leads/netarseni";
import { logGreshki } from "@/lib/supabase/log-greshki";

export const dynamic = "force-dynamic";

// Cheap head counts to make the boards feel alive. Every query is wrapped so a
// single failing table can never take the whole deck down. Провалът пише ред в логовете.
async function safeCount(
  ime: string,
  run: () => PromiseLike<{ count: number | null; error: unknown }>
): Promise<number | null> {
  try {
    const { count, error } = await run();
    logGreshki("deck", { [ime]: { error } });
    return count ?? null;
  } catch (error) {
    logGreshki("deck", { [ime]: { error } });
    return null;
  }
}

export default async function CommandDeckPage() {
  const demo = await isDemoViewer();
  const supabase = createServiceClient();
  const nowIso = new Date().toISOString();
  const UNPAID = ["sent", "awaiting_payment", "partially_paid", "overdue"];
  const ACTIVE_PROJECT = ["planned", "in_progress", "waiting_client"];

  // Демо достъпът не пипа базата — броячите са измислени (lib/admin/demo-data.ts).
  const [contacts, upcoming, netarseni, unpaid, openOffers, activeProjects] = demo ? [null, null, null, null, null, null] : await Promise.all([
    safeCount("contacts", () => supabase.from("contacts").select("*", { count: "exact", head: true }).neq("stage", "lost")),
    safeCount("bookings", () => supabase.from("bookings").select("*", { count: "exact", head: true }).neq("status", "cancelled").gte("scheduled_at", nowIso)),
    safeCount("netarseni", () => supabase.from("contacts").select("*", { count: "exact", head: true }).eq("source", "meta_lead").eq("stage", "lead").gte("created_at", netarseniOt())),
    safeCount("invoices", () => supabase.from("invoices").select("*", { count: "exact", head: true }).in("status", UNPAID)),
    safeCount("offers", () => supabase.from("offers").select("*", { count: "exact", head: true }).in("status", ["sent", "viewed"])),
    safeCount("projects", () => supabase.from("projects").select("*", { count: "exact", head: true }).in("status", ACTIVE_PROJECT)),
  ]);

  const s = (v: number | null, label: string) => (v != null ? { value: String(v), label } : null);

  const liveBoards: DeckBoard[] = [
    { key: "clients", href: "/admin/clients", label: "Клиенти", desc: "Всички контакти и профили", icon: "Users", color: "#f0c87a", code: "CRM.01", stat: s(contacts, "активни") },
    { key: "followup", href: "/admin/follow-up", label: "Follow-up", desc: "Кого да чуеш и кога", icon: "Target", color: "#f59e0b", code: "CRM.02", stat: null },
    { key: "bookings", href: "/admin/bookings", label: "Срещи", desc: "Календар и предстоящи", icon: "Calendar", color: "#9b8ec9", code: "CRM.03", stat: s(upcoming, "предстоящи") },
    { key: "offers", href: "/admin/offers", label: "Оферти", desc: "Изпратени и приети", icon: "FileSignature", color: "#c98e5a", code: "SALES.01", stat: s(openOffers, "отворени") },
    { key: "projects", href: "/admin/projects", label: "Проекти", desc: "Изпълнение на сделките", icon: "Briefcase", color: "#35c08c", code: "SALES.02", stat: s(activeProjects, "активни") },
    { key: "invoices", href: "/admin/invoices", label: "Фактури", desc: "Издадени и чакащи плащане", icon: "Receipt", color: "#35c08c", code: "FIN.01", stat: s(unpaid, "неплатени") },
    { key: "accounting", href: "/admin/accounting", label: "Счетоводство", desc: "Приходи, разходи, печалба", icon: "BarChart3", color: "#e5c069", code: "FIN.02", stat: null },
    { key: "recurring", href: "/admin/recurring", label: "Абонаменти", desc: "Повтарящ се месечен приход", icon: "Repeat", color: "#38bdf8", code: "FIN.03", stat: null },
    { key: "leads", href: "/admin/leads", label: "Meta лидове", desc: "Реклами → входящи лидове", icon: "Inbox", color: "#1877F2", code: "GROWTH.01", stat: s(netarseni, "нетърсени") },
    { key: "meta-ads", href: "/admin/meta-ads", label: "Meta анализ", desc: "Разход, лидове, CPL", icon: "LineChart", color: "#e08a3c", code: "GROWTH.02", stat: null },
    { key: "chatbots", href: "/admin/chatbots", label: "Чатботове", desc: "База знания и сесии", icon: "Bot", color: "#9b7bff", code: "AI.01", stat: null },
    { key: "demo", href: "/admin/demo", label: "Demo", desc: "Публични мостри за клиенти", icon: "Clapperboard", color: "#2dd4bf", code: "AI.02", stat: null },
  ];

  // В демото таблата остават на палубата (href към нея) и носят измислените броячи.
  const boards: DeckBoard[] = demo
    ? liveBoards.map((b) => ({ ...b, href: "/admin/deck", stat: DEMO_DECK_STATS[b.key] ?? null }))
    : liveBoards;

  return (
    // cc-stage (10.12.2026): палубата е спектакъл пред клиенти — остава тъмна и в светлия изглед
    <div className="cc-stage cc-content deck-page">
      <header className="deck-page-head">
        <div>
          <p className="hud text-[var(--color-accent-cyan)]">ProMarketing · Командна палуба</p>
          <h1 className="cc-title mt-2 font-display text-3xl font-bold md:text-5xl">Палубата</h1>
          <p className="mt-2 max-w-md text-sm text-[var(--color-text-secondary)]">
            Таблата на командния център се носят във въздуха. Завърти ги и влез в което пожелаеш.
          </p>
        </div>
        {!demo && (
          <Link href="/admin" className="cc-btn">
            <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} /> Класически преглед
          </Link>
        )}
      </header>

      <CommandDeck boards={boards} />
    </div>
  );
}
