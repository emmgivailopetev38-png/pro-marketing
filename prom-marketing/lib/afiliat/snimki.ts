import "server-only";
import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import type { Afiliat } from "./baza";
import { MAX_SNIMKI_NA_BELEZHKA, MAX_SNIMKI_NA_DEN, SNIMKI_BUCKET, eUuid, snimkaGreshka, snimkaPat, type Kak } from "./rules";

/* Снимките и скрийншотите към бележките за бизнеса (26.12.2026). Сървърът дава подписан линк,
   файлът отива направо от браузъра в частния бъкет (не през Vercel), а бележката го закача,
   когато се запише. Гледат се само с подписан линк за 1 час. */

type Sb = ReturnType<typeof createServiceClient>;

export interface Snimka {
  id: string;
  belezhka_id: string;
  url: string;
}

export type ZapochnataSnimka = { ok: true; id: string; path: string; token: string } | { ok: false; greshka: string };

const NE_MINA = "Снимката не се качи. Опитай пак след малко.";
const URL_TTL_S = 60 * 60;
const DEN_MS = 86_400_000;

/** Снимки на профила, качени преди повече от ден и останали без бележка: редът и файлът се махат. */
async function iztriiNezakacheni(sb: Sb, afiliatId: string): Promise<void> {
  try {
    const { data } = await sb.from("afiliat_snimki").select("id, storage_path").eq("afiliat_id", afiliatId).is("belezhka_id", null).lt("created_at", new Date(Date.now() - DEN_MS).toISOString()).limit(40);
    const stari = (data ?? []) as { id: string; storage_path: string }[];
    if (stari.length === 0) return;
    await sb.storage.from(SNIMKI_BUCKET).remove(stari.map((r) => r.storage_path));
    await sb.from("afiliat_snimki").delete().in("id", stari.map((r) => r.id)).is("belezhka_id", null);
  } catch (e) {
    console.error("[afiliat] чистенето на снимките:", e instanceof Error ? e.message : e);
  }
}

/** Място за една снимка към клиент на влезлия афилиейт: ред в базата + подписан линк за качване. */
export async function zapochniSnimka(a: Afiliat, klientId: string, mime: string, razmer: number): Promise<ZapochnataSnimka> {
  const g = snimkaGreshka(mime, razmer);
  if (g) return { ok: false, greshka: g };
  if (!eUuid(klientId)) return { ok: false, greshka: NE_MINA };
  const sb = createServiceClient();
  const [{ data: kl, error: klErr }, dnes] = await Promise.all([
    sb.from("afiliat_klienti").select("id").eq("id", klientId).eq("afiliat_id", a.id).maybeSingle(),
    sb.from("afiliat_snimki").select("id", { count: "exact", head: true }).eq("afiliat_id", a.id).gte("created_at", new Date(Date.now() - DEN_MS).toISOString()),
    iztriiNezakacheni(sb, a.id),
  ]);
  if (klErr || dnes.error) {
    console.error("[afiliat] снимката:", (klErr ?? dnes.error)?.message);
    return { ok: false, greshka: NE_MINA };
  }
  if (!kl) return { ok: false, greshka: "Този клиент не е в профила ти." };
  if ((dnes.count ?? 0) >= MAX_SNIMKI_NA_DEN) return { ok: false, greshka: `Днес стигна ${MAX_SNIMKI_NA_DEN} снимки. Продължи утре.` };

  const id = randomUUID();
  const path = snimkaPat(a.id, klientId, id, mime);
  if (!path) return { ok: false, greshka: NE_MINA };
  const { error } = await sb.from("afiliat_snimki").insert({ id, afiliat_id: a.id, klient_id: klientId, storage_path: path, mime, razmer: Math.round(razmer) });
  if (error) {
    console.error("[afiliat] редът за снимката:", error.message);
    return { ok: false, greshka: NE_MINA };
  }
  const { data: up, error: upErr } = await sb.storage.from(SNIMKI_BUCKET).createSignedUploadUrl(path);
  if (upErr || !up) {
    console.error("[afiliat] линкът за качване:", upErr?.message ?? "бъкетът липсва");
    await sb.from("afiliat_snimki").delete().eq("id", id);
    return { ok: false, greshka: NE_MINA };
  }
  return { ok: true, id, path, token: up.token };
}

/**
 * Снимките, които формата праща с бележката: само на този афилиейт, за този клиент, още незакачени
 * и наистина стигнали до бъкета. Връща id-тата, които минават (най-много 4).
 */
export async function gotoviZaZakachane(sb: Sb, afiliatId: string, klientId: string, ids: readonly string[]): Promise<string[]> {
  const chisti = [...new Set(ids.filter(eUuid))].slice(0, MAX_SNIMKI_NA_BELEZHKA);
  if (chisti.length === 0) return [];
  const { data, error } = await sb.from("afiliat_snimki").select("id, storage_path").in("id", chisti).eq("afiliat_id", afiliatId).eq("klient_id", klientId).is("belezhka_id", null);
  if (error) {
    console.error("[afiliat] снимките към бележката:", error.message);
    return [];
  }
  const redove = (data ?? []) as { id: string; storage_path: string }[];
  if (redove.length === 0) return [];
  // Подписан линк се издава само за файл, който го има: така отпада снимка, чието качване е спряло.
  const { data: podpisani } = await sb.storage.from(SNIMKI_BUCKET).createSignedUrls(redove.map((r) => r.storage_path), 60);
  const kacheni = new Set((podpisani ?? []).filter((p) => p.signedUrl && !p.error).map((p) => p.path));
  return redove.filter((r) => kacheni.has(r.storage_path)).map((r) => r.id);
}

