import "server-only";
import { escapeHtml } from "@/lib/text/escape";
import { sendTelegram } from "@/lib/notifications/telegram";
import { imeilDoSobstvenika } from "@/lib/notifications/sobstvenik-imeil";
import { directKey } from "@/lib/team/messages-rules";
import { postMessage } from "@/lib/team/messages";
import { notifyMessage } from "@/lib/team/notify";
import { fmtSofia } from "@/lib/team/time";
import type { DemoZayavka } from "./zayavki";

/**
 * Известията за поръчките на екипа (17.12.2026). Съобщението до търговеца е в личната
 * нишка Ивайло ↔ търговеца в CRM-а (postMessage от „owner“), писмото тръгва през
 * notifyMessage — както при всяко съобщение там. Ивайло научава в Telegram, а за
 * нова поръчка и на пощата си.
 */

const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
const OWNER_IME = () => process.env.ADMIN_ACTOR || "Ивайло";

const kartonUrl = (contactId: string) => `${SITE()}/ekip/liid/${contactId}#demo`;

export interface NovaZayavkaIzvestie {
  zayavkaId: string;
  kontaktIme: string;
  contactId: string;
  poruchal: string;
  poruchalKey: string;
  zadanie: string;
  vid: string;
  zapisUrl: string | null;
  vtoriRazgovorAt: string | null;
}

/**
 * Нова поръчка: Telegram до Ивайло и писмо на пощата му (24.12.2026: „когато някой от
 * екипа вкара ново демо, да получавам имейл“). Поръча ли сам, писмо няма.
 */
export async function izvestiNovaZayavka(a: NovaZayavkaIzvestie): Promise<boolean> {
  const zad = a.zadanie.length > 300 ? `${a.zadanie.slice(0, 299)}…` : a.zadanie;
  const popravka = a.vid === "popravka";
  const kakvo = popravka ? "поправки по демото" : "демо";
  const [tg] = await Promise.all([
    sendTelegram(`🎁 <b>${escapeHtml(a.poruchal)}</b> поръча ${kakvo} за <b>${escapeHtml(a.kontaktIme)}</b>\n<i>${escapeHtml(zad)}</i>`, {
      buttons: [{ text: "Картонът", url: kartonUrl(a.contactId) }],
      puls: { tema: "prodazhba", vazhnost: "normalno" },
    }).catch(() => false),
    a.poruchalKey === "owner"
      ? Promise.resolve(true)
      : imeilDoSobstvenika(
          {
            tema: `🎁 ${a.poruchal} поръча ${kakvo} · ${a.kontaktIme}`,
            zaglavie: `${a.poruchal} поръча ${kakvo} за ${a.kontaktIme}.`,
            redove: [
              { etiket: "Поръча", stoinost: a.poruchal },
              { etiket: "За кого", stoinost: a.kontaktIme },
              { etiket: "Какво", stoinost: popravka ? "Поправки по готово демо" : "Ново лично демо" },
              { etiket: "Запис на срещата", stoinost: a.zapisUrl },
              { etiket: "Втори разговор", stoinost: a.vtoriRazgovorAt ? `${fmtSofia(a.vtoriRazgovorAt)} (София)` : null },
            ],
            tekstEtiket: "Заданието",
            tekst: a.zadanie,
            butoni: [
              { text: "Картонът", url: kartonUrl(a.contactId) },
              { text: "Всички поръчани демота", url: `${SITE()}/ekip/demota` },
            ],
          },
          { vid: "demo-ekip", idempotencyKey: `demo-zayavka-${a.zayavkaId}` }
        ),
  ]);
  return tg;
}

/** Пише в личната нишка с търговеца (и му праща писмо). Ивайло сам — само Telegram. */
async function doTargoveca(red: DemoZayavka, body: string): Promise<boolean> {
  if (red.poruchal_key === "owner") return true;
  const key = directKey("owner", red.poruchal_key);
  const r = await postMessage({ key, authorKey: "owner", authorName: OWNER_IME(), body });
  if (r.error) return false;
  await notifyMessage({
    recipientKeys: [red.poruchal_key],
    authorName: OWNER_IME(),
    body,
    threadTitle: `${OWNER_IME()} (лично)`,
    href: `/ekip/saobshtenia?t=${encodeURIComponent(key)}`,
  }).catch(() => null);
  return true;
}

export async function izvestiGotovo(a: { red: DemoZayavka; kontaktIme: string; url: string }): Promise<boolean> {
  const { red } = a;
  const redove = [`🎁 Демото за ${a.kontaktIme} е готово: ${a.url}`];
  if (red.saobshtenie_klient) redove.push("", "Съобщение за клиента (копирай):", red.saobshtenie_klient);
  if (red.belezhka) redove.push("", `Бележка: ${red.belezhka}`);
  redove.push("", "Като го пратиш, натисни „📤 Пратих демото“ в картона.");
  const ok = await doTargoveca(red, redove.join("\n"));
  await sendTelegram(`🎁 Готово демо за <b>${escapeHtml(a.kontaktIme)}</b> (поръча ${escapeHtml(red.poruchal_ime)}) · ${escapeHtml(a.url)}`, {
    puls: { tema: "prodazhba", vazhnost: "normalno" },
    buttons: [{ text: "Картонът", url: kartonUrl(red.contact_id) }],
  }).catch(() => false);
  return ok;
}

export async function izvestiProblem(a: { red: DemoZayavka; kontaktIme: string }): Promise<boolean> {
  const { red } = a;
  const body = `⚠️ Демото за ${a.kontaktIme} чака още малко от теб: ${red.belezhka ?? ""}\nДопиши в картона → „🎁 Демо“: ${kartonUrl(red.contact_id)}`;
  const ok = await doTargoveca(red, body);
  await sendTelegram(`⚠️ Демото за <b>${escapeHtml(a.kontaktIme)}</b> чака ${escapeHtml(red.poruchal_ime)}: ${escapeHtml(red.belezhka ?? "")}`, {
    puls: { tema: "prodazhba", vazhnost: "normalno" },
    buttons: [{ text: "Картонът", url: kartonUrl(red.contact_id) }],
  }).catch(() => false);
  return ok;
}
