/**
 * Картонът на лийда в /ekip (15.12.2026, Ивайло: „всяко кътче на CRM системата да е
 * проследимо от къде какво защо“) — чистите правила: кой какво вижда, как изглежда
 * всеки запис и една времева линия по дни (записите от картона + срещите), най-новото горе.
 */
import type { MeetingNote } from "./sreshta-belezhki";

export interface KartonAkt {
  id: string;
  type: string;
  title: string | null;
  body: string | null;
  at: string;
  by: string | null;
  metadata: Record<string, unknown> | null;
}

export interface KartonSreshta {
  id: string;
  at: string;
  status: string;
  minutes: number;
  /** водещият (замразеният клоузър, иначе собственикът на картона); null = Ивайло */
  closerId: string | null;
  closer: string | null;
  bookedBy: string | null;
  /** букналият лийда, когато е друг (не записалият тази среща) — „👤 Букна: Сезер“ (18.12.2026) */
  bukval?: string | null;
  /** коя поред е срещата на човека — „записа 2-рата среща: Джордж“ */
  poredna?: number | null;
  recording: string | null;
  meetUrl: string | null;
  notes: MeetingNote[];
}

export type KartonViewer = { kind: "owner" } | { kind: "member"; pari: boolean };

/**
 * Източниците на Sales екипа (17.12.2026, Ивайло: „при тях — само тези от сайта, които се букват,
 * и от Meta рекламите“ + „които те си добавят“). Всичко друго (BNI, събития, евро изпълнител,
 * демо фирми, Ели, формата на сайта, Академията…) е само при Ивайло.
 *  · meta_lead — лийд формите в Meta; konsultacia/programa — Meta реклама → нашата страница;
 *  · booking_site/cal_booking — записал се сам за среща от сайта;
 *  · ekip_ruchno/cold_call — вписан от екипа или от студеното му звънене;
 *  · afiliat — препоръчан от афилиейт в профила му /afiliat (22.12.2026); afiliat_test не е;
 *  · uebinar…/webinar — записванията от рекламите за уебинара;
 *  · kampania — попълнил е въпросника на страницата на кампанията (02.01.2027, lib/leads/kampania-liid.ts):
 *    Meta реклама → страницата на маркетинга → въпросникът; звъни се веднага.
 * Картон с друг източник все пак е на екипа само по изключенията в za-ekipa-rules.ts.
 */
export const IZTOCHNICI_ZA_EKIPA: readonly string[] = [
  "meta_lead",
  "konsultacia",
  "programa",
  "booking_site",
  "cal_booking",
  "ekip_ruchno",
  "cold_call",
  "afiliat",
  "webinar",
  "kampania",
];
const ZA_EKIPA_SET: ReadonlySet<string> = new Set(IZTOCHNICI_ZA_EKIPA);

export function iztochnikZaEkipa(source: string | null | undefined): boolean {
  const s = (source ?? "").trim();
  return ZA_EKIPA_SET.has(s) || s.startsWith("uebinar");
}

/** Вижда ли екипът картона по източника (изключенията — в za-ekipa.ts). */
export function kartonVidimZa(source: string | null | undefined, viewer: KartonViewer): boolean {
  return viewer.kind === "owner" || iztochnikZaEkipa(source);
}

/** Записите с пари — суми, фактури, плащания, оферти с цена. Консултантът не ги вижда. */
export const PARI_TIPOVE: ReadonlySet<string> = new Set([
  "payment_received",
  "payment",
  "payment_link_sent",
  "invoice",
  "offer_created",
  "offer_sent",
  "offer_ready",
  "offer",
]);

/** Записите за демо (създадено, пратено, отворено) — носят metadata.demo_path. */
export const DEMO_TIPOVE: ReadonlySet<string> = new Set(["demo_created", "demo_sent", "demo_view"]);

/** Запис за лично демо на Ивайло (`lichno` в регистъра): пътят му е сред личните. */
export function lichnoDemoAkt(a: Pick<KartonAkt, "type"> & { metadata?: KartonAkt["metadata"] }, lichni: ReadonlySet<string>): boolean {
  const path = a.metadata?.demo_path;
  return DEMO_TIPOVE.has(a.type) && typeof path === "string" && lichni.has(path);
}

