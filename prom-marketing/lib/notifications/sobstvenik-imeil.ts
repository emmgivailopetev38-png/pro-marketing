import "server-only";
import { sendEmail } from "@/lib/email/resend";
import { sglobiPismo, type PismoDoSobstvenika } from "./sobstvenik-imeil-rules";

/**
 * Писмо САМО до собственика, редом с Telegram известието (не вместо него).
 * Стои извън lib/team нарочно: вика го и порталът на партньора, който е изолиран
 * от екипа (lib/partnyor/izolacia.test.ts). Никога не хвърля: падне ли пощата,
 * поръчката и записът на клиента пак минават. Увисне ли пощата, чакаме най-много
 * TAIMAUT_MS: писмото се вика и от формите на сайта (zakachiOtLink), преди лийдът
 * да стигне до екипа.
 */

export const TAIMAUT_MS = 5000;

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
  opts: { vid: "demo-ekip" | "demo-partnyor" | "afiliat-klient" | "dogovor"; idempotencyKey?: string }
): Promise<boolean> {
  let chasovnik: ReturnType<typeof setTimeout> | undefined;
  try {
    const { subject, html, text } = sglobiPismo(p);
    const r = await Promise.race([
      sendEmail({
        to: sobstvenikImeil(),
        subject,
        html,
        text,
        tags: [
          { name: "potok", value: "sobstvenik" },
          { name: "vid", value: opts.vid },
        ],
        ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}),
      }),
      new Promise<{ id: null; error: string }>((gotovo) => {
        chasovnik = setTimeout(() => gotovo({ id: null, error: `няма отговор от пощата за ${TAIMAUT_MS} ms` }), TAIMAUT_MS);
      }),
    ]);
    if (r.error) console.error(`[sobstvenik-imeil] ${opts.vid}:`, r.error);
    return !r.error;
  } catch (e) {
    console.error(`[sobstvenik-imeil] ${opts.vid}:`, e);
    return false;
  } finally {
    if (chasovnik) clearTimeout(chasovnik);
  }
}
