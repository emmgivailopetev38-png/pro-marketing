import "server-only";
import { AFILIAT_AKTIVNOST } from "@/lib/leads/afiliat";
import { LIVE_BOOKING_STATUSES } from "@/lib/crm/booking-status";
import { createServiceClient } from "@/lib/supabase/service";
import { phoneKey9 } from "@/lib/team/manager-rules";
import { poRed } from "@/lib/team/po-red";
import { bookWithCloser, publicCloserSlots } from "@/lib/team/public-booking";
import { isoToSofiaLocal } from "@/lib/team/time";
import type { Afiliat } from "./baza";
import { dnesSofia, type Kak, type Sastoyanie } from "./rules";
import { MAX_SRESHTI_NA_DEN, eZaSreshta, nadDnevniya, obediniChasove, otkazZaSreshta, sreshtaAktivnost } from "./sreshta-rules";
import { zapishiKlient } from "./zapishi";

/* „📅 Запиши среща“: партньорът запазва час на свой клиент. Часовете и записът са тези на /booking
   (lib/team/public-booking.ts); правилата са в sreshta-rules.ts. */

type Sb = ReturnType<typeof createServiceClient>;

/** Свободните часове на екипа, без имена на консултанти. Хвърля, когато календарът не отговаря. */
export async function chasoveZaPartnyor(): Promise<string[]> {
  const kalendari = await publicCloserSlots(undefined, { all: true });
  // Нито един консултант значи, че базата не е отговорила, а не че часовете са свършили.
  if (!kalendari.length) throw new Error("няма нито един консултант с график");
  return obediniChasove(kalendari);
}

interface KlientZaSreshta {
  id: string;
  person: string;
  company: string | null;
  industry: string | null;
  phone: string | null;
  kak: Kak;
  sastoyanie: Sastoyanie;
  contact_id: string | null;
}
type Kontakt = { id: string; phone: string | null; email: string | null; stage: string | null; followup_status: string | null };

export interface ZapisanChas {
  /** „2027-01-05T14:00“, българско време */
  slot: string;
  meet: string | null;
}

export interface ZaSreshta {
  klient: KlientZaSreshta;
  kontakt: Kontakt;
  /** предстоящата среща на клиента; `moya` = записал я е този партньор */
  predstoyashta: (ZapisanChas & { moya: boolean }) | null;
}

const imeilNa = (v: string | null | undefined) => v?.trim().toLowerCase() || null;

async function predstoyashtaNa(sb: Sb, a: Pick<Afiliat, "id">, telefoni: (string | null)[], imeil: string | null): Promise<ZaSreshta["predstoyashta"]> {
  const { data, error } = await sb
    .from("bookings")
    .select("scheduled_at, meeting_url, attendee_phone, attendee_email, booked_by:raw_payload->booked_by")
    .in("status", [...LIVE_BOOKING_STATUSES])
    .gt("scheduled_at", new Date().toISOString())
    .order("scheduled_at", { ascending: true })
    .limit(1000);
  if (error) throw new Error(error.message);
  const klyuchove = new Set(telefoni.map((t) => phoneKey9(t)).filter(Boolean));
  type Red = { scheduled_at: string; meeting_url: string | null; attendee_phone: string | null; attendee_email: string | null; booked_by: { id?: string } | null };
  const s = ((data ?? []) as unknown as Red[]).find((b) => klyuchove.has(phoneKey9(b.attendee_phone) ?? "") || (!!imeil && imeilNa(b.attendee_email) === imeil));
  if (!s) return null;
  const moya = s.booked_by?.id === `afiliat:${a.id}`;
  // Линкът на среща, която не е записал той, не му се показва.
  return { slot: isoToSofiaLocal(s.scheduled_at), meet: moya ? s.meeting_url : null, moya };
}

