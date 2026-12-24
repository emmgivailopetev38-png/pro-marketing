/**
 * Съобщението до екипа за договорите (24.12.2026). Пуска го първото одобрение на образците:
 * веднъж в общата нишка + по едно писмо до всеки активен с модула. Успехът се пази по човек:
 * следващо натискане праща само на новите и на тези, до които писмото не е тръгнало. Нишката я виждат и
 * партньорите, затова без цени и без имена на клиенти.
 */
import "server-only";
import { recordAutomationEvent } from "@/lib/crm/repository";
import { sendEmail } from "@/lib/email/resend";
import { createServiceClient } from "@/lib/supabase/service";
import { postMessage } from "@/lib/team/messages";
import { listActiveMembers } from "@/lib/team/repository";
import { canSee } from "@/lib/team/roles";
import { escapeHtml } from "@/lib/text/escape";
import { logGreshka } from "./sreda";

const KLYUCH = "ekip-saobshtenie:dogovori-2026-12";
export const TEMA_SAOBSHTENIE = "Договорите вече са в CRM-а";

export const TEKST_SAOBSHTENIE = `Договорите вече са в CRM-а, в раздел „Договори“. Клиентът ги чете и подписва от телефона си.

Как става:
1. Избери вида договор и какъв е клиентът.
2. Попълни полетата и прегледай текста.
3. Натисни „Готов за подпис“, копирай линка и го прати на клиента.

За подписа клиентът получава код на имейла си, затова провери адреса с него. Подписаното копие тръгва автоматично до него и до нас, а ти получаваш известие.

Тези договори ги изпращам аз. Попълни черновата и натисни „Предай на Ивайло“, ако:
• клиентът е община, училище или друга бюджетна организация;
• плаща се с европроект или други публични пари;
• има чувствителни данни (здравни, ЕГН, счетоводна или адвокатска кантора, кредити);
• има допълнителни уговорки;
• хостингът е при нас, гласовият агент е на наш акаунт или се записват разговори;
• клиентът вече е платил нещо преди подписването;
• фирмата е извън Европейския съюз или човекът живее в чужбина;
• управителите представляват фирмата само заедно (подписва се на хартия);
• поддръжката е включена в цената;
• има гласов агент или маркетинг без еднократно внедряване;
• вписал си обещание за гаранция, връщане на пари, отстъпка, бонус или безплатна работа, което го няма в образеца;
• цената е извън границите, които системата допуска.

Пиши ми, преди да правиш договор, ако клиентът иска промяна в текста или е човек без фирма, а услугата не е от Академията.

Всичко, което си обещал на клиента, трябва да го пише в договора.`;

export type SaobshtenieRezultat = { status: "prateno"; pisma: number; neuspeshni: number } | { status: "veche" } | { status: "greshka" };

/** Второ извикване не праща нищо. Никога не хвърля: одобрението вече е записано. */
export async function pusniSaobshtenieEkip(): Promise<SaobshtenieRezultat> {
  try {
    const e = await recordAutomationEvent({ event_type: "ekip_saobshtenie", summary: TEMA_SAOBSHTENIE, idempotency_key: KLYUCH });
    if (!e.id) return { status: "greshka" };
    const ime = process.env.ADMIN_ACTOR || "Ивайло";
    const m = e.created ? await postMessage({ key: "general", authorKey: "owner", authorName: ime, body: TEKST_SAOBSHTENIE }) : { error: null };
    if (m.error) {
      logGreshka("съобщение до екипа", null, m.error);
      // ключът се маха, за да може следващото натискане да опита пак
      await createServiceClient().from("automation_events").delete().eq("id", e.id);
      return { status: "greshka" };
    }
    const url = `${(process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "")}/ekip/dogovori`;
    const hora = (await listActiveMembers()).filter((x) => canSee(x, "dogovori") && x.email && !x.email.endsWith(".invalid"));
    let pisma = 0;
    let neuspeshni = 0;
    // едно по едно: никой не вижда чуждите адреси, а Resend има лимит на заявките
    for (const x of hora) {
      const s = await recordAutomationEvent({ event_type: "ekip_saobshtenie", summary: TEMA_SAOBSHTENIE, idempotency_key: `${KLYUCH}:${x.id}` });
      if (s.id && !s.created) continue; // вече го има
      const r = await sendEmail({
        to: x.email,
        subject: TEMA_SAOBSHTENIE,
        html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d1221;"><p style="white-space:pre-wrap;">${escapeHtml(TEKST_SAOBSHTENIE)}</p><p><a href="${escapeHtml(url)}">Отвори „Договори“</a></p></div>`,
        text: `${TEKST_SAOBSHTENIE}\n\n${url}`,
        tags: [{ name: "potok", value: "ekip" }],
        idempotencyKey: `${KLYUCH}:${x.id}`,
      });
      if (!r.error) pisma++;
      else {
        neuspeshni++;
        logGreshka("писмо до екипа", x.id, r.error);
        // без следата следващото натискане опитва пак само за този човек
        if (s.id) await createServiceClient().from("automation_events").delete().eq("id", s.id);
      }
    }
    return !e.created && !pisma && !neuspeshni ? { status: "veche" } : { status: "prateno", pisma, neuspeshni };
  } catch (e) {
    logGreshka("съобщение до екипа", null, e);
    return { status: "greshka" };
  }
}
