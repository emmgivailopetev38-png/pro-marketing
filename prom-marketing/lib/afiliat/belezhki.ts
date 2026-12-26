import "server-only";
import { AFILIAT_AKTIVNOST } from "@/lib/leads/afiliat";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import type { Afiliat } from "./baza";
import { MAX_BELEZHKI_NA_DEN, MAX_BELEZHKI_NA_KLIENT, belezhkaAktivnost, belezhkaGreshka } from "./rules";
import { tgBelezhka } from "./saobshtenia";
import { broiPoBelezhka, gotoviZaZakachane, snimkiPoBelezhka, zakachiSnimki, type Snimka } from "./snimki";

/* „📝 Бележки за бизнеса“ (26.12.2026): афилиейтът допълва какво знае за фирмата на свой клиент,
   по всяко време. Бележката се пази при нас и влиза в историята на картона, за да я види
   търговецът преди обаждането. При „дубликат“ чака „Признай“ и тогава влиза в картона.
   Към бележката може да има снимки и скрийншоти (lib/afiliat/snimki.ts). */

type Sb = ReturnType<typeof createServiceClient>;
type Koi = Pick<Afiliat, "id" | "full_name" | "city" | "phone">;

export interface Belezhka {
  id: string;
  klient_id: string;
  tekst: string;
  v_kartona: boolean;
  created_at: string;
  /** снимките и скрийншотите към бележката, с подписан линк за гледане */
  snimki: Snimka[];
}

type Red = Omit<Belezhka, "snimki">;

/** chaka = клиентът чака „Признай“; izgubeniSnimki = пратени с бележката, но незакачени. */
export type BelezhkaRezultat = { ok: true; vKartona: boolean; chaka: boolean; izgubeniSnimki: number } | { ok: false; greshka: string };

const NE_MINA = "Бележката не се записа. Опитай пак след малко.";
const COLS = "id, klient_id, tekst, v_kartona, created_at";

/**
 * Бележките по клиент, старите първи: на един афилиейт (id) или на всички (null, за админа).
 * Никога не хвърля: без тях клиентите и парите пак се виждат.
 */
export async function belezhkiPoKlient(afiliatId: string | null): Promise<Map<string, Belezhka[]>> {
  const out = new Map<string, Belezhka[]>();
  try {
    const sb = createServiceClient();
    const r = await allRows<Red>((from, to) => {
      const q = sb.from("afiliat_belezhki").select(COLS);
      return (afiliatId ? q.eq("afiliat_id", afiliatId) : q).order("created_at", { ascending: true }).order("id").range(from, to) as unknown as PromiseLike<{ data: Red[] | null; error: { message: string } | null }>;
    });
    if (r.error) console.error("[afiliat] бележките:", r.error);
    const snimki = await snimkiPoBelezhka(sb, r.rows.map((b) => b.id));
    for (const b of r.rows) out.set(b.klient_id, [...(out.get(b.klient_id) ?? []), { ...b, snimki: snimki.get(b.id) ?? [] }]);
  } catch (e) {
    console.error("[afiliat] бележките:", e instanceof Error ? e.message : e);
  }
  return out;
}

/**
 * Записва бележките в историята на картона. Връща колко са минали.
 * Първо я отбелязва като стигнала (само ако още не е): при две заявки наведнъж в картона влиза веднъж.
 * Падне ли записът в картона, отметката се връща и бележката тръгва при следващия опит.
 */
export async function belezhkiKamKartona(sb: Sb, a: Koi, contactId: string, belezhki: readonly { id: string; tekst: string; created_at: string; snimki?: number }[]): Promise<number> {
  let minali = 0;
  for (const b of belezhki) {
    const { data: vzeta, error: vzErr } = await sb.from("afiliat_belezhki").update({ v_kartona: true }).eq("id", b.id).eq("v_kartona", false).select("id");
    if (vzErr) {
      console.error("[afiliat] отметката на бележката:", vzErr.message);
      continue;
    }
    if (!vzeta?.length) continue;
    const { error } = await sb.from("contact_activities").insert({ contact_id: contactId, activity_type: AFILIAT_AKTIVNOST, ...belezhkaAktivnost(a, b) });
    if (error) {
      console.error("[afiliat] бележката към картона:", error.message);
      const { error: vrErr } = await sb.from("afiliat_belezhki").update({ v_kartona: false }).eq("id", b.id);
      if (vrErr) console.error("[afiliat] бележка", b.id, "е отбелязана, но не е в картона:", vrErr.message);
      continue;
    }
    minali++;
  }
  return minali;
}

/**
 * Чакащите бележки на клиента влизат в картона му: при „Признай“ в админа и при всяка нова
 * бележка към приет клиент (така тръгва и бележка, чийто запис в картона е паднал преди).
 * Никога не хвърля.
 */
