/* Редът на разговора в chatbot_conversations и какво от човека влиза в него. */

import type { createServiceClient } from "@/lib/supabase/service";
import { izvadiKontakt, NAI_DALAG_ZA_KONTAKT, type Rezultat } from "@/lib/chatbot/gotovi";
import { eOtkazSledOtkaz, KLUCH_OTKAZ, oshteVazhi } from "@/lib/chatbot/gotovi/sled-otkaz";
import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";

export { KLUCH_OTKAZ };

export const SCOPE = "site_chatbot";
export type Baza = ReturnType<typeof createServiceClient>;
export type Posetitel = { name: string | null; email: string | null; phone: string | null };
export type Kontakt = NonNullable<ReturnType<typeof izvadiKontakt>>;

export interface Razgovor {
  id: string;
  status: string;
  qualification_score: number | null;
  visitor_name: string | null;
  visitor_email: string | null;
  visitor_phone: string | null;
  contact_id: string | null;
  meta: Record<string, unknown> | null;
}
const POLETA = "id, status, qualification_score, visitor_name, visitor_email, visitor_phone, contact_id, meta";

/** supabase-js връща грешката, вместо да я хвърли; тук спираме при първата. */
export function proveri(kade: string, error: { code?: string } | null): void {
  if (error) throw Object.assign(new Error(kade), { name: `${kade} (${error.code ?? "?"})` });
}

/**
 * Телефонът и имейлът, написани в самото съобщение, със същия код, с който отговаря чатът:
 * преди дневникът пропускаше „0888.123.456“, а записваше ЕИК и дата като телефон.
 * Бутоните не се гледат: в текста им е НАШИЯТ телефон („Обади се: 0877 399 963“).
 */
export function kontaktVTeksta(z: ChatZapis): Kontakt | null {
  return z.sabitie || z.kam ? null : izvadiKontakt(z.message.slice(0, NAI_DALAG_ZA_KONTAKT));
}

/** Преди това съобщение човекът е поискал да не го търсим. Стар прозорец не праща състояние, затова се гледа и дневникът. */
export function sledOtkaz(z: ChatZapis, zapisano: Razgovor | null): boolean {
  return z.sastoyanie?.posledno === KLUCH_OTKAZ || zapisano?.meta?.posledno === KLUCH_OTKAZ;
}

/**
 * Отказ ли е съобщението: „не ми звънете на 0888…“ или „спрете да ми звъните“ и чак после номерът.
 * Какво значи номерът след отказа, решава същото правило, по което отговаря прозорецът (sled-otkaz.ts).
 */
export function eOtkaz(z: ChatZapis, r: Rezultat | null, zapisano: Razgovor | null): boolean {
  if (!r) return false;
  return r.spri === true || (sledOtkaz(z, zapisano) && eOtkazSledOtkaz(z.message, r));
}

/**
 * Помни ли се отказът и след това съобщение: докато човекът не попита нещо друго. „Ок“, „благодаря“,
 * „Иван Петров“ и натиснатата връзка не го отменят. Отменят го изпратената форма и бутонът
 * „Остави телефон“: с него човекът сам иска да го потърсим, и прозорецът вече не помни отказа.
 */
export function oshteOtkaz(z: ChatZapis, r: Rezultat | null, zapisano: Razgovor | null): boolean {
  if (eOtkaz(z, r, zapisano)) return true;
  if (z.sabitie === "liid" || z.sabitie === "forma" || !sledOtkaz(z, zapisano)) return false;
  return r === null || oshteVazhi(z.message, r);
}

/** Каквото браузърът помни за човека (или току-що изпратената форма, при „liid“). */
export function otBrauzara(z: ChatZapis): Posetitel {
  return {
    name: z.visitor?.name?.trim() || null,
    email: z.visitor?.email?.trim().toLowerCase() || null,
    phone: z.visitor?.phone?.trim() || null,
  };
}

/**
 * Какво от тази заявка влиза в разговора; null = полето не се пипа.
 *   • изпратената форма („liid“) е потвърденото и сменя записаното;
 *   • написаното в съобщението е по-ново от записаното;
 *   • запомненото от браузъра попълва само празно поле: иначе връщаше стария номер;
 *   • при „спрете да ме търсите“ не влиза нищо: номерът там не е оставен за връзка.
 */
export function zaZapis(z: ChatZapis, r: Rezultat | null, zapisano: Razgovor | null): Posetitel {
  if (eOtkaz(z, r, zapisano)) return { name: null, email: null, phone: null };
  const b = otBrauzara(z);
  if (z.sabitie === "liid") return b;
  const vTeksta = kontaktVTeksta(z);
  return {
    name: zapisano?.visitor_name ? null : b.name,
    email: vTeksta?.imeil ?? (zapisano?.visitor_email ? null : b.email),
    phone: vTeksta?.telefon ?? (zapisano?.visitor_phone ? null : b.phone),
  };
}

export async function chetiRazgovor(sb: Baza, sessionId: string): Promise<Razgovor | null> {
  const { data, error } = await sb
    .from("chatbot_conversations")
    .select(POLETA)
    .eq("session_id", sessionId)
    .eq("channel", "website")
    .maybeSingle();
  proveri("четенето", error);
  return data as Razgovor | null;
}

/** Разговорът по session_id (уникален): две заявки в един миг правят един ред. */
export async function nameriIliSazdai(sb: Baza, z: ChatZapis, r: Rezultat | null, sega: string): Promise<Razgovor> {
  const ima = await chetiRazgovor(sb, z.sessionId);
  if (ima) return ima;
  const p = zaZapis(z, r, null);
  const { data, error } = await sb
    .from("chatbot_conversations")
    .insert({
      scope: SCOPE,
      channel: "website",
      session_id: z.sessionId,
      visitor_name: p.name,
      visitor_email: p.email,
      visitor_phone: p.phone,
      source_url: z.sourceUrl ?? null,
      status: "open",
      // изрично: оценката после само расте (виж zapishi), а „няма картон“ е null, не липсващо поле
      qualification_score: 0,
      contact_id: null,
      started_at: sega,
      last_message_at: sega,
    })
    .select(POLETA)
    .single();
  if (!error && data) return data as Razgovor;
  // 23505 = другата заявка го е създала между четенето и записа.
  const veche = error?.code === "23505" ? await chetiRazgovor(sb, z.sessionId) : null;
  if (!veche) proveri("създаването", error ?? {});
  return veche as Razgovor;
}
