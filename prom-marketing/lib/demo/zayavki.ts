import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { kartonVidimZa, type KartonViewer } from "@/lib/team/karton-rules";
import { demoUrl } from "./registar";
import { OBSHTI_COLS, eDublikat, smeniStatus, vzemiRed, type ZayavkaObshto } from "./zayavki-db";
import {
  BELEZHKA_MAX,
  SAOBSHTENIE_MAX,
  chistTekst,
  chistZapisUrl,
  demoPathEkipOk,
  dobaviKamZadanie,
  slozhiLink,
  validirajZadanie,
  type KoiPravi,
  type ZayavkaStatus,
} from "./zayavki-rules";
import { izvestiGotovo, izvestiNovaZayavka, izvestiProblem } from "./zayavki-izvestia";

/**
 * Поръчките за лично демо на екипа (17.12.2026) — таблица demo_zayavki.
 * Търговецът поръчва от картона; задачата на Мака взима, строи, слага „готово“;
 * готовото влиза в картона като demo_created (виж loadDemota / KartonDemota).
 */

export interface DemoZayavka extends ZayavkaObshto {
  contact_id: string;
  booking_id: string | null;
  poruchal_key: string;
  poruchal_ime: string;
}

const T = "demo_zayavki";
const COLS = `${OBSHTI_COLS}, contact_id, booking_id, poruchal_key, poruchal_ime`;
const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");

type R<T = null> = { ok: true; data: T } | { ok: false; greshka: string };

export async function zayavkiZaKontakt(contactId: string): Promise<DemoZayavka[]> {
  if (!/^[0-9a-f-]{36}$/i.test(contactId)) return [];
  const { data } = await createServiceClient().from(T).select(COLS).eq("contact_id", contactId).order("created_at", { ascending: false }).limit(50);
  return (data ?? []) as DemoZayavka[];
}

export async function zayavkaPoId(id: string): Promise<DemoZayavka | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createServiceClient().from(T).select(COLS).eq("id", id).maybeSingle();
  return (data as DemoZayavka | null) ?? null;
}

async function imeNaKontakt(contactId: string): Promise<{ ime: string; source: string | null; owner_id: string | null } | null> {
  const { data } = await createServiceClient().from("contacts").select("full_name, company, phone, source, owner_id").eq("id", contactId).maybeSingle();
  if (!data) return null;
  const c = data as { full_name: string | null; company: string | null; phone: string | null; source: string | null; owner_id: string | null };
  return { ime: (c.full_name ?? "").trim() || c.company?.trim() || c.phone || "Без име", source: c.source, owner_id: c.owner_id };
}

export interface NovaZayavka {
  contactId: string;
  bookingId: string | null;
  vid: "novo" | "popravka";
  popravkaNa: string | null;
  poruchal: { key: string; ime: string };
  zadanie: unknown;
  zapisUrl: unknown;
  vtoriRazgovorAt: string | null;
}

export async function sazdaiZayavka(z: NovaZayavka): Promise<R<DemoZayavka>> {
  const zad = validirajZadanie(z.zadanie);
  if (!zad.ok) return { ok: false, greshka: zad.greshka };
  const zap = chistZapisUrl(z.zapisUrl);
  if (!zap.ok) return { ok: false, greshka: zap.greshka };
  if (z.vid === "popravka" && !demoPathEkipOk(z.popravkaNa)) return { ok: false, greshka: "Избери кое демо да поправим." };
  const kontakt = await imeNaKontakt(z.contactId);
  if (!kontakt) return { ok: false, greshka: "Няма такъв картон." };

  const sb = createServiceClient();
  const popravkaNa = z.vid === "popravka" ? z.popravkaNa : null;
  // „Трябва още от теб“ също е отворена: тогава се допълва, не се поръчва наново.
  let q = sb.from(T).select("id").eq("contact_id", z.contactId).eq("vid", z.vid).in("status", ["nova", "v_rabota", "problem"]);
  q = popravkaNa ? q.eq("popravka_na", popravkaNa) : q.is("popravka_na", null);
  const { data: otvorena } = await q.limit(1);
  if ((otvorena ?? []).length > 0) return { ok: false, greshka: "Вече има отворена поръчка. Добави към нея." };

  const { data, error } = await sb
    .from(T)
    .insert({
      contact_id: z.contactId,
      booking_id: z.bookingId,
      vid: z.vid,
      popravka_na: popravkaNa,
      poruchal_key: z.poruchal.key,
      poruchal_ime: z.poruchal.ime,
      zadanie: zad.text,
      zapis_url: zap.url,
      vtori_razgovor_at: z.vtoriRazgovorAt,
    })
    .select(COLS)
    .single();
  if (eDublikat(error)) return { ok: false, greshka: "Вече има отворена поръчка. Добави към нея." };
  if (error || !data) return { ok: false, greshka: "Не се записа. Опитай пак." };
  const red = data as DemoZayavka;
  await izvestiNovaZayavka({
    zayavkaId: red.id,
    kontaktIme: kontakt.ime,
    contactId: red.contact_id,
    poruchal: red.poruchal_ime,
    poruchalKey: red.poruchal_key,
    zadanie: red.zadanie,
    vid: red.vid,
    zapisUrl: red.zapis_url,
    vtoriRazgovorAt: red.vtori_razgovor_at,
  }).catch(() => null);
  return { ok: true, data: red };
}

