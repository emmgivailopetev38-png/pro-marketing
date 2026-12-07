import "server-only";
import type { createServiceClient } from "@/lib/supabase/service";
import { ownerEmail } from "@/lib/team/notify";
import { formatNomer, type ProtokolZapis } from "./logika";

/**
 * Изпращането на подписания протокол по имейл от демото. БЕЛИЯТ СПИСЪК е тук,
 * на сървъра, по фирма: свободен адрес няма, за да не стане демото реле за спам.
 * Собственикът (ownerEmail) е Reply-To и скрито копие на всяко писмо.
 *
 * Картата фирма → картон в CRM-а също е тук (не влиза в клиентския бъндъл).
 */

type Adresat = { id: string; etiket: string; email: () => string; proba?: boolean };
type ImeilKonfig = { contactId: string; adresati: Adresat[] };

const KONFIG: Record<string, ImeilKonfig> = {
  tisoft: {
    // Тихомир Титев в CRM-а (07.12.2026)
    contactId: "aa67bcf2-b5de-44e1-a1cf-c22a1fbc271a",
    adresati: [
      // от имейл подписа му
      { id: "firma", etiket: "Тихомир · tisoftnet@abv.bg", email: () => "tisoftnet@abv.bg" },
      // от името му във Viber
      { id: "tihomir", etiket: "Тихомир · tihomir.titev@gmail.com", email: () => "tihomir.titev@gmail.com" },
      { id: "proba", etiket: "Ивайло (проба)", email: ownerEmail, proba: true },
    ],
  },
};

export const LIMIT = { chas: 10, den: 30 } as const;

/** Етикетите за бутона — без адреса на собственика. */
export function adresatiZaEkrana(firma: string): { id: string; etiket: string }[] {
  return (KONFIG[firma]?.adresati ?? []).map((a) => ({ id: a.id, etiket: a.etiket }));
}

export function imeilKonfig(firma: string): { contactId: string } | null {
  const k = KONFIG[firma];
  return k ? { contactId: k.contactId } : null;
}

export function nameriAdresat(firma: string, id: string): { id: string; email: string; etiket: string; proba: boolean } | null {
  const a = KONFIG[firma]?.adresati.find((x) => x.id === id);
  return a ? { id: a.id, email: a.email(), etiket: a.etiket, proba: Boolean(a.proba) } : null;
}

type Sb = ReturnType<typeof createServiceClient>;

type PratkaRed = { occurred_at: string; metadata: Record<string, unknown> | null };

/** Пращанията от демото за последните 24 часа (по CRM записите). */
export async function poslednitePratki(sb: Sb, contactId: string, sega: Date): Promise<PratkaRed[]> {
  const ot = new Date(sega.getTime() - 24 * 3600_000).toISOString();
  const { data } = await sb
    .from("contact_activities")
    .select("occurred_at, metadata")
    .eq("contact_id", contactId)
    .eq("activity_type", "email_sent")
    .contains("metadata", { demo: "protokol" })
    .gte("occurred_at", ot);
  return (data ?? []) as PratkaRed[];
}

export function nadLimita(pratki: PratkaRed[], sega: Date): boolean {
  const chas = new Date(sega.getTime() - 3600_000).toISOString();
  return pratki.filter((p) => p.occurred_at >= chas).length >= LIMIT.chas || pratki.length >= LIMIT.den;
}

/** Същият протокол до същия адрес в последните 10 минути — второто натискане не праща пак. */
export function veche(pratki: PratkaRed[], hash: string, email: string, sega: Date): boolean {
  const ot = new Date(sega.getTime() - 10 * 60_000).toISOString();
  return pratki.some((p) => p.occurred_at >= ot && p.metadata?.hash === hash && p.metadata?.do === email);
}

export async function zapishiPratka(
  sb: Sb,
  p: { contactId: string; zapis: ProtokolZapis; email: string; proba: boolean; resendId: string | null; sega: Date }
): Promise<boolean> {
  const s = p.zapis.sadarzhanie;
  const nomer = formatNomer(s.nomer);
  const { error } = await sb.from("contact_activities").insert({
    contact_id: p.contactId,
    activity_type: "email_sent",
    title: `📧 Демо протоколът № ${nomer} пратен на ${p.email}${p.proba ? " (проба)" : ""}`,
    body: `Обект: ${s.obekt.ime} · ${s.vid} · техник ${s.tehnik.ime}. От демото /demo/protokol/${s.firma}.`,
    occurred_at: p.sega.toISOString(),
    metadata: { demo: "protokol", nomer, obekt: s.obekt.ime, do: p.email, proba: p.proba, hash: p.zapis.odit.hash, resend_id: p.resendId },
    created_by: "demo_protokol",
  });
  return !error;
}
