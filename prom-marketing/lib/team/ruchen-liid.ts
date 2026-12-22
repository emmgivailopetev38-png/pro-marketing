import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { bezAvtomatiki } from "@/lib/leads/afiliat";
import { RUCHEN_IZVOR, eRuchenLiid, otkadeLabel } from "@/lib/leads/ruchen";
import { listActiveMembers, listMembers } from "./repository";
import { routeNewLead } from "./routing";
import { notifyTeamNewLead } from "./notify";
import { PROSPECT_STATUS_LABEL, phoneKey as prospectPhoneKey, type ProspectStatus } from "./prospects-rules";
import {
  aktivnostDobaven,
  belezhkaKamStar,
  belezhkaNaKartona,
  belezhkaZaStuden,
  etapDumi,
  kandidatiZaLiid,
  nameriDublikat,
  poletaZaChovek,
  priKogo,
  uvedomiChoveka,
  type Dublikat,
  type Kandidat,
  type NovLiidDanni,
  type Reshenie,
} from "./ruchen-liid-rules";
import { fmtSofia } from "./time";
import type { TeamMember } from "./types";

/**
 * „➕ Нов лийд“ на ръка (11.12.2026) — четенето и записът. Правилата (форма, дубликат,
 * чий е, текстовете) са в ruchen-liid-rules.ts; кои автоматики го подминават — lib/leads/ruchen.ts.
 *
 * Картонът се ражда по същия път като останалите (upsertContactAndLog): stage „lead“,
 * source „ekip_ruchno“, source_ref = откъде е. Без писма, без Ели, без Meta (CAPI).
 */

type Sb = ReturnType<typeof createServiceClient>;

export interface Aktyor {
  name: string;
  slug: string;
  /** null = Ивайло */
  memberId: string | null;
}

/** Вписан на ръка (от екипа или от афилиейт) ли е картонът — за местата, където имаме само id (Cal.com уебхукът). При грешка — не. */
export async function eRuchenKontakt(sb: Sb, contactId: string | null | undefined): Promise<boolean> {
  if (!contactId) return false;
  try {
    const { data } = await sb.from("contacts").select("source").eq("id", contactId).maybeSingle();
    return bezAvtomatiki((data as { source?: string | null } | null)?.source);
  } catch {
    return false;
  }
}

/** Хората, на които може да се даде ръчен лийд (за избора на Ивайло и мениджъра). */
export async function zarediKandidati(): Promise<Kandidat[]> {
  return kandidatiZaLiid(await listActiveMembers().catch(() => [] as TeamMember[]));
}

type KontaktRed = {
  id: string;
  full_name: string | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  stage: string | null;
  owner_id: string | null;
  routed_to: string | null;
};

export type NameremDublikat = Dublikat & { telefon: string | null };

/**
 * Вече в CRM-а ли е (по последните 9 цифри или имейла — както sreshta-kontakt.ts), иначе
 * в студените обаждания (prospects.phone_key / email). Чете всички картони — PostgREST
 * реже на 1000 тихо, затова allRows. При грешка в четенето хвърля: по-добре „опитай пак“,
 * отколкото дубликат.
 */