/** Допълване от търговеца: ред отдолу; „трябва още от теб“ става пак „поръчано“. */
export async function dobaviKamZayavka(a: { id: string; contactId: string; tekst: unknown; ime: string; koi: KoiPravi }): Promise<R<DemoZayavka>> {
  const red = await zayavkaPoId(a.id);
  if (!red || red.contact_id !== a.contactId) return { ok: false, greshka: "Няма такава поръчка." };
  if (!["nova", "v_rabota", "problem"].includes(red.status)) return { ok: false, greshka: "Поръчката е приключена. Поръчай поправки." };
  const nov = dobaviKamZadanie(red.zadanie, a.tekst, a.ime);
  if (!nov.ok) return { ok: false, greshka: nov.greshka };
  const sb = createServiceClient();
  if (red.status === "problem") {
    const r = await smeniStatus<DemoZayavka>(sb, T, COLS, red, "nova", a.koi, { zadanie: nov.text, belezhka: null });
    return r.ok ? { ok: true, data: r.red } : { ok: false, greshka: r.greshka };
  }
  const { data, error } = await sb.from(T).update({ zadanie: nov.text }).eq("id", red.id).eq("status", red.status).select(COLS).maybeSingle();
  if (error || !data) return { ok: false, greshka: "Поръчката току-що се промени. Опитай пак." };
  return { ok: true, data: data as DemoZayavka };
}

export async function otkazhiZayavka(a: { id: string; contactId?: string; koi: KoiPravi }): Promise<R<DemoZayavka>> {
  const red = await zayavkaPoId(a.id);
  if (!red || (a.contactId && red.contact_id !== a.contactId)) return { ok: false, greshka: "Няма такава поръчка." };
  const r = await smeniStatus<DemoZayavka>(createServiceClient(), T, COLS, red, "otkazana", a.koi);
  return r.ok ? { ok: true, data: r.red } : { ok: false, greshka: r.greshka };
}

// ── /ekip/demota ────────────────────────────────────────────────────────

export interface ZayavkaRed extends DemoZayavka {
  kontaktIme: string;
}

/** Отворените поръчки (поръчано, строи се, трябва още) за „Демота“; видимостта като на картона. */
export async function zayavkiOtvoreni(viewer: KartonViewer): Promise<ZayavkaRed[]> {
  const sb = createServiceClient();
  const { data } = await sb.from(T).select(COLS).in("status", ["nova", "v_rabota", "problem"]).order("created_at", { ascending: false }).limit(200);
  const redove = (data ?? []) as DemoZayavka[];
  if (redove.length === 0) return [];
  const ids = [...new Set(redove.map((r) => r.contact_id))];
  const { data: k } = await sb.from("contacts").select("id, full_name, company, phone, source, owner_id").in("id", ids);
  const poId = new Map(((k ?? []) as Array<{ id: string; full_name: string | null; company: string | null; phone: string | null; source: string | null; owner_id: string | null }>).map((c) => [c.id, c]));
  return redove
    .filter((r) => {
      const c = poId.get(r.contact_id);
      if (!c) return false;
      if (viewer.kind === "owner") return true;
      // Личните хора на Ивайло (неговите източници, или поръчани от него за човек без водещ) — само негови.
      return kartonVidimZa(c.source, viewer) && !(r.poruchal_key === "owner" && !c.owner_id);
    })
    .map((r) => {
      const c = poId.get(r.contact_id)!;
      return { ...r, kontaktIme: (c.full_name ?? "").trim() || c.company?.trim() || c.phone || "Без име" };
    });
}

// ── Задачата на Мака ────────────────────────────────────────────────────