/** Вижда ли зрителят записа: парите — с право за пари; личните демота на Ивайло — само той. */
export function aktVidimZa(a: Pick<KartonAkt, "type"> & { metadata?: KartonAkt["metadata"] }, viewer: KartonViewer, lichni: ReadonlySet<string> = new Set()): boolean {
  if (viewer.kind === "owner") return true;
  if (lichnoDemoAkt(a, lichni)) return false;
  return viewer.pari || !PARI_TIPOVE.has(a.type);
}

/**
 * Срещите: Ивайло — всички; екипът — само срещите, които води някой от екипа
 * (личните срещи на Ивайло остават негови, както в „📅 Календар“).
 */
export function sreshtaVidimaZa(s: Pick<KartonSreshta, "closerId">, viewer: KartonViewer, ekipIds: ReadonlySet<string>): boolean {
  return viewer.kind === "owner" || (!!s.closerId && ekipIds.has(s.closerId));
}

/** Изходът на срещата с думи — минала без изход е „⚠️ без изход“. */
export function izhodNaSreshta(status: string, at: string, now: Date): { label: string; ton: "emerald" | "rose" | "amber" | "sky" | "neutral" } {
  if (status === "completed") return { label: "✅ дошъл", ton: "emerald" };
  if (status === "no_show") return { label: "🙈 не дошъл", ton: "rose" };
  if (status === "cancelled" || status === "rejected") return { label: "❌ отменена", ton: "neutral" };
  if (new Date(at).getTime() > now.getTime()) return { label: "📅 предстои", ton: "sky" };
  return { label: "⚠️ без изход", ton: "amber" };
}

const TIP: Record<string, string> = {
  afiliat: "🤝 Афилиейт",
  call: "📞 Обаждане",
  note: "📝 Бележка",
  meeting: "🤝 Среща",
  meeting_outcome: "🏁 Изход от среща",
  meeting_recording: "🎥 Запис",
  meeting_scheduled: "📅 Записана среща",
  booking: "📅 Записана среща",
  booking_voice: "📅 Ели записа среща",
  email_sent: "📧 Писмо",
  email: "📧 Писмо",
  email_received: "📨 Отговор по имейл",
  email_draft: "📧 Чернова",
  viber_sent: "💜 Viber",
  viber: "💜 Viber",
  viber_received: "💜 Отговор във Viber",
  whatsapp_sent: "🟢 WhatsApp",
  whatsapp_received: "🟢 Отговор в WhatsApp",
  meta_lead: "📣 Дойде от реклама",
  website_form: "🌐 Форма от сайта",
  team_assigned: "👥 Разпределен",
  escalated: "⏫ Ескалиран",
  stage_change: "🔀 Смяна на етап",
  voice_outbound: "🤖 Ели звъня",
  voice_call: "🤖 Разговор с Ели",
  voice_web_session: "🤖 Ели в сайта",
  voice_callback: "🤖 Ели · обратно обаждане",
  uebinar_registration: "🎓 Записа се за уебинара",
  uebinar_prisastvie: "🎓 Уебинарът",
  uebinar_otpisvane: "🎓 Отписа се",
  offer_created: "📄 Оферта",
  offer_sent: "📄 Пратена оферта",
  offer_ready: "📄 Офертата е готова",
  offer: "📄 Оферта",
  presentation_sent: "📊 Презентация",
  invoice: "🧾 Фактура",
  payment_received: "💰 Плащане",
  payment: "💰 Плащане",
  payment_link_sent: "💳 Линк за плащане",
  demo_view: "👀 Отвори демото",
  demo_created: "🎁 Демо направено",
  demo_sent: "📤 Демото пратено",
  task: "✅ Задача",
  task_done: "✅ Свършена задача",
  followup_scheduled: "⏰ Напомняне",
  reminder: "⏰ Напомняне",
  client_review: "⭐ Отзив",
  client_message: "💬 Клиентът написа",
  team_message: "💬 Съобщение в CRM-а",
};

