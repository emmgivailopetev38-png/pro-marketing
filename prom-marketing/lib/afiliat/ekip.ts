import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { afiliatPoId, afiliatPoTelefon, linkPoKod, linkZaPokana, type Afiliat } from "./baza";
import { MAX_POKANI, MAX_POKANI_NA_DEN, ePokana, greshkaNadreden, izberiNadreden, reshiChovek, type BroikiChovek, type PokanaSastoyanie, type Vrazki } from "./ekip-rules";
import { DOBAVI_TEKST } from "./ekip-tekstove";
import { PRAZEN, zarediPregled } from "./pregled";
import { tgIskaChovek } from "./saobshtenia";

/* „Моят екип“ (30.12.2026): поканите, влизането в екип и смяната на надреден. */

export interface Pokana {
  id: string;
  afiliat_id: string;
  ime: string;
  phone: string;
  phone_key: string;
  sastoyanie: PokanaSastoyanie;
  profil_id: string | null;
  created_at: string;
}

const POKANA_COLS = "id, afiliat_id, ime, phone, phone_key, sastoyanie, profil_id, created_at";
const NE_MINA = "Не се записа. Опитай пак след малко.";

/** Кой е над кого, за всички профили. Хвърля при грешка: без нея кръгът не се вижда. */
export async function vsichkiVrazki(): Promise<Vrazki> {
  const sb = createServiceClient();
  const r = await allRows<{ id: string; nadreden_id: string | null }>((from, to) => sb.from("afiliati").select("id, nadreden_id").order("id").range(from, to));
  if (r.error) throw new Error(r.error);
  return new Map(r.rows.map((x) => [x.id, x.nadreden_id]));
}

/** Кой кани с този линк; null при друг или невалиден код, спрян или пробен профил. */
export async function koyKani(kod: string | null | undefined): Promise<Afiliat | null> {
  const n = await linkPoKod(kod).catch(() => null);
  return n && ePokana(n.link.cel) && !n.afiliat.test ? n.afiliat : null;
}

/** Профилът вече има екип: поканата на надредения е изпълнена, чуждите чакащи отпадат. */
async function oznachiPokanite(nadredenId: string, profil: { id: string; phone_key: string }): Promise<void> {
  const sb = createServiceClient();
  const [svoya, chuzhdi] = await Promise.all([
    sb.from("afiliat_pokani").update({ sastoyanie: "v_ekipa", profil_id: profil.id }).eq("afiliat_id", nadredenId).eq("phone_key", profil.phone_key),
    sb.from("afiliat_pokani").update({ sastoyanie: "otkazana", profil_id: profil.id }).neq("afiliat_id", nadredenId).eq("phone_key", profil.phone_key).in("sastoyanie", ["chaka", "ima_profil"]),
  ]);
  const g = svoya.error ?? chuzhdi.error;
  if (g) console.error("[afiliat] поканите:", g.message);
}

/**
 * Нов профил влиза в екипа на този, който го е поканил (с линк или по телефон). Връща надредения.
 * Никога не хвърля: регистрацията вече е минала и не бива да пада заради екипа.
 */
export async function vleziVEkip(nov: { id: string; phone_key: string }, kod: string | null): Promise<Pick<Afiliat, "full_name" | "city"> | null> {
  try {
    const sb = createServiceClient();
    const otLink = kod ? await koyKani(kod) : null;
    const { data, error } = await sb.from("afiliat_pokani").select("afiliat_id").eq("phone_key", nov.phone_key).eq("sastoyanie", "chaka").order("created_at", { ascending: true }).limit(20);
    if (error) console.error("[afiliat] поканите за новия:", error.message);
    const otPokani = (await Promise.all(((data ?? []) as { afiliat_id: string }[]).map((p) => afiliatPoId(p.afiliat_id)))).filter((a): a is Afiliat => !!a);
    const nadreden = izberiNadreden(nov.phone_key, otLink, otPokani);
    if (!nadreden) return null;
    const { error: upErr } = await sb.from("afiliati").update({ nadreden_id: nadreden.id, nadreden_ot: new Date().toISOString() }).eq("id", nov.id).is("nadreden_id", null);
    if (upErr) {
      console.error("[afiliat] влизането в екип:", upErr.message);
      return null;
    }
    await oznachiPokanite(nadreden.id, nov);
    return nadreden;
  } catch (e) {
    console.error("[afiliat] влизането в екип:", e);
    return null;
  }
}

