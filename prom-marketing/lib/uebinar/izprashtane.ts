import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { sendRelayEmail } from "@/lib/email/resend";
import { loadIvailoClaims } from "@/lib/team/ivailo";
import { NA_ZHIVO } from "./na-zhivo";
import { NAPOMNYANIA, sglobiImeil } from "./napomnyania";
import { OTPISVANE_TYPE, otpisvaneLink } from "./otpisvane";
import { UEBINAR_LINKOVE } from "./linkove";
import { nevalidenImeil, nevalidenTelefon } from "./zapis";

/**
 * Изпращането за уебинара — общо за крона (/api/cron/uebinar, на 5 мин.) и за
 * записването (/api/uebinar/register, веднага).
 *
 * Ивайло, 26.11.2026: „направи имейла веднага да им идва, щом се запишат“ →
 * потвърждението (№1) и SMS-ът при записване тръгват още докато човекът е на
 * страницата; кронът е резервата (ако нещо не стигне, той го праща след ≤ 5 мин.).
 * Ключът в automation_events е един и същ → никога два пъти.
 */

type Sb = ReturnType<typeof createServiceClient>;

export const SLUG = NA_ZHIVO.slug;
export const EV_IMEIL = "uebinar_imeil";
export const EV_NOTIFIER = "uebinar_notifier";
/** Ключът „човекът е подаден към Notifier“ — един на човек и издание. */
export const notifierKluch = (contactId: string, slug: string = SLUG): string => `uebinar:${slug}:notifier:${contactId}`;
/**
 * Пратен от екипа („🎓 Прати на уебинара“) — БЕЗ SMS (Ивайло, 01.12.2026 ~17:00: „Без SMS,
 * той ще им праща лично съобщение във Viber с групата“). Ключът на Notifier се заема с
 * този detail ПРЕДИ записването → никой път (веднага, кронът, повторно записване) не го подава.
 */
export const BEZ_SMS_DETAIL = { bez_sms: "пратен от екипа, линкът се праща лично във Viber" } as const;
/** Не получават: клиенти и хора в оферта (плюс Академията и отписаните — виж nePoluchava). */
export const BEZ = new Set(["won", "offer_sent", "negotiating"]);
/** automation_events приема само success / failed / skipped → „запазеното“ е skipped. */
export const ZAPAZENO = "skipped";

export interface Zapisan {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  stage: string | null;
  source?: string | null;
  created_at?: string | null;
}

export function podatel(): string {
  // Собственият Resend ключ на ivailopetev.com → писмата са от ivailo@ivailopetev.com.
  if (process.env.RESEND_UEBINAR_API_KEY) return process.env.UEBINAR_EMAIL_FROM || "Ивайло Петев <ivailo@ivailopetev.com>";
  const raw = process.env.EMAIL_FROM || "ivailo@promarketing.pw";
  const m = /<([^>]+)>/.exec(raw);
  return `Ивайло Петев <${(m ? m[1] : raw).trim()}>`;
}

