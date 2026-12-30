import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { logGreshki } from "@/lib/supabase/log-greshki";
import { createServiceClient } from "@/lib/supabase/service";
import { meetingFacts } from "@/lib/team/liidove-rules";
import { phoneKey9 } from "@/lib/team/manager-rules";
import { belezhkiPoKlient, type Belezhka } from "./belezhki";
import { broikiNa, otEkipa, type BroikiChovek, type Podchinen } from "./ekip-rules";
import { komisioni, smetkaNa, statusNa, statusTekst, vidimiDanni, type Dvizhenie, type Kak, type Komisiona, type Sastoyanie, type Smetka, type StatusVid } from "./rules";

/* Статусът и парите се четат на живо от картона: нищо не се преписва и не остарява. */

export interface KlientRed {
  id: string;
  afiliat_id: string;
  contact_id: string | null;
  link_id: string | null;
  kak: Kak;
  person: string;
  company: string | null;
  phone: string | null;
  city: string | null;
  industry: string | null;
  belezhka: string | null;
  govorili_na: string | null;
  sastoyanie: Sastoyanie;
  zakrila_do: string | null;
  baza_eur: number | null;
  procent: number | null;
  created_at: string;
}

export interface DvizhenieRed extends Dvizhenie {
  id: string;
  afiliat_id: string;
  belezhka: string | null;
  na_data: string;
}

export interface KlientPalen extends KlientRed {
  deal_value_eur: number | null;
  status: StatusVid;
  statusTekst: string;
  komisiona: Komisiona | null;
  /** бележките за бизнеса, които афилиейтът е добавил след записа; старите първи */
  belezhki: Belezhka[];
  /** има ли жива (неотменена) среща след записа му */
  imaSreshta: boolean;
}

export interface Pregled {
  klienti: KlientPalen[];
  dvizhenia: DvizhenieRed[];
  smetka: Smetka;
  vPregovori: number;
  /** хората директно под него, само с бройки */
  ekip: BroikiChovek[];
}

type Vrazka = Podchinen & { procent_ekip: number | null };
type Kontakt = { id: string; phone: string | null; email: string | null; stage: string | null; followup_status: string | null; deal_value_eur: number | null };
type Sreshta = { status: string; scheduled_at: string; attendee_phone: string | null; attendee_email: string | null };

const chislo = (v: unknown): number | null => (v == null || !Number.isFinite(Number(v)) ? null : Number(v));

async function naParcheta<T>(ids: string[], f: (chast: string[]) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const chasti: string[][] = [];
  for (let i = 0; i < ids.length; i += 100) chasti.push(ids.slice(i, i + 100));
  const r = await Promise.all(chasti.map(f));
  for (const x of r) if (x.error) throw new Error(x.error.message);
  return r.flatMap((x) => (x.data ?? []) as T[]);
}

/** Редовете на тези афилиейти на части (дълъг списък id-та не се събира в адреса); null = всички. */
async function klientiNa(ids: string[] | null): Promise<KlientRed[]> {
  const sb = createServiceClient();
  const chasti: (string[] | null)[] = [];
  if (ids) for (let i = 0; i < ids.length; i += 100) chasti.push(ids.slice(i, i + 100));
  else chasti.push(null);
  const r = await Promise.all(
    chasti.map((c) =>
      allRows<KlientRed>((from, to) => {
        const q = sb.from("afiliat_klienti").select("id, afiliat_id, contact_id, link_id, kak, person, company, phone, city, industry, belezhka, govorili_na, sastoyanie, zakrila_do, baza_eur, procent, created_at");
        return (c ? q.in("afiliat_id", c) : q).order("created_at", { ascending: false }).order("id").range(from, to) as unknown as PromiseLike<{ data: KlientRed[] | null; error: { message: string } | null }>;
      })
    )
  );
  for (const x of r) if (x.error) throw new Error(x.error);
  return r.flatMap((x) => x.rows);
}