/** Закача снимките към записаната бележка. Връща колко са закачени. */
export async function zakachiSnimki(sb: Sb, belezhkaId: string, ids: readonly string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const { data, error } = await sb.from("afiliat_snimki").update({ belezhka_id: belezhkaId }).in("id", [...ids]).is("belezhka_id", null).select("id");
  if (error) {
    console.error("[afiliat] закачането на снимките:", error.message);
    return 0;
  }
  return data?.length ?? 0;
}

export interface BelezhkaSasSnimki {
  id: string;
  afiliat_id: string;
  /** картонът на клиента в CRM-а; null = още го няма */
  contact_id: string | null;
  tekst: string;
  v_kartona: boolean;
  created_at: string;
  /** пълното име и фирмата: за Ивайло и екипа. Афилиейтът ги вижда през vidimiDanni (kak). */
  klient: string;
  firma: string | null;
  kak: Kak;
  afiliat: string;
  grad: string | null;
  snimki: Snimka[];
}

/** Една бележка със снимките ѝ за страницата /afiliat/snimki/<id>. Кой може да я види, решава страницата. */
export async function belezhkaSasSnimki(belezhkaId: string): Promise<BelezhkaSasSnimki | null> {
  if (!eUuid(belezhkaId)) return null;
  const sb = createServiceClient();
  const { data, error } = await sb.from("afiliat_belezhki").select("id, afiliat_id, klient_id, tekst, v_kartona, created_at").eq("id", belezhkaId).maybeSingle();
  if (error) console.error("[afiliat] бележката със снимките:", error.message);
  const b = data as { id: string; afiliat_id: string; klient_id: string; tekst: string; v_kartona: boolean; created_at: string } | null;
  if (!b) return null;
  const [{ data: k }, { data: a }, snimki] = await Promise.all([
    sb.from("afiliat_klienti").select("person, company, kak, contact_id").eq("id", b.klient_id).maybeSingle(),
    sb.from("afiliati").select("full_name, city").eq("id", b.afiliat_id).maybeSingle(),
    snimkiPoBelezhka(sb, [b.id]),
  ]);
  const kl = k as { person: string; company: string | null; kak: Kak; contact_id: string | null } | null;
  const af = a as { full_name: string; city: string | null } | null;
  return { id: b.id, afiliat_id: b.afiliat_id, contact_id: kl?.contact_id ?? null, tekst: b.tekst, v_kartona: b.v_kartona, created_at: b.created_at, klient: kl?.person ?? "", firma: kl?.company ?? null, kak: kl?.kak === "forma" ? "forma" : "link", afiliat: af?.full_name ?? "", grad: af?.city ?? null, snimki: snimki.get(b.id) ?? [] };
}

/** Колко снимки има към всяка от бележките. */
export async function broiPoBelezhka(sb: Sb, belezhkaIds: readonly string[]): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  if (belezhkaIds.length === 0) return m;
  const { data, error } = await sb.from("afiliat_snimki").select("belezhka_id").in("belezhka_id", [...belezhkaIds]);
  if (error) console.error("[afiliat] броят на снимките:", error.message);
  for (const r of (data ?? []) as { belezhka_id: string }[]) m.set(r.belezhka_id, (m.get(r.belezhka_id) ?? 0) + 1);
  return m;
}

/** Снимките към бележките, с подписан линк за гледане. Никога не хвърля. */
export async function snimkiPoBelezhka(sb: Sb, belezhkaIds: readonly string[]): Promise<Map<string, Snimka[]>> {
  const out = new Map<string, Snimka[]>();
  try {
    const redove: { id: string; belezhka_id: string; storage_path: string }[] = [];
    for (let i = 0; i < belezhkaIds.length; i += 100) {
      const { data, error } = await sb.from("afiliat_snimki").select("id, belezhka_id, storage_path").in("belezhka_id", belezhkaIds.slice(i, i + 100)).order("created_at", { ascending: true }).order("id");
      if (error) throw new Error(error.message);
      redove.push(...((data ?? []) as typeof redove));
    }
    if (redove.length === 0) return out;
    const url = new Map<string, string>();
    for (let i = 0; i < redove.length; i += 100) {
      const { data } = await sb.storage.from(SNIMKI_BUCKET).createSignedUrls(redove.slice(i, i + 100).map((r) => r.storage_path), URL_TTL_S);
      for (const p of data ?? []) if (p.path && p.signedUrl && !p.error) url.set(p.path, p.signedUrl);
    }
    for (const r of redove) {
      const u = url.get(r.storage_path);
      if (u) out.set(r.belezhka_id, [...(out.get(r.belezhka_id) ?? []), { id: r.id, belezhka_id: r.belezhka_id, url: u }]);
    }
  } catch (e) {
    console.error("[afiliat] снимките:", e instanceof Error ? e.message : e);
  }
  return out;
}
