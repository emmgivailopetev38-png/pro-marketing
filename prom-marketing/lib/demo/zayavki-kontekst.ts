import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { loadKarton } from "@/lib/team/karton";
import type { DemoZayavka } from "./zayavki";

/**
 * Контекстът за строителя (задачата на Мака) по една поръчка на екипа: картонът без имейл,
 * кой го води, срещите със записите и бележките, последните 40 записа и готовите демота.
 * Без имейли и телефони на други хора — само телефонът на този картон.
 */
export async function ekipKontekst(r: DemoZayavka) {
  const [k, { data: c }] = await Promise.all([
    loadKarton(r.contact_id, { kind: "owner" }, 40),
    createServiceClient().from("contacts").select("owner_id").eq("id", r.contact_id).maybeSingle(),
  ]);
  if (!k) return null;
  return {
    karton: { id: k.id, full_name: k.name, company: k.company, business: k.business, stage: k.stage, source: k.source, phone: k.phone },
    vodi: k.owner ? { ime: k.owner, key: (c as { owner_id: string | null } | null)?.owner_id ?? null } : null,
    sreshti: k.sreshti.map((s) => ({
      id: s.id,
      start: s.at,
      closer: s.closer ?? "Ивайло",
      status: s.status,
      recording_url: s.recording,
      belezhki: s.notes.map((n) => ({ text: n.text, by: n.by, at: n.at })),
    })),
    aktivnosti: k.akt.slice(0, 40).map((a) => ({ tip: a.type, zaglavie: a.title, tekst: a.body ? a.body.slice(0, 1500) : null, koga: a.at, ot: a.by })),
    gotovi_demota: k.demota.map((d) => ({ path: d.path, url: d.url, tema: d.tema })),
  };
}
