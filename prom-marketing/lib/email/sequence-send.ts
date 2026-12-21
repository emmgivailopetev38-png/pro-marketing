import "server-only";
import { sendEmail } from "./resend";
import { podatel, prati } from "@/lib/uebinar/izprashtane";
import type { Audience } from "./nurture-rules";

/**
 * Изпращането на едно писмо от поредиците — общо за студената и топлия кръг
 * (11.12.2026, имейл маркетинг v2).
 *
 *   🏢 фирмите — `sendEmail` (EMAIL_FROM = ivailo@promarketing.pw), както досега.
 *   🎓 програмата — `prati()` + `podatel()` от уебинара: Ивайло Петев
 *      <ivailo@ivailopetev.com>, собственият Resend на Ивайло. Човекът е видял
 *      Ивайло, не Pro Marketing, а акаунтът на promarketing.pw никога не е минавал
 *      ~45 писма на ден.
 *
 * Всяко писмо носи `List-Unsubscribe` + `List-Unsubscribe-Post: One-Click`
 * (RFC 8058): Gmail и Yahoo го искат от масовите податели от 2024, и показват
 * „Отписване“ до името — вместо бутона „Спам“.
 */

export type Sender = "promarketing" | "ivailopetev";

/** Gmail-ът на Ивайло — там идват отговорите, ако EMAIL_REPLY_TO липсва. */
export const REPLY_FALLBACK = "emmgivailopetev38@gmail.com";

export function replyToAddress(): string {
  return process.env.EMAIL_REPLY_TO || REPLY_FALLBACK;
}

/** Кой подател праща на тази аудитория. Без собствения ключ на ivailopetev.com `prati()` минава през общия акаунт. */
export function senderFor(audience: Audience): Sender {
  return audience === "programa" && process.env.RESEND_UEBINAR_API_KEY ? "ivailopetev" : "promarketing";
}

/** Заглавките за отписване с един клик. Без линк (липсва ключът) — без заглавки. */
export function unsubscribeHeaders(url: string | undefined): Record<string, string> {
  return url ? { "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : {};
}

/** Resend приема в таговете само латиница, цифри, _ и -. */
function tagValue(v: string): string {
  return v.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 256) || "x";
}

export async function deliverSequenceEmail(args: {
  audience: Audience;
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
  /** lead_sequence / warm_sequence */
  flow: string;
  stepKey: string;
  /** `seq:<contactId>:<step>` — повторен опит (уебхукът и кронът едновременно) не праща второ писмо */
  idempotencyKey: string;
}): Promise<{ id: string | null; error: string | null; sender: Sender }> {
  const sender = senderFor(args.audience);
  const headers = unsubscribeHeaders(args.unsubscribeUrl);
  const tags = [
    { name: "flow", value: tagValue(args.flow) },
    { name: "step", value: tagValue(args.stepKey) },
    { name: "produkt", value: tagValue(args.audience) },
  ];
  const replyTo = replyToAddress();
  const idempotencyKey = args.idempotencyKey.slice(0, 256);

  if (args.audience === "programa") {
    const r = await prati({
      from: podatel(),
      to: args.to,
      subject: args.subject,
      html: args.html,
      text: args.text,
      replyTo,
      headers,
      tags,
      idempotencyKey,
    });
    return { id: r.id, error: r.error, sender };
  }
  const r = await sendEmail({ to: args.to, subject: args.subject, html: args.html, text: args.text, replyTo, headers, tags, idempotencyKey });
  return { id: r.id, error: r.error, sender };
}

export const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
