import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/service";
import { generatePassword, hashPassword } from "./password";
import { placeholderEmail } from "./lichen-link-rules";
import { TEAM_ROLES, type TeamMember, type TeamPermissions, type TeamRole } from "./types";

const COLS =
  "id, slug, full_name, email, phone, role, title, permissions, org, intake, meet_url, availability, active, notify_new_leads, notes, last_login_at, created_at, login_token_expires_at";

const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh",
  щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya",
};

/** „Димитър Пенков“ → `dimitar-penkov`; влиза в metadata на всяка активност. */
export function slugify(name: string): string {
  const latin = name
    .toLowerCase()
    .split("")
    .map((ch) => CYR[ch] ?? ch)
    .join("");
  return latin.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "chlen";
}

/** Само https линк; празно или нещо друго → null. */
export function cleanMeetUrl(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  return /^https:\/\/\S+$/.test(s) ? s : null;
}

function normEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Екипът се чете веднъж на заявка (React cache, 30.11.2026): опашката, ротацията,
 * клоузърите, календарът и менюто питаха за същите 5–10 реда по 3–6 пъти на страница.
 * Кешът живее само докато се рендира една страница — в действията (server actions)
 * и в API пътищата React cache не пази нищо, там всяко четене е прясно.
 * Всеки викащ получава свое копие на масива, за да не си пречат при сортиране.
 */
const readMembers = cache(async (): Promise<TeamMember[]> => {
  const sb = createServiceClient();
  const { data } = await sb.from("team_members").select(COLS).order("created_at", { ascending: true });
  return (data ?? []) as TeamMember[];
});

export async function listMembers(): Promise<TeamMember[]> {
  return [...(await readMembers())];
}

/** Само активните — за списъци „дай на…“, изпълнител, получатели. Същото четене като listMembers. */
export async function listActiveMembers(): Promise<TeamMember[]> {
  return (await readMembers()).filter((m) => m.active === true);
}

/**
 * Човекът, на когото се дават картоните за звънене: първият активен `setter`.
 * Днес е един; ако станат повече, тук се избира съзнателно, а не по случайност.
 */
export async function firstActiveSetter(): Promise<TeamMember | null> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("team_members")
    .select(COLS)
    .eq("active", true)
    .eq("role", "setter")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (data as TeamMember | null) ?? null;
}

/** Първият активен човек с дадена роля — за изпълнител по подразбиране. */
export async function firstActiveByRole(role: TeamRole): Promise<TeamMember | null> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("team_members")
    .select(COLS)
    .eq("active", true)
    .eq("role", role)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (data as TeamMember | null) ?? null;
}

export const getMemberById = cache(async (id: string): Promise<TeamMember | null> => {
  const sb = createServiceClient();
  const { data } = await sb.from("team_members").select(COLS).eq("id", id).maybeSingle();
  return (data as TeamMember | null) ?? null;
});

/** За входа: само активни, с хеша на паролата. */
export async function findMemberForLogin(
  email: string
): Promise<(TeamMember & { password_hash: string | null }) | null> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("team_members")
    .select(`${COLS}, password_hash`)
    .eq("email", normEmail(email))
    .eq("active", true)
    .maybeSingle();
  return (data as (TeamMember & { password_hash: string | null }) | null) ?? null;
}

export async function touchLogin(id: string): Promise<void> {
  const sb = createServiceClient();
  await sb.from("team_members").update({ last_login_at: new Date().toISOString() }).eq("id", id);
}

