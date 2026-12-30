import "server-only";
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { CEL_POKANA, ETIKET_POKANA, ePokana } from "./ekip-rules";
import { MAX_GRESHNI_VHODA, VHOD_BLOK_MIN, kodOtBaitove, validenKod } from "./rules";
import { AFILIAT_COOKIE, AFILIAT_MAX_AGE, izdaiToken, podpisatVazhi, razcheti } from "./session";

/* Профилите и линковете на афилиейтите: четене, запис и кой е влязъл. */

export interface Afiliat {
  id: string;
  full_name: string;
  phone: string;
  phone_key: string;
  email: string | null;
  city: string | null;
  password_hash: string;
  enabled: boolean;
  test: boolean;
  notes: string | null;
  last_seen_at: string | null;
  vhod_greshni: number;
  vhod_blok_do: string | null;
  /** в чий екип е и откога (30.12.2026) */
  nadreden_id: string | null;
  nadreden_ot: string | null;
  /** колко взима от сделките на екипа си; null = Ивайло още не го е задал */
  procent_ekip: number | null;
  created_at: string;
}

export interface Link {
  id: string;
  afiliat_id: string;
  kod: string;
  cel: string;
  etiket: string | null;
  clicks: number;
  created_at: string;
}

const COLS = "id, full_name, phone, phone_key, email, city, password_hash, enabled, test, notes, last_seen_at, vhod_greshni, vhod_blok_do, nadreden_id, nadreden_ot, procent_ekip, created_at";
const LINK_COLS = "id, afiliat_id, kod, cel, etiket, clicks, created_at";

export async function afiliatPoId(id: string): Promise<Afiliat | null> {
  const { data } = await createServiceClient().from("afiliati").select(COLS).eq("id", id).maybeSingle();
  return (data as Afiliat | null) ?? null;
}

export async function afiliatPoTelefon(phoneKey: string): Promise<Afiliat | null> {
  const { data, error } = await createServiceClient().from("afiliati").select(COLS).eq("phone_key", phoneKey).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Afiliat | null) ?? null;
}

/** Влезлият афилиейт (веднъж на заявка). Спреният профил и старият вход не важат. */
export const segashen = cache(async (): Promise<Afiliat | null> => {
  const t = razcheti((await cookies()).get(AFILIAT_COOKIE)?.value);
  if (!t) return null;
  const a = await afiliatPoId(t.id).catch(() => null);
  if (!a || !a.enabled || !podpisatVazhi(t, a.password_hash)) return null;
  const staro = !a.last_seen_at || Date.now() - Date.parse(a.last_seen_at) > 10 * 60_000;
  if (staro) await createServiceClient().from("afiliati").update({ last_seen_at: new Date().toISOString() }).eq("id", a.id);
  return a;
});

/**
 * Влезлият, но паднала база не го прави гост: грешката се хвърля. null значи, че входът наистина не
 * важи (няма бисквитка, изтекла, спрян или изтрит профил, сменена парола).
 */
export async function segashenIliGreshka(): Promise<Afiliat | null> {
  const t = razcheti((await cookies()).get(AFILIAT_COOKIE)?.value);
  if (!t) return null;
  const { data, error } = await createServiceClient().from("afiliati").select(COLS).eq("id", t.id).maybeSingle();
  if (error) throw new Error(error.message);
  const a = data as Afiliat | null;
  return a && a.enabled && podpisatVazhi(t, a.password_hash) ? a : null;
}

/** Спрян ли е входът заради много грешни пароли подред. */
export function vhodatESpryan(a: Pick<Afiliat, "vhod_blok_do">): boolean {
  return !!a.vhod_blok_do && Date.parse(a.vhod_blok_do) > Date.now();
}

