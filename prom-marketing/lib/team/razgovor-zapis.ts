import "server-only";
/**
 * Записите от разговорите — базата, бъкетът и преписът (правилата: razgovor-zapis-rules.ts).
 * Таблицата я няма (миграцията не е пусната) → ясна грешка, нищо не гърми.
 */
import { createServiceClient } from "@/lib/supabase/service";
import { SKRITI_IZTOCHNICI } from "./karton-rules";
import {
  SLUSHANE_TTL_S,
  STT_EZIK,
  STT_MODEL,
  STT_URL,
  ZAPIS_BUCKET,
  ZAPIS_TABLE,
  lipsvaTablica,
  mozheDaChuva,
  normalizeMime,
  proveriZapis,
  sttKluch,
  sttTekst,
  zapisPat,
  type PrepisStatus,
  type ZapisVid,
} from "./razgovor-zapis-rules";

type Sb = ReturnType<typeof createServiceClient>;
type Kto = { kind: "owner" } | { kind: "member"; member: { id: string; role: string; org?: string | null } };

export const NYAMA_TABLICA = "Записите още не са включени (липсва таблицата в базата). Кажи на Ивайло.";

export interface ZapisRed {
  id: string;
  contact_id: string;
  member_id: string | null;
  vid: ZapisVid;
  mime: string;
  prodalzhitelnost_s: number | null;
  prepis: string | null;
  prepis_status: PrepisStatus;
  created_by: string | null;
  created_at: string;
  /** подписан линк за слушане; null = този човек не го чува */
  url: string | null;
}

const COLS = "id, contact_id, member_id, vid, mime, storage_path, prodalzhitelnost_s, prepis, prepis_status, created_by, created_at";
type Row = Omit<ZapisRed, "url"> & { storage_path: string };

/** Започва запис: ред в таблицата + подписан линк за качване направо от браузъра. */
export async function zapochniZapis(args: {
  contactId: string;
  vid: string;
  mime: string;
  name: string | null;
  size: number;
  sekundi: number | null;
  memberId: string | null;
  chovekKey: string;
  by: string;
}): Promise<{ ok: true; id: string; path: string; token: string; mime: string } | { ok: false; error: string }> {
  const err = proveriZapis({ vid: args.vid, mime: args.mime, name: args.name, size: args.size, sekundi: args.sekundi });
  if (err) return { ok: false, error: err };
  const mime = normalizeMime(args.mime, args.name) as string;
  const sb = createServiceClient();
  const { data: c } = await sb.from("contacts").select("id, source").eq("id", args.contactId).maybeSingle();
  if (!c) return { ok: false, error: "Картонът не е намерен." };
  // Личните контакти на Ивайло (hermes, manual) не са за екипа: член не закача запис към тях.
  if (args.memberId && SKRITI_IZTOCHNICI.has(String((c as { source?: string | null }).source ?? "").trim())) return { ok: false, error: "Картонът не е намерен." };
  const id = crypto.randomUUID();
  const path = zapisPat(args.contactId, id, mime);
  if (!path) return { ok: false, error: "Невалиден картон." };
  const { error } = await sb.from(ZAPIS_TABLE).insert({
    id,
    contact_id: args.contactId,
    member_id: args.memberId,
    chovek_key: args.chovekKey,
    vid: args.vid,
    storage_path: path,
    mime,
    razmer: Math.round(args.size),
    prodalzhitelnost_s: args.sekundi != null && Number.isFinite(args.sekundi) ? Math.round(args.sekundi * 10) / 10 : null,
    prepis_status: "chaka",
    created_by: args.by,
  });
  if (error) return { ok: false, error: lipsvaTablica(error) ? NYAMA_TABLICA : `Записът не започна: ${error.message}` };
  const { data: up, error: upErr } = await sb.storage.from(ZAPIS_BUCKET).createSignedUploadUrl(path);
  if (upErr || !up) {
    await sb.from(ZAPIS_TABLE).delete().eq("id", id);
    return { ok: false, error: `Няма линк за качване: ${upErr?.message ?? "бъкетът липсва"}` };
  }
  return { ok: true, id, path, token: up.token, mime };
}

async function redZa(sb: Sb, id: string): Promise<Row | null> {
  const { data } = await sb.from(ZAPIS_TABLE).select(COLS).eq("id", id).maybeSingle();
  return (data as Row | null) ?? null;
}