/** Клиентът на този профил, ако може да му се запазва час. null = чужд, през линк или още неприет. Хвърля при грешка. */
export async function zaSreshta(a: Pick<Afiliat, "id">, klientId: string): Promise<ZaSreshta | null> {
  const sb = createServiceClient();
  const { data: kl, error } = await sb.from("afiliat_klienti").select("id, person, company, industry, phone, kak, sastoyanie, contact_id").eq("id", klientId).eq("afiliat_id", a.id).maybeSingle();
  if (error) throw new Error(error.message);
  const klient = kl as KlientZaSreshta | null;
  if (!klient || !eZaSreshta(klient)) return null;
  const { data: kn, error: knErr } = await sb.from("contacts").select("id, phone, email, stage, followup_status").eq("id", klient.contact_id as string).maybeSingle();
  if (knErr) throw new Error(knErr.message);
  const kontakt = kn as Kontakt | null;
  if (!kontakt) return null;
  return { klient, kontakt, predstoyashta: await predstoyashtaNa(sb, a, [kontakt.phone, klient.phone], imeilNa(kontakt.email)) };
}

export type SreshtaRezultat = { ok: true; chas: ZapisanChas; /** поканата тръгна на имейла на клиента */ pokana: boolean } | { ok: false; greshka: string };

const NE_MINA = "Срещата не се записа. Опитай пак след малко.";

/**
 * Записва час на клиента. Едно по едно за профил: две натискания наведнъж не правят две срещи.
 * `belezhka` са отговорите от скрипта за чат: влизат в срещата, за да ги прочете консултантът преди нея.
 */
export function zapishiSreshta(a: Afiliat, klientId: string, slot: string, imeil: string | null, belezhka: string | null = null): Promise<SreshtaRezultat> {
  return poRed(`afiliat-sreshta:${a.id}`, () => zapis(a, klientId, slot, imeilNa(imeil), belezhka)).catch((e: unknown) => {
    console.error("[afiliat] срещата:", e instanceof Error ? e.message : e);
    return { ok: false, greshka: NE_MINA };
  });
}

async function zapis(a: Afiliat, klientId: string, slot: string, imeil: string | null, belezhka: string | null): Promise<SreshtaRezultat> {
  const z = await zaSreshta(a, klientId);
  if (!z) return { ok: false, greshka: "На този клиент не можеш да запазиш час от профила си." };
  const { klient, kontakt } = z;
  const otkaz = otkazZaSreshta({ proben: a.test, stage: kontakt.stage, followup_status: kontakt.followup_status, predstoyashta: z.predstoyashta?.slot ?? null });
  if (otkaz) return { ok: false, greshka: otkaz };
  const telefon = kontakt.phone ?? klient.phone;
  if (!telefon) return { ok: false, greshka: "Клиентът няма телефон при нас. Пиши на Ивайло във Viber." };

  const sb = createServiceClient();
  const [broy, drug] = await Promise.all([
    // Броят се самите срещи, не следата в картона: нейният запис може да падне, а срещата да остане.
    sb
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("raw_payload->booked_by->>id", `afiliat:${a.id}`)
      .gte("created_at", new Date(Date.now() - 86_400_000).toISOString())
      .not("status", "in", "(cancelled,rejected)"),
    imeil ? sb.from("contacts").select("id").eq("email", imeil).neq("id", kontakt.id).limit(1) : Promise.resolve({ data: [], error: null }),
  ]);
  if (broy.error || drug.error) throw new Error((broy.error ?? drug.error)?.message);
  if (nadDnevniya(broy.count ?? 0)) return { ok: false, greshka: `За едно денонощие записваш до ${MAX_SRESHTI_NA_DEN} срещи. Продължи утре.` };
  // Срещата се закача за картон първо по имейл: чужд имейл би я сложил при друг човек. Затова се записва
  // без него и без покана. Партньорът вижда само готовото съобщение с линка: че имейлът е в CRM-а, не му се казва.
  const chuzhd = !!drug.data?.length;
  const zaKonsultanta = chuzhd ? `Имейлът ${imeil} е на друг картон в CRM-а` : null;

  const r = await bookWithCloser({
    contactId: kontakt.id,
    closerId: "",
    slot,
    name: klient.person,
    email: chuzhd ? null : imeil,
    phone: telefon,
    business: [klient.company, klient.industry].filter(Boolean).join(" · ") || null,
    note: [belezhka, zaKonsultanta].filter(Boolean).join(" · ") || null,
    zapisal: { vid: "afiliat", id: a.id, ime: a.full_name, grad: a.city },
  });
  if (!r.ok) return { ok: false, greshka: r.code === "server" ? NE_MINA : r.error };

  // Срещата вече е записана: каквото падне оттук нататък, не я отменя.
  const [{ error: akErr }, { error: stErr }] = await Promise.all([
    sb.from("contact_activities").insert({ contact_id: kontakt.id, activity_type: AFILIAT_AKTIVNOST, ...sreshtaAktivnost(a, { bookingId: r.bookingId, koga: r.when }) }),
    // Както при запис от сайта: човек със среща вече не е „нов“.
    sb.from("contacts").update({ stage: "discovery" }).eq("id", kontakt.id).in("stage", ["lead", "contacted"]),
  ]);
  if (akErr) console.error("[afiliat] следата за срещата", r.bookingId, akErr.message);
  if (stErr) console.error("[afiliat] етапът на картона:", stErr.message);
  return { ok: true, chas: { slot, meet: r.meetUrl }, pokana: !!r.pokana };
}