/** Грешна парола: броячът е в базата, за да важи на всички инстанции. Никога не хвърля. */
export async function otbelezhiGreshenVhod(a: Pick<Afiliat, "id">): Promise<void> {
  try {
    // Една атомарна заявка: едновременни грешни опити се броят всичките.
    const { error } = await createServiceClient().rpc("afiliat_greshen_vhod", { p_id: a.id, p_max: MAX_GRESHNI_VHODA, p_min: VHOD_BLOK_MIN });
    if (error) console.error("[afiliat] броячът на входа:", error.message);
  } catch (e) {
    console.error("[afiliat] броячът на входа:", e);
  }
}

/** Верен вход: броячът се нулира. Никога не хвърля. */
export async function nuliraiGreshniVhodove(a: Pick<Afiliat, "id" | "vhod_greshni" | "vhod_blok_do">): Promise<void> {
  if (!a.vhod_greshni && !a.vhod_blok_do) return;
  try {
    await createServiceClient().from("afiliati").update({ vhod_greshni: 0, vhod_blok_do: null }).eq("id", a.id);
  } catch (e) {
    console.error("[afiliat] броячът на входа:", e);
  }
}

export async function vlez(a: Pick<Afiliat, "id" | "password_hash">): Promise<void> {
  (await cookies()).set(AFILIAT_COOKIE, izdaiToken(a.id, a.password_hash), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: AFILIAT_MAX_AGE,
  });
}