export type DobavenChovek = { ok: true; vid: "chaka" | "v_ekipa" | "ima_profil"; tekst: string } | { ok: false; greshka: string };

/** „➕ Добави човек“: покана по телефон. */
export async function dobaviVEkip(a: Afiliat, chovek: { ime: string; phone: string; key: string }, now = new Date()): Promise<DobavenChovek> {
  if (a.test) return { ok: false, greshka: "Това е пробен профил и не може да има екип." };
  try {
    const sb = createServiceClient();
    const den = new Date(now.getTime() - 24 * 60 * 60_000).toISOString();
    const broi = () => sb.from("afiliat_pokani").select("id", { count: "exact", head: true }).eq("afiliat_id", a.id);
    const [profil, vrazki, staraR, denR, obshtoR] = await Promise.all([
      afiliatPoTelefon(chovek.key),
      vsichkiVrazki(),
      sb.from("afiliat_pokani").select(POKANA_COLS).eq("afiliat_id", a.id).eq("phone_key", chovek.key).maybeSingle(),
      broi().gte("created_at", den),
      broi(),
    ]);
    const g = staraR.error ?? denR.error ?? obshtoR.error;
    if (g) throw new Error(g.message);
    const stara = staraR.data as Pokana | null;

    const r = reshiChovek({ az: { id: a.id, phoneKey: a.phone_key }, phoneKey: chovek.key, profil, vrazki });
    if (r === "v_ekipa") return { ok: true, vid: r, tekst: DOBAVI_TEKST.v_ekipa };
    if (r === "sam" || r === "drug_ekip" || r === "nad_men") return { ok: false, greshka: DOBAVI_TEKST[r] };
    // Отказаното от Ивайло не се отваря пак с второ натискане, нито го известява втори път.
    if (r === "ima_profil" && stara?.sastoyanie === "otkazana") return { ok: false, greshka: DOBAVI_TEKST.otkazana };
    if (stara?.sastoyanie === r) return { ok: true, vid: r, tekst: DOBAVI_TEKST[r] };

    const polya = { ime: chovek.ime, phone: chovek.phone, sastoyanie: r, profil_id: profil?.id ?? null };
    if (stara) {
      const { error } = await sb.from("afiliat_pokani").update(polya).eq("id", stara.id);
      if (error) throw new Error(error.message);
    } else {
      if ((obshtoR.count ?? 0) >= MAX_POKANI) return { ok: false, greshka: `Стигна ${MAX_POKANI} покани. Пиши на Ивайло във Viber, ако ти трябват още.` };
      if ((denR.count ?? 0) >= MAX_POKANI_NA_DEN) return { ok: false, greshka: `Днес стигна ${MAX_POKANI_NA_DEN} покани. Продължи утре.` };
      const { error } = await sb.from("afiliat_pokani").insert({ afiliat_id: a.id, phone_key: chovek.key, ...polya });
      // 23505 = второ натискане в същия миг; първият запис вече стои и е известил.
      if (error?.code === "23505") return { ok: true, vid: r, tekst: DOBAVI_TEKST[r] };
      if (error) throw new Error(error.message);
    }
    if (r === "ima_profil" && profil) await tgIskaChovek(a, profil);
    return { ok: true, vid: r, tekst: DOBAVI_TEKST[r] };
  } catch (e) {
    console.error("[afiliat] добавянето в екипа:", e instanceof Error ? e.message : e);
    return { ok: false, greshka: NE_MINA };
  }
}

/** Ивайло слага човек под някого или го вади (null). Връща грешката за екрана или null. */
export async function smeniNadreden(chovekId: string, nadredenId: string | null): Promise<string | null> {
  const sb = createServiceClient();
  const chovek = await afiliatPoId(chovekId);
  if (!chovek) return "Профилът не е намерен.";
  // Същият избор не мести датата: от нея се броят сделките за екипа.
  if (chovek.nadreden_id === nadredenId) {
    if (nadredenId) await oznachiPokanite(nadredenId, chovek);
    return null;
  }
  if (!nadredenId) {
    const { error } = await sb.from("afiliati").update({ nadreden_id: null, nadreden_ot: null }).eq("id", chovekId);
    return error ? "Не се записа. Опитай пак." : null;
  }
  const nadreden = await afiliatPoId(nadredenId);
  if (!nadreden) return "Избраният профил не е намерен.";
  const g = greshkaNadreden(chovekId, nadreden, await vsichkiVrazki());
  if (g) return g;
  const { error } = await sb.from("afiliati").update({ nadreden_id: nadredenId, nadreden_ot: new Date().toISOString() }).eq("id", chovekId);
  if (error) return "Не се записа. Опитай пак.";
  await oznachiPokanite(nadredenId, chovek);
  return null;
}

