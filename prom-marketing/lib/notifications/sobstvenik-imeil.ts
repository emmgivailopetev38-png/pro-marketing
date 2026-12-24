import "server-only";
import { sendEmail } from "@/lib/email/resend";
import { sglobiPismo, type PismoDoSobstvenika } from "./sobstvenik-imeil-rules";

/**
 * Писмо САМО до собственика, редом с Telegram известието (не вместо него).
 * Стои извън lib/team нарочно: вика го и порталът на партньора, който е изолиран
 * от екипа (lib/partnyor/izolacia.test.ts). Никога не хвърля: падне ли пощата,
 * поръчката и записът на клиента пак минават.
 */

/** Същият ред като ownerEmail() в lib/team/notify.ts. */
export function sobstvenikImeil(): string {
  return (
    process.env.EMAIL_REPLY_TO?.trim() ||
    (process.env.ALLOWED_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim()).filter(Boolean)[0] ||
    "emmgivailopetev38@gmail.com"
  );
}

export async function imeilDoSobstvenika(
  p: PismoDoSobstvenika,
  opts: { vid: "demo-ekip" | "demo-partnyor" | "afiliat-klient"; idempotencyKey?: string }
): Promise<boolean> {
  try {
    const { subject, html, text } = sglobiPismo(p);
    const r = await sendEmail({
      to: sobstvenikImeil(),
      subject,
      html,
      text,
      tags: [
        { name: "potok", value: "sobstvenik" },
        { name: "vid", value: opts.vid },
      ],
      ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
    });
    if (r.error) console.error(`[sobstvenik-imeil] ${opts.vid}:`, r.error);
    return !r.error;
  } catch (e) {
    console.error(`[sobstvenik-imeil] ${opts.vid}:`, e);
    return false;
  }
}