export async function chakashtiKamKartona(sb: Sb, a: Koi, klientId: string, contactId: string): Promise<void> {
  try {
    const { data, error } = await sb.from("afiliat_belezhki").select(COLS).eq("klient_id", klientId).eq("v_kartona", false).order("created_at", { ascending: true }).limit(MAX_BELEZHKI_NA_KLIENT);
    if (error) throw new Error(error.message);
    const redove = (data ?? []) as Red[];
    const broi = await broiPoBelezhka(sb, redove.map((b) => b.id));
    await belezhkiKamKartona(sb, a, contactId, redove.map((b) => ({ ...b, snimki: broi.get(b.id) ?? 0 })));
  } catch (e) {
    console.error("[afiliat] чакащите бележки:", e instanceof Error ? e.message : e);
  }
}

/** Нова бележка за клиент на влезлия афилиейт, със или без снимки. Чужд клиент не се пипа. */
export async function dobaviBelezhka(a: Afiliat, klientId: string, tekst: string, snimkiIds: readonly string[] = []): Promise<BelezhkaRezultat> {
  const sb = createServiceClient();
  const { data: kl, error: klErr } = await sb.from("afiliat_klienti").select("id, contact_id, sastoyanie, person, company").eq("id", klientId).eq("afiliat_id", a.id).maybeSingle();
  if (klErr) {
    console.error("[afiliat] клиентът за бележката:", klErr.message);
    return { ok: false, greshka: NE_MINA };
  }
  const k = kl as { id: string; contact_id: string | null; sastoyanie: string; person: string; company: string | null } | null;
  if (!k) return { ok: false, greshka: "Този клиент не е в профила ти." };

  const [dnes, zaKlienta, posledna] = await Promise.all([
    sb.from("afiliat_belezhki").select("id", { count: "exact", head: true }).eq("afiliat_id", a.id).gte("created_at", new Date(Date.now() - 86_400_000).toISOString()),
    sb.from("afiliat_belezhki").select("id", { count: "exact", head: true }).eq("klient_id", k.id),
    sb.from("afiliat_belezhki").select("tekst, v_kartona, created_at").eq("klient_id", k.id).order("created_at", { ascending: false }).limit(1),
  ]);
  if (dnes.error || zaKlienta.error || posledna.error) {
    console.error("[afiliat] проверката на бележката:", (dnes.error ?? zaKlienta.error ?? posledna.error)?.message);
    return { ok: false, greshka: NE_MINA };
  }
  const snimki = await gotoviZaZakachane(sb, a.id, k.id, snimkiIds);
  // Пратени са снимки, но нито една не е стигнала: без текст няма какво да се запише.
  const g = belezhkaGreshka(tekst, snimki.length);
  if (g) return { ok: false, greshka: snimkiIds.length ? "Снимките не стигнаха до нас. Качи ги пак." : g };
  // Двойно натискане: същият текст преди миг вече е записан (снимките вече са закачени към него).
  const p = (posledna.data?.[0] ?? null) as { tekst: string; v_kartona: boolean; created_at: string } | null;
  if (p && p.tekst === tekst && snimki.length === 0 && Date.now() - Date.parse(p.created_at) < 2 * 60_000) return { ok: true, vKartona: p.v_kartona, chaka: !(k.sastoyanie === "priet" && !!k.contact_id), izgubeniSnimki: 0 };
  if ((dnes.count ?? 0) >= MAX_BELEZHKI_NA_DEN) return { ok: false, greshka: `Днес стигна ${MAX_BELEZHKI_NA_DEN} бележки. Продължи утре.` };
  if ((zaKlienta.count ?? 0) >= MAX_BELEZHKI_NA_KLIENT) return { ok: false, greshka: `За този клиент вече има ${MAX_BELEZHKI_NA_KLIENT} бележки. Новото го пиши на Ивайло във Viber.` };

  const { data: nova, error } = await sb.from("afiliat_belezhki").insert({ klient_id: k.id, afiliat_id: a.id, tekst }).select("id, created_at").single();
  if (error || !nova) {
    console.error("[afiliat] бележката:", error?.message);
    return { ok: false, greshka: NE_MINA };
  }
  const b = nova as { id: string; created_at: string };
  const zakacheni = await zakachiSnimki(sb, b.id, snimki);

  const priet = k.sastoyanie === "priet" && !!k.contact_id;
  let vKartona = false;
  if (priet) {
    // Заедно с новата тръгват и по-старите, които още не са в картона.
    await chakashtiKamKartona(sb, a, k.id, k.contact_id as string);
    const { data: sega } = await sb.from("afiliat_belezhki").select("v_kartona").eq("id", b.id).maybeSingle();
    vKartona = (sega as { v_kartona: boolean } | null)?.v_kartona === true;
  }
  await tgBelezhka(a, { ime: k.person, firma: k.company, tekst, contactId: k.contact_id, chaka: !priet, belezhkaId: b.id, snimki: zakacheni });
  return { ok: true, vKartona, chaka: !priet, izgubeniSnimki: Math.max(0, snimkiIds.length - zakacheni) };
}