/** „call“ → „📞 Обаждане“; непознат тип — „• <тип>“. */
export function tipEtiket(type: string): string {
  return TIP[type] ?? `• ${type}`;
}

const URL_RE = /https?:\/\/[^\s<>"')]+/;
const URL_KEYS = ["url", "link", "pdf_url", "offer_url", "public_url", "recording_url", "share_url"];

/** Линкът на записа (оферта, демо, запис) — от metadata, иначе първият в текста. */
export function linkNaAkt(a: Pick<KartonAkt, "title" | "body" | "metadata">): string | null {
  const m = a.metadata ?? {};
  for (const k of URL_KEYS) {
    const v = m[k];
    if (typeof v === "string" && /^https?:\/\//.test(v)) return v;
  }
  const hit = `${a.title ?? ""} ${a.body ?? ""}`.match(URL_RE);
  return hit ? hit[0].replace(/[.,;:]+$/, "") : null;
}

const IZHOD_OBAZHDANE: Record<string, string> = {
  no_answer: "📵 не вдигна",
  voicemail: "📵 гласова поща",
  not_interested: "🙅 не се интересува",
  callback: "🔁 чуване пак",
  callback_requested: "🔁 чуване пак",
  will_call: "☎️ той ще се обади",
  talked: "💬 говорихме",
  answered: "💬 говорихме",
  meeting: "📅 среща",
  sent_to_webinar: "🎓 пратен на уебинара",
  wrong_number: "❓ грешен номер",
  dq: "🚫 DQ",
  handoff: "👤 към Ивайло",
  give_up: "⛔ спряхме",
};

/** Изходът на обаждането с думи (metadata.outcome); непознат код — какъвто е. */
export function izhodNaObazhdane(a: Pick<KartonAkt, "type"> & { metadata?: KartonAkt["metadata"] }): string | null {
  if (a.type !== "call") return null;
  const m = a.metadata ?? {};
  const v = m.outcome ?? m.result ?? m.izhod;
  if (typeof v !== "string" || !v.trim()) return null;
  return IZHOD_OBAZHDANE[v.trim()] ?? v.trim();
}

/** Текстът на записа: body, иначе бележката в metadata.note. */
export function tekstNaAkt(a: Pick<KartonAkt, "body" | "metadata">): string | null {
  const b = (a.body ?? "").trim();
  if (b) return b;
  const n = a.metadata?.note;
  return typeof n === "string" && n.trim() ? n.trim() : null;
}

export type VremeRed = { kind: "akt"; at: string; akt: KartonAkt } | { kind: "sreshta"; at: string; sreshta: KartonSreshta };

/** Една линия: записите и срещите заедно, най-новото горе (при равен час — срещата първа). */
export function vremevaLinia(akt: readonly KartonAkt[], sreshti: readonly KartonSreshta[]): VremeRed[] {
  const out: VremeRed[] = [
    ...sreshti.map((s) => ({ kind: "sreshta" as const, at: s.at, sreshta: s })),
    ...akt.map((a) => ({ kind: "akt" as const, at: a.at, akt: a })),
  ];
  return out.sort((a, b) => b.at.localeCompare(a.at) || (a.kind === b.kind ? 0 : a.kind === "sreshta" ? -1 : 1));
}

/** Денят в София (YYYY-MM-DD) за ISO момент. */
export function denSofia(iso: string): string {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" });
}

/** По дни, в реда на линията (най-новият ден горе). */
export function poDni<T extends { at: string }>(redove: readonly T[]): Array<{ den: string; redove: T[] }> {
  const out: Array<{ den: string; redove: T[] }> = [];
  for (const r of redove) {
    const den = denSofia(r.at);
    const last = out[out.length - 1];
    if (last && last.den === den) last.redove.push(r);
    else out.push({ den, redove: [r] });
  }
  return out;
}

/** Колко записа да покаже („покажи още“ = ?n=): между 50 и 2 000, по подразбиране 80. */
export const KARTON_STRANICA = 80;
export function kolkoDaPokazhe(n: string | null | undefined): number {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v) || v <= 0) return KARTON_STRANICA;
  return Math.min(Math.max(v, 50), 2000);
}