export interface EkipChovek extends BroikiChovek {
  ime: string;
  grad: string | null;
  ot: string | null;
  posledno: string | null;
}

export interface EkipDanni {
  /** кодът на линка за покана; null, ако не можа да се направи */
  kod: string | null;
  procent: number | null;
  otEkipa: number;
  hora: EkipChovek[];
  chakat: { id: string; ime: string; telefon: string; ot: string; pregled: boolean }[];
}

/** Всичко за екрана „Моят екип“: хората с бройки и поканите, които партньорът сам е вписал. */
export async function moyatEkip(a: Afiliat): Promise<EkipDanni> {
  const sb = createServiceClient();
  const [link, pregled, hora, pokani] = await Promise.all([
    linkZaPokana(a.id).catch((e) => {
      console.error("[afiliat] линкът за покана:", e);
      return null;
    }),
    zarediPregled(a.id),
    allRows<{ id: string; full_name: string; city: string | null; nadreden_ot: string | null; last_seen_at: string | null }>((from, to) =>
      sb.from("afiliati").select("id, full_name, city, nadreden_ot, last_seen_at").eq("nadreden_id", a.id).order("nadreden_ot", { ascending: false }).order("id").range(from, to)
    ),
    sb.from("afiliat_pokani").select(POKANA_COLS).eq("afiliat_id", a.id).in("sastoyanie", ["chaka", "ima_profil"]).order("created_at", { ascending: false }).limit(MAX_POKANI),
  ]);
  if (hora.error || pokani.error) throw new Error(hora.error ?? pokani.error?.message ?? "ekip");
  const p = pregled.get(a.id) ?? PRAZEN;
  const broiki = new Map(p.ekip.map((b) => [b.id, b]));
  return {
    kod: link?.kod ?? null,
    procent: a.procent_ekip == null ? null : Number(a.procent_ekip),
    otEkipa: p.smetka.otEkipa,
    hora: hora.rows.map((h) => ({
      ...(broiki.get(h.id) ?? { id: h.id, klienti: 0, sreshti: 0, sdelki: 0 }),
      ime: h.full_name,
      grad: h.city,
      ot: h.nadreden_ot,
      posledno: h.last_seen_at,
    })),
    chakat: ((pokani.data ?? []) as Pokana[]).map((x) => ({ id: x.id, ime: x.ime, telefon: x.phone, ot: x.created_at, pregled: x.sastoyanie === "ima_profil" })),
  };
}

/** Поканите, за които решава Ивайло. null при грешка. */
export async function pokaniZaReshenie(): Promise<Pokana[] | null> {
  const sb = createServiceClient();
  const r = await allRows<Pokana>((from, to) => sb.from("afiliat_pokani").select(POKANA_COLS).eq("sastoyanie", "ima_profil").order("created_at").order("id").range(from, to) as unknown as PromiseLike<{ data: Pokana[] | null; error: { message: string } | null }>);
  if (r.error) console.error("[afiliat] поканите за решение:", r.error);
  return r.error ? null : r.rows;
}

export async function reshiPokana(id: string, slozhi: boolean): Promise<string | null> {
  const sb = createServiceClient();
  const { data } = await sb.from("afiliat_pokani").select(POKANA_COLS).eq("id", id).eq("sastoyanie", "ima_profil").maybeSingle();
  const p = data as Pokana | null;
  if (!p) return "Тази покана вече е решена.";
  if (slozhi) {
    const profil = p.profil_id ? await afiliatPoId(p.profil_id) : await afiliatPoTelefon(p.phone_key);
    return profil ? smeniNadreden(profil.id, p.afiliat_id) : "Профилът на човека вече го няма.";
  }
  const { error } = await sb.from("afiliat_pokani").update({ sastoyanie: "otkazana" }).eq("id", id);
  return error ? "Не се записа. Опитай пак." : null;
}