export async function izlez(): Promise<void> {
  (await cookies()).set(AFILIAT_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}

/** Нов линк; при съвпадение на кода пробва с друг. */
export async function sazdaiLink(afiliatId: string, cel: string, etiket: string | null): Promise<Link | null> {
  const sb = createServiceClient();
  for (let i = 0; i < 4; i++) {
    const { data, error } = await sb
      .from("afiliat_linkove")
      .insert({ afiliat_id: afiliatId, kod: kodOtBaitove(randomBytes(16)), cel, etiket })
      .select(LINK_COLS)
      .single();
    if (data) return data as Link;
    // 23505 за кода се опитва пак; втори готов линк от същия вид на профила не се прави.
    if (error?.code !== "23505" || /afiliat_linkove_edna_(prezentacia|pokana|sreshta)/.test(error.message)) {
      console.error("[afiliat] линкът:", error?.message);
      return null;
    }
  }
  return null;
}

/** Старият готов линк за среща се показва като презентация и преди миграцията да го е сменила. */
export function chetiLink(l: Link): Link {
  if (l.cel !== STAR_CEL_SRESHTA) return l;
  return { ...l, cel: CEL_PREZENTACIA, etiket: l.etiket === STAR_ETIKET_SRESHTA ? ETIKET_PREZENTACIA : l.etiket };
}

/** Линковете за клиенти. Поканата за екипа не е сред тях: води партньор и си има екран (linkZaPokana). */
export async function linkoveNa(afiliatId: string): Promise<Link[]> {
  const { data } = await createServiceClient()
    .from("afiliat_linkove")
    .select(LINK_COLS)
    .eq("afiliat_id", afiliatId)
    .order("created_at", { ascending: true })
    .limit(300);
  return ((data ?? []) as Link[]).filter((l) => !ePokana(l.cel)).map(chetiLink);
}

/** Линкът „Покана за екипа ми“; липсва ли, го прави тук. Веднъж на заявка. */
export const linkZaPokana = cache(async (afiliatId: string): Promise<Link | null> => {
  const cheti = async () => {
    const { data, error } = await createServiceClient().from("afiliat_linkove").select(LINK_COLS).eq("afiliat_id", afiliatId).eq("cel", CEL_POKANA).eq("etiket", ETIKET_POKANA).maybeSingle();
    if (error) throw new Error(error.message);
    return data as Link | null;
  };
  // Второто четене е за две заявки в един миг: индексът пуска само едната да го направи.
  return (await cheti()) ?? (await sazdaiLink(afiliatId, CEL_POKANA, ETIKET_POKANA)) ?? (await cheti());
});

/**
 * Готовият линк с презентацията: всеки профил има точно един с това име (пази го индекс в базата).
 * За човек, който първо иска да види какво правим. От 30.12.2026 (Ивайло) и там има календар.
 */
export const CEL_PREZENTACIA = "/prezentacia";
export const ETIKET_PREZENTACIA = "Моята презентация";
/** Личният линк право към календара (Ивайло, 30.12.2026): за човек, който вече каза „да“. */
export const CEL_SRESHTA = "/chas";
export const ETIKET_SRESHTA = "Линк за среща";
/** До 27.12.2026 готовият линк водеше към календара. Старите редове се четат като презентация. */
export const STAR_CEL_SRESHTA = "/booking";
const STAR_ETIKET_SRESHTA = "Линк за среща";
export const ePrezentacia = (cel: string | null | undefined): boolean => cel === CEL_PREZENTACIA || cel === STAR_CEL_SRESHTA;
const MAX_LINKOVE_ZA_AVTO = 100;

/**
 * Линковете на профила. Липсва ли готов линк (презентацията или линкът за среща), го прави тук: така
 * всеки профил, стар и нов, ги има, без човекът да натиска нищо. Старият линк към /booking се брои за
 * презентация. Веднъж на заявка.
 */
export const linkoveSPrezentacia = cache(async (afiliatId: string): Promise<Link[]> => {
  const moi = await linkoveNa(afiliatId);
  const lipsvat: [string, string][] = [];
  if (!moi.some((l) => ePrezentacia(l.cel))) lipsvat.push([CEL_PREZENTACIA, ETIKET_PREZENTACIA]);
  if (!moi.some((l) => l.cel === CEL_SRESHTA && l.etiket === ETIKET_SRESHTA)) lipsvat.push([CEL_SRESHTA, ETIKET_SRESHTA]);
  if (!lipsvat.length || moi.length >= MAX_LINKOVE_ZA_AVTO) return moi;
  const novi = await Promise.all(lipsvat.map(([cel, etiket]) => sazdaiLink(afiliatId, cel, etiket)));
  // null: друга заявка го е направила в същия миг, затова четем пак.
  return novi.every((l) => l) ? [...moi, ...(novi as Link[])] : linkoveNa(afiliatId);
});

/** Всички профили за таблото на Ивайло, без паролите и телефоните. Хвърля при грешка. */
export async function vsichkiProfili(): Promise<Pick<Afiliat, "id" | "full_name" | "city" | "enabled" | "test" | "last_seen_at" | "created_at">[]> {
  const sb = createServiceClient();
  const r = await allRows<Pick<Afiliat, "id" | "full_name" | "city" | "enabled" | "test" | "last_seen_at" | "created_at">>((from, to) =>
    sb.from("afiliati").select("id, full_name, city, enabled, test, last_seen_at, created_at").order("created_at", { ascending: false }).order("id").range(from, to)
  );
  if (r.error) throw new Error(r.error);
  return r.rows;
}

/** Кликовете по линковете за клиенти, без поканите за екипа. Хвърля при грешка. */
export async function vsichkiLinkove(): Promise<Pick<Link, "afiliat_id" | "clicks">[]> {
  const sb = createServiceClient();
  const r = await allRows<Pick<Link, "afiliat_id" | "clicks">>((from, to) => sb.from("afiliat_linkove").select("afiliat_id, clicks").neq("cel", CEL_POKANA).order("id").range(from, to));
  if (r.error) throw new Error(r.error);
  return r.rows;
}

/** Линкът и собственикът му по кода; null, ако кодът е невалиден или профилът е спрян. */
export async function linkPoKod(kod: string | null | undefined): Promise<{ link: Link; afiliat: Afiliat } | null> {
  if (!validenKod(kod)) return null;
  const { data } = await createServiceClient().from("afiliat_linkove").select(LINK_COLS).eq("kod", kod).maybeSingle();
  if (!data) return null;
  const link = data as Link;
  const afiliat = await afiliatPoId(link.afiliat_id);
  return afiliat?.enabled ? { link, afiliat } : null;
}