/** Със собствения ключ на ivailopetev.com (Resend на Ивайло), ако го има; иначе с общия на сайта. */
export async function prati(args: Parameters<typeof sendRelayEmail>[0]): Promise<{ id: string | null; error: string | null; statusCode: number | null }> {
  const key = process.env.RESEND_UEBINAR_API_KEY;
  if (!key) return sendRelayEmail(args);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(args.idempotencyKey ? { "Idempotency-Key": args.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: args.from,
        to: args.to,
        subject: args.subject,
        html: args.html,
        text: args.text,
        reply_to: args.replyTo,
        headers: args.headers,
        tags: args.tags,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const j = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (!res.ok) return { id: null, error: `${j.name ?? res.status}: ${j.message ?? ""}`, statusCode: res.status };
    return { id: j.id ?? null, error: null, statusCode: null };
  } catch (e) {
    return { id: null, error: e instanceof Error ? e.message : String(e), statusCode: null };
  }
}

export async function kamNotifier(key: string, webinar: string, lead: { name: string; phone?: string; email?: string }): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`https://notifierbg.com/api/v1/webinars/${encodeURIComponent(webinar)}/registrants`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { ok: true };
    return { ok: false, error: `${res.status}: ${(await res.text()).slice(0, 200)}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export type Izhod = "prateno" | "veche" | "greshka" | "lipsva";

/** Писмо №n на човека СЕГА: запазва ключа → праща → записва. Лимит (429) → ключът се освобождава. */
export async function pratiImeil(sb: Sb, c: Zapisan, n: number): Promise<Izhod> {
  const email = (c.email ?? "").trim();
  if (!email) return "lipsva";
  const key = `uebinar:${SLUG}:imeil:${n}:${c.id}`;
  const { data: claim, error: claimErr } = await sb
    .from("automation_events")
    .insert({ event_type: EV_IMEIL, status: ZAPAZENO, related_contact_id: c.id, idempotency_key: key, summary: `Уебинар · писмо №${n}` })
    .select("id")
    .single();
  if (claimErr || !claim) return "veche";
  const id = (claim as { id: string }).id;
  const link = otpisvaneLink(c.id);
  const m = sglobiImeil(n, c.full_name, link, email);
  const r = await prati({
    from: podatel(),
    to: email,
    subject: m.tema,
    html: m.html,
    text: m.tekst,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    headers: { "List-Unsubscribe": `<${link}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    tags: [{ name: "uebinar", value: SLUG.replace(/[^a-zA-Z0-9_-]/g, "_") }, { name: "imeil", value: String(n) }],
    idempotencyKey: key.slice(0, 256),
  });
  await sb
    .from("automation_events")
    .update({ status: r.error ? "failed" : "success", detail: r.error ? { error: r.error, status: r.statusCode } : { resend_id: r.id } })
    .eq("id", id);
  if (r.error) {
    if (r.statusCode === 429) await sb.from("automation_events").delete().eq("id", id);
    return "greshka";
  }
  return "prateno";
}

/** Колко след началото уебинарът се смята за свършил (за Notifier). */
export const NOTIFIER_SLED_NACHALOTO_MS = 4 * 3600_000;

/** Свършил ли е уебинарът на изданието (началото + 4 ч.) — тогава Notifier отказва нови хора. */
export function uebinarZavarshil(now: number = Date.now()): boolean {
  return now > new Date(NA_ZHIVO.dateISO).getTime() + NOTIFIER_SLED_NACHALOTO_MS;
}

/** Човекът към Notifier СЕГА (там са SMS-ите; първият тръгва веднага). Неуспех → ключът се освобождава за крона. */
export async function kamNotifierSega(sb: Sb, c: Zapisan): Promise<Izhod> {
  const nKey = process.env.NOTIFIER_API_KEY;
  const nWeb = UEBINAR_LINKOVE.notifierWebinar;
  if (!nKey || !nWeb || !c.phone) return "lipsva";
  // Уебинарът е минал: Notifier връща 422 „This webinar has already ended“, ключът се
  // освобождаваше и кронът пробваше всеки записан наново на всеки 5 мин. (29.11–16.12.2026,
  // 288 грешки). След края нищо не се подава — новото издание сменя dateISO и тръгва само.
  if (uebinarZavarshil()) return "lipsva";
  const key = notifierKluch(c.id);
  const { data: claim, error } = await sb
    .from("automation_events")
    .insert({ event_type: EV_NOTIFIER, status: ZAPAZENO, related_contact_id: c.id, idempotency_key: key, summary: "Уебинар · към Notifier (SMS)" })
    .select("id")
    .single();
  if (error || !claim) return "veche";
  const id = (claim as { id: string }).id;
  const name = (c.full_name ?? "").trim() || "Без име";
  const email = (c.email ?? "").trim();
  // Без имейл (пратен от екипа по телефона, 01.12.2026) — полето не се праща празно.
  const r = await kamNotifier(nKey, nWeb, email ? { name, phone: c.phone, email } : { name, phone: c.phone });
  if (r.ok) {
    await sb.from("automation_events").update({ status: "success", detail: {} }).eq("id", id);
    return "prateno";
  }
  // Notifier не приема номера (измислен или в непознат формат). Това няма да се оправи с
  // нов опит: досега ключът се освобождаваше и кронът пробваше същия номер на всеки 5 минути
  // (стотици еднакви грешки за един човек, 26–28.11.2026). Сега: пробваме веднъж без телефон
  // (остава в списъка и може да влезе с имейла си, само SMS няма да получи) и ключът ОСТАВА —
  // успял или не, повече не се опитва.
  if (nevalidenTelefon(r.error)) {
    const bez = email ? await kamNotifier(nKey, nWeb, { name, email }) : { ok: false, error: "няма имейл" };
    await sb
      .from("automation_events")
      .update({
        status: bez.ok ? "success" : "failed",
        detail: { bez_telefon: true, greshka: (r.error ?? "").slice(0, 300), ...(bez.ok ? {} : { bez_telefon_greshka: (bez.error ?? "").slice(0, 300) }) },
      })
      .eq("id", id);
    console.warn("[uebinar] notifier: невалиден телефон, записан без SMS:", bez.ok ? "да" : "не");
    return bez.ok ? "prateno" : "greshka";
  }
  // Notifier иска имейл, а човекът няма: и това не се оправя с нов опит — ключът остава.
  if (!email && nevalidenImeil(r.error)) {
    await sb.from("automation_events").update({ status: "failed", detail: { bez_imeil: true, greshka: (r.error ?? "").slice(0, 300) } }).eq("id", id);
    return "greshka";
  }
  await sb.from("automation_events").delete().eq("id", id);
  console.error("[uebinar] notifier", r.error);
  return "greshka";
}

