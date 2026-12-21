/**
 * ЕДНО отписване за всички автоматични писма (11.12.2026, бъг 3 от одита).
 *
 * Имаше две системи, които не се виждаха:
 *   • поредиците (студената и топлият кръг) гледаха само бележка с
 *     `metadata.email_opt_out` (линкът „спри ги с един клик“, app/api/email/unsubscribe);
 *   • уебинарът гледаше само активност `uebinar_otpisvane` (lib/uebinar/otpisvane.ts).
 * През декември това прати 4 писма до отписани хора. Оттук всеки поток пита тук:
 * отписан е, който е натиснал КОЕТО И ДА Е от двете — по картона И по имейла
 * (другият картон на същия човек — дубликатите от формите).
 *
 * Без "server-only": правилата се тестват, а зареждането приема базата отвън.
 */
import type { createServiceClient } from "@/lib/supabase/service";
import { chunks } from "@/lib/array";
import { allRows } from "@/lib/supabase/all-rows";

type Sb = ReturnType<typeof createServiceClient>;

/** Активността от отписването на уебинара — същата стойност като OTPISVANE_TYPE в lib/uebinar/otpisvane.ts. */
export const UEBINAR_OPT_OUT_TYPE = "uebinar_otpisvane";

/** Ключът в metadata на бележката от „спри ги с един клик“. */
export const EMAIL_OPT_OUT_KEY = "email_opt_out";

export interface OptOutRow {
  contact_id: string;
  activity_type?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface OptOuts {
  ids: Set<string>;
  emails: Set<string>;
}

/** Този ред от картона значи ли „не ми пишете повече“. */
export function isOptOutRow(r: OptOutRow): boolean {
  if (r.activity_type === UEBINAR_OPT_OUT_TYPE) return true;
  const v = r.metadata?.[EMAIL_OPT_OUT_KEY];
  return v === true || v === "true";
}

/** Картоните, отписани от тези редове (и двете системи). */
export function optOutIdsFrom(rows: readonly OptOutRow[]): Set<string> {
  const out = new Set<string>();
  for (const r of rows) if (isOptOutRow(r)) out.add(r.contact_id);
  return out;
}

function norm(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

/** Отписан ли е този човек — по картона или по имейла (другия му картон). */
export function isOptedOut(o: OptOuts, c: { id: string; email?: string | null }): boolean {
  if (o.ids.has(c.id)) return true;
  const e = norm(c.email);
  return e !== "" && o.emails.has(e);
}

/** Сглобява отписаните: картоните + имейлите им (за близнаците). */
export function buildOptOuts(rows: readonly OptOutRow[], emailsOf: ReadonlyArray<{ email: string | null }>): OptOuts {
  const ids = optOutIdsFrom(rows);
  const emails = new Set<string>();
  for (const r of emailsOf) {
    const e = norm(r.email);
    if (e) emails.add(e);
  }
  return { ids, emails };
}

/**
 * Всички отписани в базата — две малки заявки (бележките и уебинарните отписвания),
 * после имейлите им. Хвърля при грешка: не се ли знае кой е отписан, днес не тръгва нищо.
 */
export async function loadOptOuts(sb: Sb): Promise<OptOuts> {
  const notes = await allRows<OptOutRow>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, activity_type, metadata")
      .eq(`metadata->>${EMAIL_OPT_OUT_KEY}`, "true")
      .order("id", { ascending: true })
      .range(from, to) as unknown as PromiseLike<{ data: OptOutRow[] | null; error: { message: string } | null }>
  );
  if (notes.error) throw new Error(`отписаните (бележки): ${notes.error}`);
  const ueb = await allRows<OptOutRow>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, activity_type")
      .eq("activity_type", UEBINAR_OPT_OUT_TYPE)
      .order("id", { ascending: true })
      .range(from, to) as unknown as PromiseLike<{ data: OptOutRow[] | null; error: { message: string } | null }>
  );
  if (ueb.error) throw new Error(`отписаните (уебинар): ${ueb.error}`);
  const rows = [...notes.rows, ...ueb.rows];
  const ids = optOutIdsFrom(rows);
  const emailsOf: Array<{ email: string | null }> = [];
  for (const part of chunks([...ids], 150)) {
    const { data, error } = await sb.from("contacts").select("email").in("id", part);
    if (error) throw new Error(`имейлите на отписаните: ${error.message}`);
    emailsOf.push(...((data ?? []) as Array<{ email: string | null }>));
  }
  return buildOptOuts(rows, emailsOf);
}

/** Само за един човек (писмото веднага след формата): картонът му и всички картони със същия имейл. */
export async function isContactOptedOut(sb: Sb, c: { id: string; email?: string | null }): Promise<boolean> {
  const ids = [c.id];
  const e = norm(c.email);
  if (e) {
    const variants = [...new Set([e, (c.email ?? "").trim()])].filter(Boolean);
    const { data } = await sb.from("contacts").select("id").in("email", variants).limit(20);
    for (const r of (data ?? []) as Array<{ id: string }>) if (!ids.includes(r.id)) ids.push(r.id);
  }
  const { data, error } = await sb
    .from("contact_activities")
    .select("contact_id, activity_type, metadata")
    .in("contact_id", ids)
    .or(`activity_type.eq.${UEBINAR_OPT_OUT_TYPE},metadata->>${EMAIL_OPT_OUT_KEY}.eq.true`)
    .limit(5);
  if (error) throw new Error(`отписването: ${error.message}`);
  return optOutIdsFrom((data ?? []) as OptOutRow[]).size > 0;
}
