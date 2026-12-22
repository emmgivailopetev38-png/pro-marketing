import "server-only";
import { sendTelegram } from "@/lib/notifications/telegram";
import { escapeHtml } from "@/lib/text/escape";

/* Telegram до Ивайло за събитията в програмата. Никога не хвърля. */

const SITE = "https://promarketing.pw";

type Koi = { full_name: string; city: string | null; phone: string; test?: boolean };
const red = (...x: (string | null | undefined)[]) => x.map((s) => (s ?? "").trim()).filter(Boolean).map(escapeHtml).join(" · ");
const probno = (a: Koi) => (a.test ? "🧪 " : "");

export async function tgNovAfiliat(a: Koi): Promise<void> {
  await sendTelegram(`${probno(a)}🤝 <b>Нов афилиейт</b>: ${red(a.full_name, a.city, a.phone)}`, {
    buttons: [{ text: "Афилиейтите", url: `${SITE}/admin/afiliati` }],
  });
}

export async function tgPreporaka(
  a: Koi,
  k: { vid: "nov" | "dublikat" | "link" | "link-dublikat"; ime: string; telefon?: string | null; firma?: string | null; grad?: string | null; belezhka?: string | null; contactId?: string | null; zabelezhka?: string | null }
): Promise<void> {
  const glava = {
    nov: "🤝 <b>Нов клиент от афилиейт</b>",
    dublikat: "⏳ <b>Афилиейт записа човек, който вече е в CRM-а</b>. Прегледай кой го води.",
    link: "🔗 <b>Нов клиент през линк на афилиейт</b>",
    "link-dublikat": "⏳ <b>През линк на афилиейт дойде човек, който вече е в CRM-а</b>",
  }[k.vid];
  const tekst = [
    `${probno(a)}${glava}`,
    `Клиент: ${red(k.ime, k.firma, k.grad, k.telefon)}`,
    `Афилиейт: ${red(a.full_name, a.city, a.phone)}`,
    k.belezhka ? `📝 ${escapeHtml(k.belezhka.slice(0, 600))}` : null,
    k.zabelezhka ? `⚠️ ${escapeHtml(k.zabelezhka)}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const buttons = [{ text: "Афилиейтите", url: `${SITE}/admin/afiliati` }];
  if (k.contactId) buttons.unshift({ text: "Картонът", url: `${SITE}/admin/clients/${k.contactId}` });
  await sendTelegram(tekst, { buttons });
}
