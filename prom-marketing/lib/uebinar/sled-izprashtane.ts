import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { NA_ZHIVO } from "./na-zhivo";
import { EV_IMEIL, SLUG, ZAPAZENO, podatel, prati } from "./izprashtane";
import { otpisvaneLink } from "./otpisvane";
import { isOptedOut, loadOptOuts, type OptOuts } from "@/lib/email/opt-out";
import { kluchImeil, kluchTelefon, uebinarKluch } from "./prisastvie-rules";
import {
  EV_SLED,
  SLED,
  SLED_CREATED_BY,
  dalzhimoSled,
  sglobiSled,
  sofiaPolunosht,
  vPoredicata,
  variantZa,
  zashtoNe,
  type Opit,
  type Pateka,
  type SledN,
} from "./sled-uebinara";

/**
 * Изпращането на поредицата „След уебинара“ — вика се от крона /api/cron/uebinar
 * (на 5 мин.), със същия подател, същия ключ в Resend и същата защита срещу
 * двойно пращане (ключ в automation_events, после пращане).
 *
 * Всичко се проверява в момента на пращане: преди всяко писмо се четат наново
 * картонът и записаните часове на човека.
 */

type Sb = ReturnType<typeof createServiceClient>;

const OPIT_TIPOVE = ["call", "meeting", "voice_outbound"];
const pauza = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Karton {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  stage: string | null;
  followup_status: string | null;
}

export interface SledRezultat {
  pismo: SledN | null;
  prateni: number;
  greshki: number;
  propusnati: Record<string, number>;
}

async function poParcheta<T>(ids: string[], fn: (part: string[]) => PromiseLike<{ data: T[] | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await fn(ids.slice(i, i + 200));
    out.push(...(data ?? []));
  }
  return out;
}

/**
 * Записвал ли си е час изобщо (жив запис, не отменен/отказан), по имейл или телефон.
 * Ивайло, 04.12.2026: „хора, които са си записали вече час, не искам да им пращаме“ —
 * затова броим всеки час, не само тези след уебинара (`start` остава за подписа).
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function imaChas(sb: Sb, email: string | null, phone: string | null, start: number): Promise<boolean> {
  const e = kluchImeil(email);
  const t = kluchTelefon(phone);
  const usl: string[] = [];
  if (e && !/[,()]/.test(e)) usl.push(`attendee_email.ilike.${e}`);
  if (t) usl.push(`attendee_phone.ilike.%${t}`);
  if (usl.length === 0) return false;
  const { data, error } = await sb
    .from("bookings")
    .select("status, created_at, scheduled_at")
    .or(usl.join(","))
    .limit(50);
  if (error) throw new Error(`bookings: ${error.message}`);
  return ((data ?? []) as Array<{ status: string }>).some((b) => b.status !== "cancelled" && b.status !== "rejected");
}

/**
 * Един такт: ако сега е прозорецът на П1/П2/П3 — праща го на всеки записан,
 * който още не го е получил и не попада в изключенията.
 */
