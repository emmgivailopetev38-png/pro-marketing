import "server-only";
import { unreadTotal } from "./messages";
import { hangingCount } from "./visyashti";
import { canSee, navFor, participantKey, type NavItem } from "./roles";
import type { TeamActor } from "./session";
import type { TeamModule } from "./types";

/** Шапката на /ekip за този човек: модулите, които вижда, и непрочетените. */
export async function ekipNav(actor: TeamActor): Promise<{ items: NavItem[]; unread: number; key: string }> {
  const member = actor.kind === "owner" ? { role: "owner" as const, permissions: null } : actor.member;
  const key = participantKey(actor.member);
  const items = navFor(member);
  const hasKalendar = items.some((n) => n.module === "kalendar");
  // „⚠️ N“ до „📅 Календар“ — минали срещи без изход (30.11.2026); само брой, евтина заявка.
  const [unread, hanging] = await Promise.all([
    unreadTotal(key).catch(() => 0),
    hasKalendar ? hangingCount(actor).catch(() => 0) : Promise.resolve(0),
  ]);
  return { items: items.map((n) => (n.module === "kalendar" && hanging > 0 ? { ...n, warn: hanging } : n)), unread, key };
}

/** Може ли човекът да отвори този модул — иначе страницата го праща у дома. */
export function allowed(actor: TeamActor, module: TeamModule): boolean {
  if (actor.kind === "owner") return true;
  return canSee(actor.member, module);
}
