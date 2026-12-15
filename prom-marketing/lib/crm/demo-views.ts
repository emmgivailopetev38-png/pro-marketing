import { createServiceClient } from "@/lib/supabase/service";
import { tgNotify } from "@/lib/notifications/telegram";
import { isoToSofiaLocal } from "@/lib/team/time";
import { VERTICAL_DEMOS } from "@/lib/email/sequence-layout";
import { protokolEtiket } from "@/lib/protokol/firmi";
import { demoZaPath } from "@/lib/demo/registar";
import { kuka, nameriGrupa, nameriKlip } from "@/lib/site/otzivi-sreshti";

/**
 * Личният линк към демото от писмата — `/demo?k=<първите 8 знака от id-то>`.
 *
 * Писмото обещава „линкът е твой — по него виждам, че си влизал“. До 20.10.2026
 * това не беше вярно: Vercel Analytics не е пуснат и нищо не четеше `k`.
 * Сега маякът в `app/demo/layout.tsx` праща посещението тук, а то влиза в
 * картона като „👀 Отвори демото“ — веднъж на ден на човек, със списък на
 * страниците, които е отворил този ден.
 */

/** Колко страници пазим за един ден — повече е шум, не информация. */
const MAX_PAGES = 12;

/** `k` → граници на uuid-а: id-тата, започващи с тези 8 знака. */
export function demoKeyRange(k: string): { lo: string; hi: string } | null {
  const key = k.trim().toLowerCase();
  if (!/^[0-9a-f]{8}$/.test(key)) return null;
  return { lo: `${key}-0000-0000-0000-000000000000`, hi: `${key}-ffff-ffff-ffff-ffffffffffff` };
}

/**
 * /otzivi — видео отзивите (11.12.2026). Същият личен ключ `k` от писмото,
 * но в картона е свой ред: „👀 Гледа отзивите“, отделно от демото.
 */
export function isOtziviPath(path: string): boolean {
  return /^\/otzivi\/?$/.test(path) || sreshtiEtiket(path) !== null;
}

/** „Отзиви от срещите“ (15.12.2026): /otzivi/sreshti, /otzivi/sreshti/grupa/<група>, /otzivi/sreshti/<клип>. */
const SRESHTI_PATH = /^\/otzivi\/sreshti(?:\/grupa\/([a-z0-9-]{1,60})|\/([a-z0-9-]{1,80}))?\/?$/;

/** Коя страница от „Отзиви от срещите“ е отворена, с етикета от JSON-а (без имена). */
function sreshtiEtiket(path: string): string | null {
  const m = SRESHTI_PATH.exec(path);
  if (!m) return null;
  // Несъществуващ клип или група не е страница с отзиви: нищо не влиза в картона.
  if (m[1]) {
    const g = nameriGrupa(m[1]);
    return g ? `отзивите от срещите · група „${g.ime}“` : null;
  }
  if (m[2]) {
    const k = nameriKlip(m[2]);
    if (!k) return null;
    // Куката показва КОЙ клип е гледан (26 клипа са с един и същ етикет).
    const duma = kuka(k);
    return `отзив от среща · ${k.etiket} · „${duma.length > 60 ? `${duma.slice(0, 57)}…` : duma}“`;
  }
  return "отзивите от срещите (всички)";
}

/** Какво е посещението: демото или страницата с отзивите (отделни редове за деня). */
export function viewKind(path: string): "demo" | "otzivi" {
  return isOtziviPath(path) ? "otzivi" : "demo";
}

/** „/demo/b2b“ → „B2B и фирми“; „/demo“ → „голямото демо“; „/demo/protokol/tisoft“ → „Протоколи · ТИСОФТ НЕТ“; „/otzivi“ → „видео отзивите“. */
export function demoPageLabel(path: string): string {
  if (isOtziviPath(path)) return sreshtiEtiket(path) ?? "видео отзивите";
  const [, , slug, firma] = path.replace(/\/+$/, "").split("/");
  if (!slug) return "голямото демо";
  if (slug === "hotel") return "Хотел / СПА";
  if (slug === "protokol") return protokolEtiket(firma);
  // Личните демота от регистъра (15.12.2026) — „3D агент за интериора · Илиян Бериша“.
  const lichno = demoZaPath(path);
  if (lichno) return `${lichno.tema} · ${lichno.ime}`;
  return VERTICAL_DEMOS.find((d) => d.slug === slug)?.label ?? slug;
}

/**
 * /demo, /demo/<бранш>, персонализираните /demo/<демо>/<фирма> (напр. /demo/protokol/tisoft),
 * подстраниците им /demo/<демо>/<фирма>/<част> (/demo/barber/grit/obuchenie, 15.12.2026) и /otzivi.
 */
export function isDemoPath(path: string): boolean {
  return /^\/demo(\/[a-z0-9-]+){0,3}\/?$/.test(path) || isOtziviPath(path);
}

export async function recordDemoView(
  k: string,
  path: string,
  now: Date = new Date()
): Promise<{ logged: boolean; reason?: string }> {
  const range = demoKeyRange(k);
  if (!range || !isDemoPath(path)) return { logged: false, reason: "bad_input" };
  const sb = createServiceClient();

  // Точно един картон с това начало — 8 знака hex са 4 милиарда комбинации,
  // но два еднакви не се гадаят: тогава не пишем нищо.
  const { data: hits } = await sb
    .from("contacts")
    .select("id, full_name, company")
    .gte("id", range.lo)
    .lte("id", range.hi)
    .limit(2);
  const found = (hits ?? []) as Array<{ id: string; full_name: string | null; company: string | null }>;
  if (found.length !== 1) return { logged: false, reason: found.length ? "ambiguous" : "unknown_key" };
  const contact = found[0];

  const day = isoToSofiaLocal(now).slice(0, 10);
  const page = demoPageLabel(path);
  // Демото и отзивите са различни редове за деня (`kind`), иначе отзивите влизат под „Отвори демото“.
  const kind = viewKind(path);
  const { data: today } = await sb
    .from("contact_activities")
    .select("id, metadata")
    .eq("contact_id", contact.id)
    .eq("activity_type", "demo_view")
    .contains("metadata", { day, kind })
    .maybeSingle();

  if (today) {
    const meta = (today.metadata ?? {}) as Record<string, unknown>;
    const pages = Array.isArray(meta.pages) ? (meta.pages as string[]) : [];
    if (pages.includes(page) || pages.length >= MAX_PAGES) return { logged: false, reason: "already_today" };
    const next = [...pages, page];
    // Пътищата за деня (15.12.2026) — блокът „🎁 Демота“ в картона брои по тях кое демо е отваряно.
    const paths = Array.isArray(meta.paths) ? (meta.paths as string[]) : typeof meta.path === "string" ? [meta.path] : [];
    await sb
      .from("contact_activities")
      .update({ metadata: { ...meta, pages: next, paths: paths.includes(path) ? paths : [...paths, path] }, body: `Страници: ${next.join(", ")}` })
      .eq("id", today.id);
    return { logged: true };
  }

  await sb.from("contact_activities").insert({
    contact_id: contact.id,
    activity_type: "demo_view",
    title: kind === "otzivi" ? "👀 Гледа отзивите" : `👀 Отвори демото от писмото (${page})`,
    body: `Страници: ${page}`,
    occurred_at: now.toISOString(),
    metadata: { day, kind, pages: [page], paths: [path], k: k.toLowerCase(), path },
    created_by: "demo_tracker",
  });
  await tgNotify.demoViewed(contact.full_name || contact.company || "Лийд", page, contact.id);
  return { logged: true };
}