export async function nameriVBazata(sb: Sb, tarsen: { telefon: string; imeil: string | null }): Promise<NameremDublikat | null> {
  const [kontakti, chlenove] = await Promise.all([
    allRows<KontaktRed>((from, to) =>
      sb
        .from("contacts")
        .select("id, full_name, company, phone, email, stage, owner_id, routed_to")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    listMembers().catch(() => [] as TeamMember[]),
  ]);
  if (kontakti.error) throw new Error(kontakti.error);
  const ime = new Map(chlenove.map((m) => [m.id, m.full_name]));

  const k = nameriDublikat(kontakti.rows, tarsen);
  if (k) {
    return {
      vid: "kontakt",
      id: k.id,
      ime: (k.full_name ?? "").trim() || (k.company ?? "").trim() || k.phone || "без име",
      pri: priKogo(k.owner_id ? ime.get(k.owner_id) : null, k.routed_to ? ime.get(k.routed_to) : null),
      etap: etapDumi(k.stage),
      telefon: k.phone,
    };
  }

  const pk = prospectPhoneKey(tarsen.telefon);
  const tarsi = async (kolona: "phone_key" | "email", stoinost: string) => {
    const { data, error } = await sb
      .from("prospects")
      .select("id, company, phone, status, assigned_to")
      .eq(kolona, stoinost)
      .order("created_at", { ascending: true })
      .limit(1);
    // Без таблицата (стара база) — няма студени, не е грешка.
    if (error) return null;
    return ((data ?? []) as Array<{ id: string; company: string; phone: string | null; status: string; assigned_to: string | null }>)[0] ?? null;
  };
  const p = (pk ? await tarsi("phone_key", pk) : null) ?? (tarsen.imeil ? await tarsi("email", tarsen.imeil) : null);
  if (!p) return null;
  return {
    vid: "studen",
    id: p.id,
    ime: p.company,
    pri: (p.assigned_to && ime.get(p.assigned_to)) || "никого (свободна)",
    etap: PROSPECT_STATUS_LABEL[p.status as ProspectStatus] ?? p.status,
    telefon: p.phone,
  };
}

export type SazdavaneRezultat =
  | { ok: true; contactId: string; pri: string | null; poRotacia: boolean }
  | { ok: false; greshka: string }
  | { ok: false; dublikat: NameremDublikat };

/**
 * Записва новия лийд: картон (същият път като другите), бележка, чий е, активността
 * „➕ Добавен на ръка от …“ и (ако е даден на друг човек) писмото „нов човек за звънене“.
 * Дубликатът се проверява ПРЕДИ това от викащия; тук се пази само от надбягване —
 * ако междувременно някой е записал същия човек, картонът му не се пипа.
 */
export async function sazdaiRuchenLiid(args: { danni: NovLiidDanni; reshenie: Exclude<Reshenie, { vid: "greshka" }>; aktyor: Aktyor }): Promise<SazdavaneRezultat> {
  const { danni, reshenie, aktyor } = args;
  const sb = createServiceClient();
  const t0 = Date.now();

  const c = await upsertContactAndLog({
    full_name: danni.ime,
    email: danni.imeil,
    phone: danni.telefon,
    company: danni.firma,
    source: RUCHEN_IZVOR,
    source_ref: danni.otkade,
    initial_stage: "lead",
  });
  if (!c.contact_id) return { ok: false, greshka: "Записът не мина. Опитай пак след малко." };
  const contactId = c.contact_id;

  // Надбягване: upsertContactAndLog е залепил за вече съществуващ картон → не е нашият нов.
  const { data: rodeno } = await sb.from("contacts").select("source, created_at, routed_to, owner_id").eq("id", contactId).maybeSingle();
  const r = rodeno as { source: string; created_at: string; routed_to: string | null; owner_id: string | null } | null;
  const nov = !!r && eRuchenLiid(r.source) && !r.routed_to && !r.owner_id && Date.parse(r.created_at) >= t0 - 10_000;
  if (!nov) {
    const d = await nameriVBazata(sb, { telefon: danni.telefon, imeil: danni.imeil }).catch(() => null);
    return d ? { ok: false, dublikat: d } : { ok: false, greshka: "Този човек вече е в CRM-а — потърси го по телефона." };
  }

  // Бележката стои на картата в опашката; чий е — routed_to (опашка) / owner_id (води го клоузър).
  const patch: Record<string, unknown> = { notes: belezhkaNaKartona({ aktyor: aktyor.name, danni }) };
  let pri: string | null = null;
  let priId: string | null = null;
  let kandidat: Kandidat | null = null;
  if (reshenie.vid === "chovek") {
    kandidat = reshenie.kandidat;
    Object.assign(patch, poletaZaChovek(kandidat));
    pri = kandidat.ime;
    priId = kandidat.id;
  }
  const { error: upErr } = await sb.from("contacts").update(patch).eq("id", contactId);
  if (upErr) console.error("[ruchen-liid] картонът:", upErr.message);

  if (reshenie.vid === "rotacia") {
    // Същата ротация като за новите от рекламата, без 50/50 с Ивайло (това не е реклама).
    const next = await routeNewLead(contactId, { split: false });
    if (next) {
      pri = next.full_name;
      priId = next.id;
      kandidat = { id: next.id, ime: next.full_name, rolya: next.role, vOpashka: true };
    }
  }

  const akt = aktivnostDobaven({
    aktyor: aktyor.name,
    aktyorId: aktyor.memberId,
    aktyorSlug: aktyor.slug,
    danni,
    pri,
    priId,
    poRotacia: reshenie.vid === "rotacia",
  });
  const { error: actErr } = await sb.from("contact_activities").insert({
    contact_id: contactId,
    activity_type: akt.activity_type,
    title: akt.title,
    body: akt.body,
    metadata: akt.metadata,
    occurred_at: new Date().toISOString(),
    created_by: aktyor.name,
  });
  if (actErr) console.error("[ruchen-liid] активността:", actErr.message);

  // Писмо до човека, при когото отиде — само ако не е този, който го добави.
  if (uvedomiChoveka(kandidat, aktyor.memberId)) {
    await notifyTeamNewLead({
      contactId,
      fullName: danni.ime,
      email: danni.imeil,
      phone: danni.telefon,
      sourceLabel: `➕ на ръка от ${aktyor.name} · ${otkadeLabel(danni.otkade) ?? danni.otkade}`,
      podzaglavie: `${aktyor.name} го добави на ръка и го даде на теб. Звънни му днес.`,
      produkt: danni.produkt,
      extra: [
        { label: "Фирма / бизнес", value: danni.firma },
        { label: "Бележка", value: danni.belezhka },
      ],
    }).catch(() => {});
  }

  return { ok: true, contactId, pri, poRotacia: reshenie.vid === "rotacia" };
}

/**
 * „📝 Добави бележката към него“ — при дубликат. Картон → бележка в историята му
 * (като „Само бележка“ от картата); студена фирма → най-отгоре в бележката ѝ.
 */
export async function dobaviBelezhka(args: {
  dublikat: Pick<Dublikat, "vid" | "id">;
  aktyor: Aktyor;
  otkade: string | null;
  belezhka: string | null;
}): Promise<{ ok: true } | { ok: false; greshka: string }> {
  const sb = createServiceClient();
  const { dublikat, aktyor } = args;
  if (dublikat.vid === "kontakt") {
    const red = belezhkaKamStar({ aktyor: aktyor.name, aktyorId: aktyor.memberId, aktyorSlug: aktyor.slug, otkade: args.otkade, belezhka: args.belezhka });
    if (!red) return { ok: false, greshka: "Напиши бележката (или избери откъде е) — иначе няма какво да добавя." };
    const { error } = await sb.from("contact_activities").insert({
      contact_id: dublikat.id,
      activity_type: red.activity_type,
      title: red.title,
      body: red.body,
      metadata: red.metadata,
      occurred_at: new Date().toISOString(),
      created_by: aktyor.name,
    });
    return error ? { ok: false, greshka: "Бележката не се записа. Опитай пак." } : { ok: true };
  }
  const { data } = await sb.from("prospects").select("last_note").eq("id", dublikat.id).maybeSingle();
  const nova = belezhkaZaStuden({
    staro: (data as { last_note?: string | null } | null)?.last_note,
    aktyor: aktyor.name,
    koga: fmtSofia(new Date().toISOString()),
    otkade: args.otkade,
    belezhka: args.belezhka,
  });
  if (!nova) return { ok: false, greshka: "Напиши бележката (или избери откъде е) — иначе няма какво да добавя." };
  const { error } = await sb.from("prospects").update({ last_note: nova, updated_at: new Date().toISOString() }).eq("id", dublikat.id);
  return error ? { ok: false, greshka: "Бележката не се записа. Опитай пак." } : { ok: true };
}