export type NePoluchavaZashto = "klient" | "otpisan" | "akademia";

/** Защо човекът НЕ получава: клиент/оферта, отписан от писмата, Академията (правилото на Ивайло); null = получава. */
export async function zashtoNePoluchava(sb: Sb, c: Zapisan, now: Date = new Date()): Promise<NePoluchavaZashto | null> {
  if (BEZ.has(c.stage ?? "")) return "klient";
  const { data: otp } = await sb.from("contact_activities").select("id").eq("activity_type", OTPISVANE_TYPE).eq("contact_id", c.id).limit(1);
  if ((otp ?? []).length > 0) return "otpisan";
  try {
    const claims = await loadIvailoClaims([c], { now }, sb);
    return claims.get(c.id)?.why === "akademia" ? "akademia" : null;
  } catch {
    return null;
  }
}

/** Кой НЕ получава нищо: клиент/оферта, Академията (правилото на Ивайло), отписан. */
export async function nePoluchava(sb: Sb, c: Zapisan, now: Date = new Date()): Promise<boolean> {
  return (await zashtoNePoluchava(sb, c, now)) !== null;
}

/** Какво е тръгнало веднага след записването. „spryano“ = по правилата не му се праща. */
export interface VednagaRezultat {
  imeil: Izhod | "spryano";
  sms: Izhod | "spryano";
  zashto: NePoluchavaZashto | null;
}

/**
 * Веднага след записването (вика се от /api/uebinar/register в `after`):
 * потвърждението „Мястото ти е запазено“ (№1) и SMS-ът при записване.
 * „Бързият въпрос“ (№0) идва 10 мин. по-късно от крона.
 */
export async function vednagaSledZapisvane(
  contactId: string,
  opts: {
    /**
     * Пратен от екипа (01.12.2026 ~17:00): само писмата — никакъв Notifier/SMS (линка за
     * канала сетърът го праща лично във Viber). Резултатът е винаги обект (за картата).
     */
    otEkipa?: boolean;
  } = {}
): Promise<VednagaRezultat | null> {
  if (!NAPOMNYANIA.vklyucheni) return null;
  const sb = createServiceClient();
  const { data } = await sb.from("contacts").select("id, full_name, email, phone, stage, source, created_at").eq("id", contactId).maybeSingle();
  const c = data as Zapisan | null;
  if (!c) return null;
  const zashto = await zashtoNePoluchava(sb, c);
  if (opts.otEkipa) {
    // Без Notifier по никой път: писмо №1 само ако получава писма (не клиент, не отписан, не Академията).
    const start = new Date(NA_ZHIVO.dateISO).getTime();
    const imeil = zashto ? "spryano" : Date.now() < start ? await pratiImeil(sb, c, 1) : "lipsva";
    return { imeil, sms: "spryano", zashto };
  }
  // Лендингът — както досега: писмо №1 + Notifier (SMS-ите).
  if (zashto) return null;
  const start = new Date(NA_ZHIVO.dateISO).getTime();
  const imeil = Date.now() < start ? await pratiImeil(sb, c, 1) : "lipsva";
  const sms = await kamNotifierSega(sb, c);
  return { imeil, sms, zashto };
}