export async function createMember(input: {
  full_name: string;
  email: string;
  phone?: string | null;
  role?: TeamRole;
  title?: string | null;
  notes?: string | null;
  notify_new_leads?: boolean;
  permissions?: TeamPermissions;
  org?: string | null;
  intake?: boolean;
  meet_url?: string | null;
  /** паролата, която човекът сам си е избрал (покана) — иначе се генерира */
  password?: string;
}): Promise<{ member: TeamMember; password: string | null } | { error: string }> {
  const full_name = input.full_name.trim();
  let email = normEmail(input.email);
  if (!full_name) return { error: "Липсва име" };
  const role: TeamRole = input.role && TEAM_ROLES.includes(input.role) ? input.role : "setter";
  // „Напомняния“ (01.12.2026): стигат име + телефон — влиза с личен линк. Без имейл
  // получава служебен адрес (.invalid) и БЕЗ парола: входът с парола е невъзможен,
  // докато собственикът не натисне „🔑 Нова парола“.
  const bezVhod = role === "napomnyane" && !email;
  if (!bezVhod && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Невалиден имейл" };

  const sb = createServiceClient();
  // Уникален slug: dimitar, dimitar-2, …
  const base = slugify(full_name);
  const { data: taken } = await sb.from("team_members").select("slug").like("slug", `${base}%`);
  const used = new Set((taken ?? []).map((r) => r.slug as string));
  let slug = base;
  for (let i = 2; used.has(slug); i++) slug = `${base}-${i}`;

  if (bezVhod) email = placeholderEmail(slug);
  const password = bezVhod ? null : input.password && input.password.length >= 8 ? input.password : generatePassword(12);
  const { data, error } = await sb
    .from("team_members")
    .insert({
      slug,
      full_name,
      email,
      phone: input.phone?.trim() || null,
      role,
      title: input.title?.trim() || null,
      permissions: input.permissions ?? {},
      password_hash: password ? hashPassword(password) : null,
      notes: input.notes?.trim() || null,
      notify_new_leads: role === "napomnyane" ? false : (input.notify_new_leads ?? true),
      org: (input.org ?? "").trim() || "promarketing",
      intake: role === "napomnyane" ? false : (input.intake ?? true),
      meet_url: cleanMeetUrl(input.meet_url),
    })
    .select(COLS)
    .single();
  if (error || !data) {
    const msg = error?.message ?? "insert failed";
    return { error: /duplicate|unique/i.test(msg) ? "Вече има човек с този имейл" : msg };
  }
  return { member: data as TeamMember, password };
}

export async function resetMemberPassword(id: string): Promise<{ password: string } | { error: string }> {
  const sb = createServiceClient();
  const password = generatePassword(12);
  const { error } = await sb
    .from("team_members")
    .update({ password_hash: hashPassword(password), updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };
  return { password };
}

export async function updateMember(
  id: string,
  patch: Partial<Pick<TeamMember, "active" | "notify_new_leads" | "phone" | "notes" | "role" | "full_name" | "title" | "permissions" | "org" | "intake" | "meet_url" | "availability">>
): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { error } = await sb
    .from("team_members")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
  return { error: error?.message ?? null };
}

/** Кой от екипа иска писмо при нов лийд (активен + включено известие). */
export async function newLeadNotifyEmails(): Promise<string[]> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("team_members")
    .select("email")
    .eq("active", true)
    .eq("notify_new_leads", true);
  return [...new Set((data ?? []).map((r) => normEmail(String(r.email))).filter(Boolean))];
}

/** Същите хора като `newLeadNotifyEmails`, но с id — за да се знае кой е в ротацията. */
export async function newLeadNotifyMembers(): Promise<Array<{ id: string; email: string }>> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("team_members")
    .select("id, email")
    .eq("active", true)
    .eq("notify_new_leads", true);
  return ((data ?? []) as Array<{ id: string; email: string | null }>)
    .map((r) => ({ id: r.id, email: normEmail(String(r.email ?? "")) }))
    .filter((r) => r.email);
}

/** Имената по id — за списъци, в които стои само id-то. */
export async function memberNames(): Promise<Map<string, string>> {
  const sb = createServiceClient();
  const { data } = await sb.from("team_members").select("id, full_name");
  return new Map(((data ?? []) as Array<{ id: string; full_name: string }>).map((m) => [m.id, m.full_name]));
}