export async function pratiSledUebinara(
  sb: Sb,
  args: {
    ids: string[];
    /** Записаните само за предишни издания (29.11) — получават П2 и П3 (Ивайло, 04.12: „имейл кампания… заедно с календара“). */
    idsPredishni?: string[];
    akademia: ReadonlySet<string>;
    otpisani: ReadonlySet<string>;
    now: number;
    doKoga: number;
  }
): Promise<SledRezultat> {
  const out: SledRezultat = { pismo: null, prateni: 0, greshki: 0, propusnati: {} };
  if (!SLED.vklyucheni || !vPoredicata(args.now)) return out;
  const n = dalzhimoSled(args.now, new Set());
  if (!n) return out;
  out.pismo = n;
  const start = Date.parse(NA_ZHIVO.dateISO);
  const skip = (why: string) => (out.propusnati[why] = (out.propusnati[why] ?? 0) + 1);

  // Кой вече е получил това писмо.
  const prefix = `uebinar:${SLUG}:sled:${n}:`;
  const { rows: veche } = await allRows<{ idempotency_key: string }>((from, to) =>
    sb.from("automation_events").select("idempotency_key").eq("event_type", EV_SLED).like("idempotency_key", `${prefix}%`).order("id").range(from, to)
  );
  const poluchili = new Set(veche.map((v) => v.idempotency_key.slice(prefix.length)));
  const adresati = n >= 2 ? [...new Set([...args.ids, ...(args.idsPredishni ?? [])])] : args.ids;
  const ostavat = adresati.filter((id) => !poluchili.has(id));
  if (ostavat.length === 0) return out;

  // Екипът (всички имейли от team_members, и неактивните).
  const { data: tm } = await sb.from("team_members").select("email");
  const ekip = new Set(((tm ?? []) as Array<{ email: string | null }>).map((m) => kluchImeil(m.email)).filter(Boolean) as string[]);
  const reply = kluchImeil(process.env.EMAIL_REPLY_TO);
  if (reply) ekip.add(reply);

  // Кой е бил на уебинара (Notifier → uebinar_prisastvie).
  const pris = await poParcheta<{ contact_id: string; vlyazal_at: string | null }>(ostavat, (part) =>
    sb.from("uebinar_prisastvie").select("contact_id, vlyazal_at").eq("uebinar", uebinarKluch(NA_ZHIVO.dateISO)).in("contact_id", part)
  );
  const prisastvie = new Map(pris.map((p) => [p.contact_id, !!p.vlyazal_at]));

  // Писмата за уебинара днес (един имейл на човек на ден).
  const { rows: dnes } = await allRows<{ related_contact_id: string | null }>((from, to) =>
    sb
      .from("automation_events")
      .select("related_contact_id")
      .in("event_type", [EV_IMEIL, EV_SLED])
      .neq("status", "failed")
      .gte("created_at", new Date(sofiaPolunosht(args.now)).toISOString())
      .order("id")
      .range(from, to)
  );
  const dnesImat = new Set(dnes.map((d) => d.related_contact_id).filter(Boolean) as string[]);

  // Едно отписване за всички потоци (11.12.2026, lib/email/opt-out.ts): натиснал ли е
  // „Спри писмата“ в поредиците — и по друг картон със същия имейл — „След уебинара“
  // също мълчи. Не се прочете ли — днес не тръгва нищо (утре пак).
  let otpisaniVsichki: OptOuts;
  try {
    otpisaniVsichki = await loadOptOuts(sb);
  } catch (e) {
    console.error("[uebinar/sled] отписаните", e instanceof Error ? e.message : e);
    skip("грешка при отписаните");
    return out;
  }

  for (const id of ostavat) {
    if (Date.now() > args.doKoga) break;

    // Проверката в момента на пращане: картонът, часовете, обажданията.
    const { data: k } = await sb.from("contacts").select("id, full_name, email, phone, stage, followup_status").eq("id", id).maybeSingle();
    const c = k as Karton | null;
    if (!c) {
      skip("няма картон");
      continue;
    }
    let zapisalChas: boolean;
    try {
      zapisalChas = await imaChas(sb, c.email, c.phone, start);
    } catch (e) {
      console.error("[uebinar/sled]", e instanceof Error ? e.message : e);
      skip("грешка при проверката");
      continue;
    }
    const { data: akt } = await sb
      .from("contact_activities")
      .select("activity_type, metadata")
      .eq("contact_id", id)
      .in("activity_type", OPIT_TIPOVE)
      .gte("occurred_at", new Date(start).toISOString())
      .limit(200);
    const opiti: Opit[] = ((akt ?? []) as Array<{ activity_type: string; metadata: Record<string, unknown> | null }>).map((a) => ({
      activity_type: a.activity_type,
      outcome: typeof a.metadata?.outcome === "string" ? (a.metadata.outcome as string) : null,
    }));

    const why = zashtoNe({
      email: c.email,
      full_name: c.full_name,
      stage: c.stage,
      followup_status: c.followup_status,
      zapisalChas,
      otpisan: args.otpisani.has(id) || isOptedOut(otpisaniVsichki, c),
      akademia: args.akademia.has(id),
      ekip: ekip.has(kluchImeil(c.email) ?? ""),
      opiti,
      dnesImaPismo: dnesImat.has(id),
    });
    if (why) {
      skip(why);
      continue;
    }

    const pateka: Pateka = prisastvie.has(id) ? (prisastvie.get(id) ? "gledal" : "propusnal") : "neyasno";
    const variant = n === 1 ? null : variantZa(opiti);
    const r = await pratiEdno(sb, c, n, pateka, variant);
    if (r === "prateno") {
      out.prateni += 1;
      dnesImat.add(id);
    } else if (r === "greshka") out.greshki += 1;
    if (r !== "veche") await pauza(550); // Resend: 2 заявки в секунда
  }
  return out;
}

async function pratiEdno(sb: Sb, c: Karton, n: SledN, pateka: Pateka, variant: ReturnType<typeof variantZa>): Promise<"prateno" | "veche" | "greshka"> {
  const email = (c.email ?? "").trim();
  const key = `uebinar:${SLUG}:sled:${n}:${c.id}`;
  const { data: claim, error } = await sb
    .from("automation_events")
    .insert({ event_type: EV_SLED, status: ZAPAZENO, related_contact_id: c.id, idempotency_key: key, summary: `Уебинар · след · П${n}` })
    .select("id")
    .single();
  if (error || !claim) return "veche";
  const evId = (claim as { id: string }).id;
  const link = otpisvaneLink(c.id);
  const m = sglobiSled(n, { pateka, variant, fullName: c.full_name, otpisvane: link });
  const r = await prati({
    from: podatel(),
    to: email,
    subject: m.tema,
    html: m.html,
    text: m.tekst,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    headers: { "List-Unsubscribe": `<${link}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    tags: [
      { name: "uebinar", value: SLUG.replace(/[^a-zA-Z0-9_-]/g, "_") },
      { name: "sled", value: String(n) },
    ],
    idempotencyKey: key.slice(0, 256),
  });
  await sb
    .from("automation_events")
    .update({
      status: r.error ? "failed" : "success",
      detail: r.error ? { error: r.error, status: r.statusCode } : { resend_id: r.id, pateka, variant },
    })
    .eq("id", evId);
  if (r.error) {
    if (r.statusCode === 429) await sb.from("automation_events").delete().eq("id", evId);
    return "greshka";
  }
  const { error: aErr } = await sb.from("contact_activities").insert({
    contact_id: c.id,
    activity_type: "email_sent",
    title: `Уебинар · след · П${n}: ${m.tema}`,
    body: `Автоматично писмо до ${email} (поредицата след уебинара, ${pateka}${variant ? `, ${variant}` : ""}). Отговорите идват в Gmail-а.`,
    occurred_at: new Date().toISOString(),
    created_by: SLED_CREATED_BY,
    metadata: { uebinar: SLUG, sled: n, pateka, variant, resend_id: r.id, to: email, auto: true },
  });
  if (aErr) console.error("[uebinar/sled] activity", aErr.message);
  return "prateno";
}