export async function zayavkiZaStroitel(statusi: ZayavkaStatus[], samoZaseednali: boolean, now: Date = new Date()): Promise<DemoZayavka[]> {
  const sb = createServiceClient();
  const { data } = await sb.from(T).select(COLS).in("status", statusi).order("created_at", { ascending: true }).limit(50);
  const redove = (data ?? []) as DemoZayavka[];
  if (!samoZaseednali) return redove;
  const granica = now.getTime() - 3 * 3600_000;
  return redove.filter((r) => r.status !== "v_rabota" || !r.vzeta_at || new Date(r.vzeta_at).getTime() < granica);
}

export async function vzemiZayavka(id: string): Promise<DemoZayavka | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return vzemiRed<DemoZayavka>(createServiceClient(), T, COLS, id);
}

export interface GotovoVhod {
  demo_path?: unknown;
  tema?: unknown;
  saobshtenie_klient?: unknown;
  belezhka?: unknown;
}

/** „Готово“: записва, слага демото в картона (demo_created) и известява. */
export async function gotovoZayavka(id: string, v: GotovoVhod): Promise<R<{ red: DemoZayavka; url: string; saobshtenie_klient: string }>> {
  const red = await zayavkaPoId(id);
  if (!red) return { ok: false, greshka: "Няма такава поръчка." };
  const path = typeof v.demo_path === "string" ? v.demo_path.trim() : "";
  if (!demoPathEkipOk(path)) return { ok: false, greshka: "demo_path трябва да е /demo/<тема>/<име> (малки латински букви, цифри, тирета)." };
  const url = demoUrl({ path, contactId: red.contact_id }, SITE());
  const tema = chistTekst(v.tema, 200) || "Лично демо";
  const saob = slozhiLink(chistTekst(v.saobshtenie_klient, SAOBSHTENIE_MAX), url);
  const sb = createServiceClient();
  const r = await smeniStatus<DemoZayavka>(sb, T, COLS, red, "gotovo", "stroitel", {
    demo_path: path,
    tema,
    saobshtenie_klient: saob || null,
    belezhka: chistTekst(v.belezhka, BELEZHKA_MAX) || null,
    gotova_at: new Date().toISOString(),
  });
  if (!r.ok) return { ok: false, greshka: r.greshka };

  // В картона — веднъж за тази поръчка (ключът: demo_path + zayavka_id).
  const { data: veche } = await sb
    .from("contact_activities")
    .select("id")
    .eq("contact_id", red.contact_id)
    .eq("activity_type", "demo_created")
    .contains("metadata", { demo_path: path, zayavka_id: red.id })
    .limit(1);
  if ((veche ?? []).length === 0) {
    const data = new Date().toISOString().slice(0, 10);
    await sb.from("contact_activities").insert({
      contact_id: red.contact_id,
      activity_type: "demo_created",
      title: `${red.vid === "popravka" ? "🔧 Поправено демо" : "🎁 Демо"}: ${tema} · ${url}`,
      body: `Личното демо${red.vid === "popravka" ? " (поправките)" : ""} · поръча ${red.poruchal_ime}. Линк: ${url}`,
      metadata: { demo_path: path, url, tema, targovec: red.poruchal_ime, data, zayavka_id: red.id },
      occurred_at: new Date().toISOString(),
      created_by: "claude",
    });
  }

  const kontakt = await imeNaKontakt(red.contact_id);
  const izvestena = await izvestiGotovo({ red: r.red, kontaktIme: kontakt?.ime ?? "клиента", url }).catch(() => false);
  if (izvestena) await sb.from(T).update({ izvestena_at: new Date().toISOString() }).eq("id", red.id);
  return { ok: true, data: { red: r.red, url, saobshtenie_klient: saob } };
}

export async function problemZayavka(id: string, belezhka: unknown): Promise<R<DemoZayavka>> {
  const b = chistTekst(belezhka, BELEZHKA_MAX);
  if (!b) return { ok: false, greshka: "При „проблем“ belezhka е задължителна: какво липсва и какво да добави търговецът." };
  const red = await zayavkaPoId(id);
  if (!red) return { ok: false, greshka: "Няма такава поръчка." };
  const sb = createServiceClient();
  const r = await smeniStatus<DemoZayavka>(sb, T, COLS, red, "problem", "stroitel", { belezhka: b });
  if (!r.ok) return { ok: false, greshka: r.greshka };
  const kontakt = await imeNaKontakt(red.contact_id);
  const izvestena = await izvestiProblem({ red: r.red, kontaktIme: kontakt?.ime ?? "клиента" }).catch(() => false);
  if (izvestena) await sb.from(T).update({ izvestena_at: new Date().toISOString() }).eq("id", red.id);
  return { ok: true, data: r.red };
}
