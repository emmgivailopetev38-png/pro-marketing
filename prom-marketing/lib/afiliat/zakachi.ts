import "server-only";
import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";
import { AFILIAT_AKTIVNOST, eAfiliatLiid } from "@/lib/leads/afiliat";
import { eRuchenLiid } from "@/lib/leads/ruchen";
import { phoneKey9 } from "@/lib/team/manager-rules";
import { linkPoKod } from "./baza";
import { reshiLink, zakrilaDo } from "./rules";
import { tgPreporaka } from "./saobshtenia";

export const REF_COOKIE = "pm_ref";
export const REF_MAX_AGE = 90 * 24 * 60 * 60; // 90 дни, последният клик печели
/** Картон, роден в последните минути, е от сегашната форма. */
const NOV_DO_MS = 5 * 60_000;

/**
 * Човек, дошъл през линк на афилиейт (/r/<код>), е попълнил наша форма. Вика се след
 * записа на картона. Източникът му НЕ се сменя: рекламите и автоматиките го виждат както
 * досега. Никога не хвърля: грешка тук не бива да счупи формата.
 */
export async function zakachiOtLink(contactId: string | null | undefined): Promise<void> {
  if (!contactId) return;
  try {
    const kod = (await cookies()).get(REF_COOKIE)?.value;
    if (!kod) return;
    const n = await linkPoKod(kod);
    if (!n) return;
    const { link, afiliat } = n;
    // Пробен профил: линкът му само брои кликове, не закача истински картони.
    if (afiliat.test) return;
    const sb = createServiceClient();
    const [{ data: k }, { data: zapisi, error }] = await Promise.all([
      sb.from("contacts").select("id, full_name, phone, company, source, created_at").eq("id", contactId).maybeSingle(),
      sb.from("afiliat_klienti").select("id").eq("contact_id", contactId).limit(1),
    ]);
    if (!k || error) return;
    const c = k as { full_name: string | null; phone: string | null; company: string | null; source: string | null; created_at: string };
    const phoneKey = phoneKey9(c.phone);
    const r = reshiLink({
      afiliatVklyuchen: afiliat.enabled,
      afiliatPhoneKey: afiliat.phone_key,
      kontaktPhoneKey: phoneKey,
      novKarton: Date.now() - Date.parse(c.created_at) < NOV_DO_MS && !eRuchenLiid(c.source) && !eAfiliatLiid(c.source),
      imaZapis: !!zapisi?.length,
    });
    if (r === "nishto") return;

    const { error: insErr } = await sb.from("afiliat_klienti").insert({
      afiliat_id: afiliat.id,
      contact_id: contactId,
      link_id: link.id,
      kak: "link",
      person: c.full_name?.trim() || "Клиент",
      phone: c.phone,
      phone_key: phoneKey,
      sastoyanie: r,
      zakrila_do: zakrilaDo(),
    });
    if (insErr) {
      // 23505 = две форми в един миг; първият запис вече стои.
      if (insErr.code !== "23505") console.error("[afiliat] закачането:", insErr.message);
      return;
    }
    if (r === "priet") {
      await sb.from("contact_activities").insert({
        contact_id: contactId,
        activity_type: AFILIAT_AKTIVNOST,
        title: `🤝 Дошъл през линка на ${afiliat.full_name}${afiliat.city ? ` (${afiliat.city})` : ""}`,
        body: link.etiket ? `Линк: ${link.etiket}` : null,
        metadata: { afiliat_id: afiliat.id, afiliat_ime: afiliat.full_name, afiliat_grad: afiliat.city, afiliat_tel: afiliat.phone, kak: "link", kod: link.kod },
        occurred_at: new Date().toISOString(),
        created_by: "system",
      });
    }
    await tgPreporaka(afiliat, { vid: r === "priet" ? "link" : "link-dublikat", ime: c.full_name ?? "Клиент", telefon: c.phone, firma: c.company, contactId });
  } catch (e) {
    console.error("[afiliat] zakachiOtLink:", e);
  }
}
