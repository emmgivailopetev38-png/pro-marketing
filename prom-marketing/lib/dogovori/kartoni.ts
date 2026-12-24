/** Картонът от CRM-а за формата на договора (24.12.2026): само хора, до които този човек има достъп. */
import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import type { TeamActor } from "@/lib/team/session";
import { kartonDostapen, pravoDogovori } from "./dostap";

export interface KartonZaForma {
  id: string;
  ime: string;
  firma: string;
  imeil: string;
  telefon: string;
}
type Red = { id: string; full_name: string | null; company: string | null; email: string | null; phone: string | null };
const POLETA = "id, full_name, company, email, phone";
const karton = (r: Red): KartonZaForma => ({ id: r.id, ime: r.full_name?.trim() ?? "", firma: r.company?.trim() ?? "", imeil: r.email?.trim() ?? "", telefon: r.phone?.trim() ?? "" });

export async function kartonZaForma(actor: TeamActor, id: string): Promise<KartonZaForma | null> {
  if (pravoDogovori(actor) || !(await kartonDostapen(actor, id))) return null;
  const { data } = await createServiceClient().from("contacts").select(POLETA).eq("id", id).maybeSingle();
  return data ? karton(data as Red) : null;
}

/** До 10 картона по име или фирма. Хвърля при паднала база. */
export async function tarsiKartoni(actor: TeamActor, tarsene: string): Promise<KartonZaForma[]> {
  const q = tarsene.trim().slice(0, 60);
  if (pravoDogovori(actor) || q.length < 2) return [];
  // „%“ и „_“ са буквални
  const maska = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const sb = createServiceClient();
  const otg = await Promise.all((["full_name", "company"] as const).map((k) => sb.from("contacts").select(POLETA).ilike(k, maska).order("full_name").limit(15)));
  const hora = new Map<string, Red>();
  for (const { data, error } of otg) {
    if (error) throw new Error(error.message);
    for (const r of (data ?? []) as Red[]) hora.set(r.id, r);
  }
  const redove = [...hora.values()];
  const mozhe = await Promise.all(redove.map((r) => kartonDostapen(actor, r.id)));
  return redove.filter((_, i) => mozhe[i]).slice(0, 10).map(karton);
}
