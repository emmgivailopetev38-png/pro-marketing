import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { logGreshki } from "@/lib/supabase/log-greshki";
import { createServiceClient } from "@/lib/supabase/service";
import { meetingFacts } from "@/lib/team/liidove-rules";
import { phoneKey9 } from "@/lib/team/manager-rules";
import { belezhkiPoKlient, type Belezhka } from "./belezhki";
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
}

export interface Pregled {
  klienti: KlientPalen[];
  dvizhenia: DvizhenieRed[];
  smetka: Smetka;
  vPregovori: number;
}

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

/** Прегледът на един афилиейт (id) или на всички (null, за админа). */
export async function zarediPregled(afiliatId: string | null): Promise<Map<string, Pregled>> {
  const sb = createServiceClient();
  const [kl, dv, belezhki] = await Promise.all([
    allRows<KlientRed>((from, to) => {
      const q = sb.from("afiliat_klienti").select("id, afiliat_id, contact_id, link_id, kak, person, company, phone, city, industry, belezhka, govorili_na, sastoyanie, zakrila_do, baza_eur, procent, created_at");
      return (afiliatId ? q.eq("afiliat_id", afiliatId) : q).order("created_at", { ascending: false }).order("id").range(from, to) as unknown as PromiseLike<{ data: KlientRed[] | null; error: { message: string } | null }>;
    }),
    allRows<DvizhenieRed>((from, to) => {
      const q = sb.from("afiliat_dvizhenia").select("id, afiliat_id, vid, suma_eur, belezhka, na_data");
      return (afiliatId ? q.eq("afiliat_id", afiliatId) : q).order("na_data", { ascending: false }).order("id").range(from, to) as unknown as PromiseLike<{ data: DvizhenieRed[] | null; error: { message: string } | null }>;
    }),
    belezhkiPoKlient(afiliatId),
  ]);
  if (kl.error || dv.error) throw new Error(kl.error ?? dv.error ?? "afiliat");

  const ids = [...new Set(kl.rows.map((k) => k.contact_id).filter((x): x is string => !!x))];
  const nayStar = kl.rows.at(-1)?.created_at ?? null;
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
  for (const k of kl.rows) poAfiliat.set(k.afiliat_id, [...(poAfiliat.get(k.afiliat_id) ?? []), k]);
  const dvPo = new Map<string, DvizhenieRed[]>();
  for (const d of dv.rows) dvPo.set(d.afiliat_id, [...(dvPo.get(d.afiliat_id) ?? []), { ...d, suma_eur: Number(d.suma_eur) }]);

  const out = new Map<string, Pregled>();
  for (const id of new Set([...poAfiliat.keys(), ...dvPo.keys()])) {
    const redove = (poAfiliat.get(id) ?? []).map((k) => {
      const c = k.contact_id ? poId.get(k.contact_id) : undefined;
      const imeil = c?.email?.trim().toLowerCase();
      const sr = new Set([...(poKlyuch.get(phoneKey9(c?.phone ?? k.phone) ?? "") ?? []), ...((imeil && poKlyuch.get(imeil)) || [])]);
      const f = meetingFacts([...sr], now);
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
      };
    });
    const kom = komisioni(redove);
    const dvizhenia = dvPo.get(id) ?? [];
    out.set(id, {
      klienti: redove.map((r) => ({ ...r, komisiona: kom.get(r.id) ?? null, belezhki: belezhki.get(r.id) ?? [] })),
      dvizhenia,
      smetka: smetkaNa(kom.values(), dvizhenia),
      vPregovori: redove.filter((r) => r.status === "oferta").length,
    });
  }
  return out;
}

export const PRAZEN: Pregled = { klienti: [], dvizhenia: [], smetka: { nachisleno: 0, izplateno: 0, zaIzplashtane: 0, utochnyavat: 0 }, vPregovori: 0 };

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
