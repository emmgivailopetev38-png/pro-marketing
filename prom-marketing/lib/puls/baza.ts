import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { PULS_NASTROIKI_PODRAZBIRANE, PULS_TEMI, type PulsNastroiki } from "./types";

/** Дребните четения, които трябват и на записа, и на екрана — без таблото и рекламите. */

const chas = (v: unknown, inache: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 23 ? v : inache;

/** Ред от базата → чисти настройки: непознати теми и стойности се пропускат. */
export function chistiNastroiki(red: { temi?: unknown; tih_ot?: unknown; tih_do?: unknown } | null | undefined): PulsNastroiki {
  const temi: PulsNastroiki["temi"] = {};
  const r = red?.temi && typeof red.temi === "object" ? (red.temi as Record<string, unknown>) : {};
  for (const t of PULS_TEMI) if (typeof r[t] === "boolean") temi[t] = r[t] as boolean;
  return {
    temi,
    tih_ot: chas(red?.tih_ot, PULS_NASTROIKI_PODRAZBIRANE.tih_ot),
    tih_do: chas(red?.tih_do, PULS_NASTROIKI_PODRAZBIRANE.tih_do),
  };
}

export async function chetiNastroiki(): Promise<PulsNastroiki> {
  const { data, error } = await createServiceClient()
    .from("puls_nastroiki")
    .select("temi, tih_ot, tih_do")
    .eq("id", 1)
    .maybeSingle();
  if (error) console.error("[puls] настройките:", error.message);
  return chistiNastroiki(data);
}

export async function broiNeprocheteni(): Promise<number> {
  const { count, error } = await createServiceClient()
    .from("puls_sabitia")
    .select("id", { count: "exact", head: true })
    .is("procheteno_at", null);
  if (error) console.error("[puls] непрочетените:", error.message);
  return count ?? 0;
}
