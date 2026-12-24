/* Разговорът от чата към картона на човека в CRM-а. */

import { SCOPE, type Baza, type Posetitel, type Razgovor } from "./razgovor";
import { zakachiOtLink } from "@/lib/afiliat/zakachi";
import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";
import { skasi } from "@/lib/puls/rules";

/** Колко назад търсим изпратената форма: заявката за дневника тръгва веднага след нея. */
const FORMA_PREDI_MS = 15 * 60_000;

/**
 * Картонът вече е създаден от /api/leads/submit, с известието. Тук само добавяме въпросите
 * към него. Търсим го по следата, която формата на чата току-що е оставила (website_form със
 * съобщение, което започва с CHAT_LIID), а не по телефон: иначе всеки, който знае нечий номер,
 * можеше да допише свой текст в чужд картон, а при имейл от друг картон въпросите отиваха другаде.
 *
 * Вика се при всяка изпратена форма: от същия браузър може да пише друг човек. Тогава в неговия
 * картон влизат само въпросите след предишната форма, а не тези на първия човек.
 */
export async function zakachiKamKartona(sb: Baza, razgovor: Razgovor, telefon: string | null, polucheno: Date): Promise<string | null> {
  if (!telefon) return null;
  const sega = polucheno.toISOString();
  const { data: zayavki, error } = await sb
    .from("contact_activities")
    .select("contact_id")
    .eq("activity_type", "website_form")
    .eq("metadata->>phone", telefon)
    .ilike("metadata->>message", `${CHAT_LIID}%`)
    .gte("created_at", new Date(polucheno.getTime() - FORMA_PREDI_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(1);
  const kartonId = (zayavki as Array<{ contact_id: string | null }> | null)?.[0]?.contact_id;
  if (error || !kartonId) return null;

  const dedupe = `chatbot:${razgovor.id}`;
  const { data: veche } = await sb
    .from("contact_activities")
    .select("id")
    .eq("contact_id", kartonId)
    .eq("activity_type", "chatbot")
    .contains("metadata", { dedupe_key: dedupe })
    .limit(1);
  if (veche?.length) return kartonId;

  const { data: redove } = await sb
    .from("chatbot_messages")
    .select("content, metadata")
    .eq("conversation_id", razgovor.id)
    .eq("role", "user")
    // без дошлото след тази форма; нейният ред вече е записан, с час sega
    .lte("created_at", sega)
    .order("created_at", { ascending: false })
    .limit(21);
  const nazad = (redove ?? []) as Array<{ content: string; metadata: { sabitie?: string } | null }>;
  // Без предишен картон не режем: първото закачане може да не е успяло и въпросите щяха да се загубят.
  const drugKarton = razgovor.contact_id !== null && razgovor.contact_id !== kartonId;
  // Първата форма назад е текущата, втората е предишната.
  const formi = nazad.flatMap((v, i) => (v.metadata?.sabitie === "liid" ? [i] : []));
  const predishna = drugKarton ? (formi[1] ?? -1) : -1;
  const vaprosi = (predishna < 0 ? nazad : nazad.slice(0, predishna))
    .filter((v) => !v.metadata?.sabitie)
    .map((v) => `• ${skasi(v.content, 300)}`)
    .reverse();

  const { error: g } = await sb.from("contact_activities").insert({
    contact_id: kartonId,
    activity_type: "chatbot",
    title: "Чат на сайта · разговор",
    body: vaprosi.length ? `Попита в чата:\n${vaprosi.join("\n")}` : "Остави телефон, без да пита нещо.",
    occurred_at: sega,
    created_by: "website",
    metadata: { conversation_id: razgovor.id, dedupe_key: dedupe },
  });
  if (g) {
    // Не хвърляме: лийдът вече е в картона, а телефонът и статусът на разговора трябва да се запишат.
    console.error("[chatbot] въпросите не се закачиха:", g.code ?? "?");
    return null;
  }
  return kartonId;
}

/** Правилото на стария прозорец: картон при имейл и оценка от 60 нагоре. Отпада с кеша. */
export async function kartonOtStariya(z: ChatZapis, razgovorId: string, p: Posetitel, tochki: number, sega: string): Promise<string | null> {
  const res = await upsertContactAndLog({
    full_name: p.name,
    email: p.email,
    phone: p.phone,
    source: SCOPE,
    source_ref: razgovorId,
    initial_stage: "contacted",
    activity: {
      type: "chatbot",
      title: `Чатбот разговор · ${SCOPE}`,
      occurred_at: sega,
      body: `Съобщение: ${skasi(z.message, 200)}`,
      metadata: { conversation_id: razgovorId, qualification_score: tochki, source_url: z.sourceUrl ?? null },
      dedupe_key: `chatbot:${razgovorId}`,
    },
  });
  // Дошъл ли е през линк на афилиейт (/r/<код>).
  await zakachiOtLink(res.contact_id);
  return res.contact_id;
}
