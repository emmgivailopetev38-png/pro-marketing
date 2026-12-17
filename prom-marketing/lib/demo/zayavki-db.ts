import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { ZASEDNALA_CHASA, prehodOk, type KoiPravi, type ZayavkaStatus } from "./zayavki-rules";

/**
 * Общото между двете таблици с поръчки за демо (екипът и партньорът): вземането
 * от задачата на Мака и смяната на статуса с проверка на прехода. Таблицата идва
 * от викащия — този файл не знае имената им и не чете нищо друго.
 */

type Sb = ReturnType<typeof createServiceClient>;

/** Полетата, общи за двете таблици. */
export interface ZayavkaObshto {
  id: string;
  vid: "novo" | "popravka";
  popravka_na: string | null;
  zadanie: string;
  zapis_url: string | null;
  vtori_razgovor_at: string | null;
  status: ZayavkaStatus;
  demo_path: string | null;
  tema: string | null;
  saobshtenie_klient: string | null;
  belezhka: string | null;
  opiti: number;
  vzeta_at: string | null;
  gotova_at: string | null;
  izvestena_at: string | null;
  created_at: string;
  updated_at: string;
}

export const OBSHTI_COLS =
  "id, vid, popravka_na, zadanie, zapis_url, vtori_razgovor_at, status, demo_path, tema, saobshtenie_klient, belezhka, opiti, vzeta_at, gotova_at, izvestena_at, created_at, updated_at";

/**
 * Вземането — атомарно: само „нова“ или заседнала „в работа“ (взета преди повече от 3 ч).
 * Двама строители едновременно → само единият получава реда, другият null.
 */
export async function vzemiRed<T>(sb: Sb, table: string, cols: string, id: string, now: Date = new Date()): Promise<T | null> {
  const { data: cur } = await sb.from(table).select("opiti").eq("id", id).maybeSingle();
  if (!cur) return null;
  const granica = new Date(now.getTime() - ZASEDNALA_CHASA * 3600_000).toISOString();
  const { data } = await sb
    .from(table)
    .update({ status: "v_rabota", vzeta_at: now.toISOString(), opiti: ((cur as { opiti: number }).opiti ?? 0) + 1 })
    .eq("id", id)
    .or(`status.eq.nova,and(status.eq.v_rabota,or(vzeta_at.is.null,vzeta_at.lt.${granica}))`)
    .select(cols)
    .maybeSingle();
  return (data as T | null) ?? null;
}

/**
 * Смяна на статуса с проверка на прехода; update-ът е условен по стария статус,
 * така че две едновременни смени не се застъпват. Връща новия ред или грешка.
 */
export async function smeniStatus<T>(
  sb: Sb,
  table: string,
  cols: string,
  red: { id: string; status: ZayavkaStatus },
  kam: ZayavkaStatus,
  koi: KoiPravi,
  patch: Record<string, unknown> = {}
): Promise<{ ok: true; red: T } | { ok: false; greshka: string }> {
  if (!prehodOk(red.status, kam, koi)) return { ok: false, greshka: `Поръчката е „${red.status}“ и не може да стане „${kam}“.` };
  const { data, error } = await sb.from(table).update({ ...patch, status: kam }).eq("id", red.id).eq("status", red.status).select(cols).maybeSingle();
  if (error) return { ok: false, greshka: error.message };
  if (!data) return { ok: false, greshka: "Поръчката току-що се промени. Опитай пак." };
  return { ok: true, red: data as T };
}

/** Нарушен ли е частичният уникален индекс (вече има отворена поръчка). */
export function eDublikat(error: { code?: string } | null | undefined): boolean {
  return error?.code === "23505";
}