type NovSreshta = (Extract<SreshtaRezultat, { ok: true }> & { klientId: string }) | { ok: false; greshka: string; vid?: "dublikat"; /** човекът е записан, само часът не мина */ klientId?: string };

/**
 * Бързо записване по чат: нов човек и час наведнъж. Първо се гледа часът, за да не остане записан клиент
 * заради час, който току-що е зает; после „Запиши клиент“ по обичайния път и накрая срещата.
 */
export function zapishiSreshtaNov(a: Afiliat, k: { ime: string; telefon: string; phoneKey: string; firma: string | null }, slot: string, imeil: string | null, belezhka: string | null = null): Promise<NovSreshta> {
  return poRed(`afiliat-nov-chas:${a.id}`, async (): Promise<NovSreshta> => {
    // Пробният профил не прави картон, за който после няма да може да се запази час.
    const otkaz = otkazZaSreshta({ proben: a.test, stage: null, followup_status: null, predstoyashta: null });
    if (otkaz) return { ok: false, greshka: otkaz };
    if (!(await chasoveZaPartnyor()).includes(slot)) return { ok: false, greshka: "Този час току-що беше зает. Избери друг." };
    const z = await zapishiKlient(a, { ...k, grad: null, deynost: null, belezhka: belezhka ? `Записан час по чат. ${belezhka}` : "Записан час по чат.", govoriliNa: dnesSofia(), sledvaChas: true });
    if (!z.ok) return { ok: false, greshka: z.greshka };
    if (z.sastoyanie === "dublikat") return { ok: false, vid: "dublikat", greshka: "Този човек вече е при нас. Ивайло ще прегледа и ще ти пише." };
    // Мине ли часът, екипът научава от известието за срещата. Не мине ли, получава „звънни му“, за да не изпадне човекът.
    if (!z.id) await z.izvesti?.();
    if (!z.id) return { ok: false, greshka: "Човекът е записан, но часът не мина. Обади ни се и ще го запишем." };
    const r = await zapishiSreshta(a, z.id, slot, imeil, belezhka);
    if (!r.ok) await z.izvesti?.();
    return r.ok ? { ...r, klientId: z.id } : { ok: false, greshka: `Клиентът е записан, остава часът. ${r.greshka}`, klientId: z.id };
  }).catch((e: unknown): NovSreshta => {
    console.error("[afiliat] бързото записване:", e instanceof Error ? e.message : e);
    return { ok: false, greshka: NE_MINA };
  });
}
