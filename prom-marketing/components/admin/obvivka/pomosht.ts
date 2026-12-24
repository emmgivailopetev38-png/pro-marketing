/** Чистите правила на новата обвивка на /admin (24.12.2026): активният линк и часът горе. */
import type { LucideIcon } from "lucide-react";

export type ObvLink = { href: string; label: string; icon: LucideIcon };
export type ObvGrupa = { label: string; items: ObvLink[] };

/**
 * Кой линк от менюто води към страницата `path`: най-дългият, под който е тя, за да свети
 * „Клиенти“ и в картона на клиента. „/admin“ е само таблото, не всичко под него.
 */
export function aktivenHref(path: string, hrefs: string[]): string | null {
  let nai: string | null = null;
  for (const h of hrefs) {
    const pod = path === h || (h !== "/admin" && path.startsWith(`${h}/`));
    if (pod && (nai === null || h.length > nai.length)) nai = h;
  }
  return nai;
}

/** Името без емоджито отпред: в менюто вече има икона до него. */
export function chistoIme(label: string): string {
  return label.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "");
}

const DEN = new Intl.DateTimeFormat("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Sofia" });
const CHAS = new Intl.DateTimeFormat("bg-BG", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Sofia" });

/** „Четвъртък, 24 декември“ и „12:40“ по българско време, където и да е сървърът или човекът. */
export function denIChas(ms: number): { den: string; chas: string } {
  const d = new Date(ms);
  const chast = (vid: string) => DEN.formatToParts(d).find((p) => p.type === vid)?.value ?? "";
  const sedm = chast("weekday");
  const chas = CHAS.formatToParts(d);
  const c = (vid: string) => chas.find((p) => p.type === vid)?.value ?? "";
  return { den: `${sedm.charAt(0).toUpperCase()}${sedm.slice(1)}, ${chast("day")} ${chast("month")}`, chas: `${c("hour")}:${c("minute")}` };
}
