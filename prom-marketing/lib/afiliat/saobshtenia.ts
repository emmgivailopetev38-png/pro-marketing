import "server-only";
import { sendTelegram } from "@/lib/notifications/telegram";
import { imeilDoSobstvenika } from "@/lib/notifications/sobstvenik-imeil";
import { escapeHtml } from "@/lib/text/escape";
import { broiSnimki, snimkiUrl } from "./rules";

/* Telegram до Ивайло за събитията в програмата; за всеки доведен клиент и писмо на пощата му.
   Никога не хвърля. */

const SITE = "https://promarketing.pw";

type Koi = { full_name: string; city: string | null; phone: string; test?: boolean };
const red = (...x: (string | null | undefined)[]) => x.map((s) => (s ?? "").trim()).filter(Boolean).map(escapeHtml).join(" · ");
const probno = (a: Koi) => (a.test ? "🧪 " : "");
/** Ключ за Resend: само латиница, цифри и тирета. */
const klyuch = (chasti: (string | null | undefined)[]) => chasti.map((c) => (c ?? "").replace(/[^a-zA-Z0-9]+/g, "") || "x").join("-").slice(0, 200);

export async function tgNovAfiliat(a: Koi, pokanen: Pick<Koi, "full_name" | "city"> | null = null): Promise<void> {
  const ot = pokanen ? `\nПоканен от ${escapeHtml(pokanen.full_name.trim())}${pokanen.city?.trim() ? ` (${escapeHtml(pokanen.city.trim())})` : ""}` : "";
  await sendTelegram(`${probno(a)}🤝 <b>Нов афилиейт</b>: ${red(a.full_name, a.city, a.phone)}${ot}`, {
    buttons: [{ text: "Афилиейтите", url: `${SITE}/admin/afiliati` }],
  });
}

/** Партньор иска в екипа си човек, който вече има профил: мести го само Ивайло. */
export async function tgIskaChovek(a: Koi, b: Pick<Koi, "full_name" | "city" | "phone">): Promise<void> {
  const [az, toy] = [escapeHtml(a.full_name.trim()), escapeHtml(b.full_name.trim())];
  const tekst = [`${probno(a)}👥 ${az} иска ${toy} в екипа си, ${toy} вече има профил.`, `Кани: ${red(a.full_name, a.city, a.phone)}`, `Поканен: ${red(b.full_name, b.city, b.phone)}`].join("\n");
  await sendTelegram(tekst, { buttons: [{ text: "Реши", url: `${SITE}/admin/afiliati#ekip-chakat` }] }).catch(() => false);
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
  const [znak, kakvo] = (
    {
      nov: ["🤝", "Нов клиент от афилиейт"],
      dublikat: ["⏳", "Афилиейт записа човек, който вече е в CRM-а"],
      link: ["🔗", "Нов клиент през линк на афилиейт"],
      "link-dublikat": ["⏳", "През линк на афилиейт дойде човек, който вече е в CRM-а"],
    } as const
  )[k.vid];
  const zavaren = k.vid === "dublikat" || k.vid === "link-dublikat";
  // Писмото върви редом с Telegram (24.12.2026: „нов клиент от афилиейт програмата → имейл“).
  await Promise.all([
    sendTelegram(tekst, { buttons }).catch(() => false),
    imeilDoSobstvenika(
      {
        tema: `${probno(a)}${znak} ${kakvo} · ${k.ime} (от ${a.full_name.trim()})`,
        zaglavie: zavaren ? `${kakvo}. Прегледай кой го води.` : `${kakvo}: ${k.ime}.`,
        redove: [
          { etiket: "Клиент", stoinost: k.ime },
          { etiket: "Фирма", stoinost: k.firma },
          { etiket: "Град", stoinost: k.grad },
          { etiket: "Телефон", stoinost: k.telefon },
          { etiket: "Афилиейт", stoinost: [a.full_name, a.city, a.phone].map((s) => (s ?? "").trim()).filter(Boolean).join(" · ") },
          { etiket: "Как дойде", stoinost: k.vid === "link" || k.vid === "link-dublikat" ? "През личния му линк" : "Записа го на ръка след разговор" },
        ],
        tekstEtiket: "Какво са си говорили",
        tekst: k.belezhka,
        zabelezhka: k.zabelezhka,
        butoni: buttons,
      },
      // Две подавания в един миг за заварен човек дават два реда; писмото остава едно.
      { vid: "afiliat-klient", idempotencyKey: klyuch(["afiliat", k.vid, k.contactId ?? k.telefon ?? k.ime, a.phone]) }
    ),
  ]);
}

/** Афилиейт добави бележка за бизнеса на свой клиент: кратък ред в Telegram, без писмо. */
export async function tgBelezhka(a: Koi, b: { ime: string; firma?: string | null; tekst: string; contactId?: string | null; chaka?: boolean; belezhkaId?: string; snimki?: number }): Promise<void> {
  const tekst = [
    `${probno(a)}📝 <b>Бележка за бизнеса от афилиейт</b>${b.chaka ? " (клиентът чака преглед)" : ""}`,
    `Клиент: ${red(b.ime, b.firma)}`,
    `Афилиейт: ${red(a.full_name, a.city)}`,
    b.tekst ? escapeHtml(b.tekst.length > 600 ? `${b.tekst.slice(0, 599)}…` : b.tekst) : null,
    b.snimki ? `📎 ${broiSnimki(b.snimki)}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const buttons = [{ text: "Афилиейтите", url: `${SITE}/admin/afiliati` }];
  if (b.snimki && b.belezhkaId) buttons.unshift({ text: "Снимките", url: snimkiUrl(b.belezhkaId) });
  if (b.contactId) buttons.unshift({ text: "Картонът", url: `${SITE}/admin/clients/${b.contactId}` });
  await sendTelegram(tekst, { buttons }).catch(() => false);
}

/**
 * „Прати на Ивайло“ от помощника: пълният текст, за да може да отговори веднага. В „Пулс“, който
 * пази събитията без срок, влиза само, че има въпрос, без името и без текста: връзката с профила не бива да остава
 * там, след като въпросът е изтрит. Без писмо.
 */
export async function tgVaprosOtPomoshtnika(a: Koi, v: { id: string; tekst: string }): Promise<void> {
  const tekst = [`${probno(a)}💬 <b>Въпрос от афилиейт</b>`, `Пита: ${red(a.full_name, a.city, a.phone)}`, escapeHtml(v.tekst)].join("\n");
  await sendTelegram(tekst, {
    buttons: [{ text: "Отговори", url: `${SITE}/admin/afiliati#vapros-${v.id}` }],
    puls: { tekst: "Нов въпрос от афилиейт. Виж „Афилиейти“." },
  }).catch(() => false);
}
