"use server";
/**
 * Действията на клиента по договора (24.12.2026). Публични са: входът се проверява от схемите в
 * lib/dogovori, а човекът се доказва с тайния линк и кода от имейла си.
 */
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { otkade } from "@/lib/dogovori/otkade";
import { type OtkazRezultat, type Rez, dovarshi, nePodpisvam, otkazhiPotrebitel, podpishi, poiskaiKod } from "@/lib/dogovori/za-stranicite";

const osvezhi = () => revalidatePath("/dogovor/[token]", "page");

export async function poiskaiKodAction(vhod: { token: string; tekst_sha256: string; ime: string; dlazhnost: string; saglasia: Record<string, boolean>; kachestvo?: { vid: string; data?: string } | null }): Promise<Rez<{ imeil: string; minuti: number }>> {
  return poiskaiKod(vhod, await otkade());
}

export async function podpishiAction(vhod: { token: string; tekst_sha256: string; ime: string; dlazhnost: string; saglasia: Record<string, boolean>; kod: string }): Promise<Rez> {
  const r = await podpishi(vhod, await otkade());
  if (!r.ok) return r;
  // Подписът вече е записан. PDF-ът и копията са след отговора; прекъсне ли нещо, довършва се от /ekip/dogovori и от cron-а.
  after(() => dovarshi(r.id));
  osvezhi();
  return { ok: true };
}

export async function nePodpisvamAction(vhod: { token: string; prichina: string }): Promise<Rez> {
  const r = await nePodpisvam(vhod, await otkade());
  if (r.ok) osvezhi();
  return r;
}

export async function otkazhiAction(vhod: { token: string; ime: string; imeil: string }): Promise<Rez<OtkazRezultat>> {
  const r = await otkazhiPotrebitel(vhod, await otkade());
  if (r.ok) osvezhi();
  return r;
}