/** Файлът е качен: потвърждава го в бъкета и отбелязва реда. Само който е започнал записа. */
export async function potvardiKachvane(id: string, memberId: string | null): Promise<{ ok: true; row: Row } | { ok: false; error: string }> {
  const sb = createServiceClient();
  const row = await redZa(sb, id);
  if (!row) return { ok: false, error: "Записът не е намерен." };
  if ((row.member_id ?? null) !== (memberId ?? null)) return { ok: false, error: "Това не е твой запис." };
  const { error } = await sb.storage.from(ZAPIS_BUCKET).createSignedUrl(row.storage_path, 60);
  if (error) return { ok: false, error: "Файлът не стигна до хранилището. Опитай пак." };
  await sb.from(ZAPIS_TABLE).update({ kachen_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id);
  return { ok: true, row };
}

/**
 * Преписът през ElevenLabs. Без ключ или при грешка записът остава само като звук —
 * статусът казва защо, нищо не гърми. Връща текста или null.
 */
export async function prepishi(id: string): Promise<string | null> {
  const sb = createServiceClient();
  const row = await redZa(sb, id);
  if (!row) return null;
  const mark = (prepis_status: PrepisStatus, extra: Record<string, unknown> = {}) =>
    sb.from(ZAPIS_TABLE).update({ prepis_status, updated_at: new Date().toISOString(), ...extra }).eq("id", id);
  const key = sttKluch(process.env);
  if (!key) {
    await mark("bez_kluch");
    return null;
  }
  try {
    const { data: blob, error } = await sb.storage.from(ZAPIS_BUCKET).download(row.storage_path);
    if (error || !blob) throw new Error(error?.message ?? "файлът липсва");
    const fd = new FormData();
    fd.append("model_id", STT_MODEL);
    fd.append("language_code", STT_EZIK);
    fd.append("tag_audio_events", "false");
    fd.append("file", new Blob([await blob.arrayBuffer()], { type: row.mime }), row.storage_path.split("/").pop() ?? "zapis");
    const r = await fetch(STT_URL, { method: "POST", headers: { "xi-api-key": key }, body: fd });
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text().catch(() => "")).slice(0, 200)}`);
    const text = sttTekst(await r.json());
    await mark(text ? "gotov" : "greshka", { prepis: text, prepis_greshka: text ? null : "празен препис" });
    return text;
  } catch (e) {
    await mark("greshka", { prepis_greshka: (e instanceof Error ? e.message : String(e)).slice(0, 300) });
    return null;
  }
}

/** Записите на картон (качените), най-новият отгоре — с линк само за който ги чува. */
export async function zapisiZaKontakt(contactId: string, kto: Kto, limit = 20): Promise<{ redove: ZapisRed[]; ima: boolean }> {
  const sb = createServiceClient();
  const { data, error } = await sb
    .from(ZAPIS_TABLE)
    .select(COLS)
    .eq("contact_id", contactId)
    .not("kachen_at", "is", null)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return { redove: [], ima: !lipsvaTablica(error) };
  const rows = (data ?? []) as Row[];
  const chuva = rows.filter((r) => mozheDaChuva(kto, r.member_id));
  const urls = new Map<string, string>();
  if (chuva.length) {
    const { data: signed } = await sb.storage.from(ZAPIS_BUCKET).createSignedUrls(
      chuva.map((r) => r.storage_path),
      SLUSHANE_TTL_S
    );
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }
  return {
    ima: true,
    // Преписът стига до страницата само на който има право да слуша записа.
    redove: rows.map(({ storage_path, ...r }) => ({ ...r, prepis: mozheDaChuva(kto, r.member_id) ? r.prepis : null, url: urls.get(storage_path) ?? null })),
  };
}

/** Последният запис на всеки картон — за картата в „Звънене“ (без линк; слуша се с бутон). */
export async function posledniZapisi(ids: string[]): Promise<Map<string, Omit<ZapisRed, "url">>> {
  const out = new Map<string, Omit<ZapisRed, "url">>();
  if (ids.length === 0) return out;
  const sb = createServiceClient();
  const { data, error } = await sb
    .from(ZAPIS_TABLE)
    .select(COLS)
    .in("contact_id", ids)
    .not("kachen_at", "is", null)
    .order("created_at", { ascending: false })
    .limit(Math.min(1000, ids.length * 5));
  if (error) return out;
  for (const r of (data ?? []) as Row[]) {
    if (out.has(r.contact_id)) continue;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { storage_path, ...rest } = r;
    // Без преписа: идва с „▶ Чуй“ (linkZaSlushane) само за който има право.
    out.set(r.contact_id, { ...rest, prepis: null });
  }
  return out;
}

/** Линк за слушане на един запис — само за който го чува (правата: mozheDaChuva). */
export async function linkZaSlushane(id: string, kto: Kto): Promise<{ ok: true; url: string; prepis: string | null } | { ok: false; error: string }> {
  const sb = createServiceClient();
  const row = await redZa(sb, id);
  if (!row) return { ok: false, error: "Записът не е намерен." };
  if (!mozheDaChuva(kto, row.member_id)) return { ok: false, error: "Записа го чуват Ивайло, мениджърът и който го е качил." };
  if (kto.kind !== "owner") {
    const { data: c } = await sb.from("contacts").select("source").eq("id", row.contact_id).maybeSingle();
    if (SKRITI_IZTOCHNICI.has(String((c as { source?: string | null } | null)?.source ?? "").trim())) return { ok: false, error: "Записът не е намерен." };
  }
  const { data, error } = await sb.storage.from(ZAPIS_BUCKET).createSignedUrl(row.storage_path, SLUSHANE_TTL_S);
  if (error || !data) return { ok: false, error: "Файлът не се отвори." };
  return { ok: true, url: data.signedUrl, prepis: row.prepis };
}