/** Самият профил и хората директно под него (или всички профили). */
async function vrazkiNa(afiliatId: string | null): Promise<Vrazka[]> {
  const sb = createServiceClient();
  const r = await allRows<Vrazka>((from, to) => {
    const q = sb.from("afiliati").select("id, nadreden_id, nadreden_ot, procent_ekip, test");
    return (afiliatId ? q.or(`id.eq.${afiliatId},nadreden_id.eq.${afiliatId}`) : q).order("id").range(from, to) as unknown as PromiseLike<{ data: Vrazka[] | null; error: { message: string } | null }>;
  });
  if (r.error) throw new Error(r.error);
  return r.rows;
}

/**
 * Прегледът на един афилиейт (id) или на всички (null, за админа). Редовете на хората под него се
 * четат за бройките и за процента от екипа, но клиентите им не излизат оттук.
 */
export async function zarediPregled(afiliatId: string | null): Promise<Map<string, Pregled>> {
  const sb = createServiceClient();
  const vrazki = await vrazkiNa(afiliatId);
  const [kl, dv, belezhki] = await Promise.all([
    klientiNa(afiliatId ? [...new Set([afiliatId, ...vrazki.map((v) => v.id)])] : null),
    allRows<DvizhenieRed>((from, to) => {
      const q = sb.from("afiliat_dvizhenia").select("id, afiliat_id, vid, suma_eur, belezhka, na_data");
      return (afiliatId ? q.eq("afiliat_id", afiliatId) : q).order("na_data", { ascending: false }).order("id").range(from, to) as unknown as PromiseLike<{ data: DvizhenieRed[] | null; error: { message: string } | null }>;
    }),
    belezhkiPoKlient(afiliatId),
  ]);
  if (dv.error) throw new Error(dv.error);

  const ids = [...new Set(kl.map((k) => k.contact_id).filter((x): x is string => !!x))];
  const nayStar = kl.reduce<string | null>((s, k) => (s == null || k.created_at < s ? k.created_at : s), null);
  const [kontakti, spechelvania, sreshti] = await Promise.all([
    naParcheta<Kontakt>(ids, (c) => sb.from("contacts").select("id, phone, email, stage, followup_status, deal_value_eur").in("id", c)),
    naParcheta<{ contact_id: string; occurred_at: string }>(ids, (c) =>
      sb.from("contact_activities").select("contact_id, occurred_at").eq("activity_type", "stage_change").eq("metadata->>to", "won").in("contact_id", c)
    ),
    ids.length && nayStar
      ? allRows<Sreshta>((from, to) =>
          sb.from("bookings").select("status, scheduled_at, attendee_phone, attendee_email").gte("scheduled_at", nayStar).order("scheduled_at").order("id").range(from, to)
        ).then((r) => {
          logGreshki("afiliat", { срещи: r });
          return r.rows;
        })
      : Promise.resolve([] as Sreshta[]),
  ]);

  const poId = new Map(kontakti.map((k) => [k.id, k]));
  const won = new Map<string, string>();
  // Първото спечелване дава номера на сделката: повторно отбелязване не я мести.
  for (const s of spechelvania) if (!won.has(s.contact_id) || s.occurred_at < won.get(s.contact_id)!) won.set(s.contact_id, s.occurred_at);
  const poKlyuch = new Map<string, Sreshta[]>();
  for (const s of sreshti) {
    for (const k of new Set([phoneKey9(s.attendee_phone), s.attendee_email?.trim().toLowerCase()])) {
      if (k) poKlyuch.set(k, [...(poKlyuch.get(k) ?? []), s]);
    }
  }

  const now = new Date();
  const poAfiliat = new Map<string, KlientRed[]>();
  for (const k of kl) poAfiliat.set(k.afiliat_id, [...(poAfiliat.get(k.afiliat_id) ?? []), k]);
  const dvPo = new Map<string, DvizhenieRed[]>();
  for (const d of dv.rows) dvPo.set(d.afiliat_id, [...(dvPo.get(d.afiliat_id) ?? []), { ...d, suma_eur: Number(d.suma_eur) }]);

  const gotovi = new Map<string, KlientPalen[]>();
  for (const id of poAfiliat.keys()) {
    const redove = (poAfiliat.get(id) ?? []).map((k) => {
      const c = k.contact_id ? poId.get(k.contact_id) : undefined;
      const imeil = c?.email?.trim().toLowerCase();
      const sr = new Set([...(poKlyuch.get(phoneKey9(c?.phone ?? k.phone) ?? "") ?? []), ...((imeil && poKlyuch.get(imeil)) || [])]);
      const f = meetingFacts([...sr], now);
      const sled = meetingFacts([...sr].filter((s) => Date.parse(s.scheduled_at) >= Date.parse(k.created_at)), now);
      const status = statusNa({ sastoyanie: k.sastoyanie, stage: c?.stage ?? null, followup_status: c?.followup_status ?? null, predstoyashta: f.upcoming?.scheduled_at ?? null, minala: f.held > 0 });
      return {
        ...k,
        baza_eur: chislo(k.baza_eur),
        procent: chislo(k.procent),
        deal_value_eur: chislo(c?.deal_value_eur),
        stage: c?.stage ?? null,
        spechelen_na: (k.contact_id && won.get(k.contact_id)) || k.created_at,
        status,
        statusTekst: statusTekst(status, f.upcoming?.scheduled_at),
        imaSreshta: !!(sled.upcoming || sled.last),
      };
    });
    const kom = komisioni(redove);
    gotovi.set(id, redove.map((r) => ({ ...r, komisiona: kom.get(r.id) ?? null, belezhki: belezhki.get(r.id) ?? [] })));
  }

  const out = new Map<string, Pregled>();
  const nadredeni = vrazki.map((v) => v.nadreden_id).filter((x): x is string => !!x);
  // За един профил излиза само той: клиентите на хората му не бива да стигат до екрана му.
  for (const id of afiliatId ? [afiliatId] : new Set([...gotovi.keys(), ...dvPo.keys(), ...nadredeni])) {
    const klienti = gotovi.get(id) ?? [];
    const dvizhenia = dvPo.get(id) ?? [];
    const kom = klienti.map((k) => k.komisiona).filter((k): k is Komisiona => !!k);
    out.set(id, {
      klienti,
      dvizhenia,
      smetka: smetkaNa(kom, dvizhenia, otEkipa(id, chislo(vrazki.find((v) => v.id === id)?.procent_ekip), vrazki, gotovi)),
      vPregovori: klienti.filter((r) => r.status === "oferta").length,
      ekip: vrazki.filter((v) => v.nadreden_id === id).map((v) => broikiNa(v.id, gotovi.get(v.id) ?? [])),
    });
  }
  return out;
}

export const PRAZEN: Pregled = { klienti: [], dvizhenia: [], smetka: { nachisleno: 0, izplateno: 0, zaIzplashtane: 0, utochnyavat: 0, otEkipa: 0 }, vPregovori: 0, ekip: [] };

/** Това, което афилиейтът вижда за един клиент. Нищо друго не стига до екрана му. */
export function zaEkrana(k: KlientPalen) {
  return {
    id: k.id,
    kak: k.kak,
    link_id: k.link_id,
    ...vidimiDanni(k),
    data: k.created_at,
    zakrila_do: k.sastoyanie === "priet" ? k.zakrila_do : null,
    status: k.status,
    statusTekst: k.statusTekst,
    komisiona: k.komisiona,
    // Писал ги е самият афилиейт, затова ги вижда и при клиент, дошъл през линк.
    belezhki: k.belezhki.map((b) => ({ id: b.id, tekst: b.tekst, data: b.created_at, vKartona: b.v_kartona, snimki: b.snimki.map((s) => ({ id: s.id, url: s.url })) })),
  };
}
