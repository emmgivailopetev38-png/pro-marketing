import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import type { createServiceClient } from "@/lib/supabase/service";
import { produktZaKontakti } from "@/lib/leads/produkt-db";
import type { Produkt } from "@/lib/leads/produkt";
import { phoneKey9 } from "./manager-rules";
import { listMembers } from "./repository";
import { closerNaSreshta } from "./sreshta-closer-rules";
import type { TeamMember } from "./types";

/**
 * Чия е срещата и за кое е (08.12.2026, Сезер, гласово във Viber: „където са
 * срещите да се вижда кой какъв е — за програмата или B2B… и за кого съм букнал
 * въпросния човек“).
 *
 * Кой я води: клоузърът, замразен в самата среща (raw_payload.closer, 11.12.2026 —
 * „при кой е букнат никога да не изчезва“); старите срещи без него — собственикът на
 * картона (contacts.owner_id), намерен по телефона (последните 9 цифри) или имейла.
 * Правилото е в sreshta-closer-rules.ts. Едно четене за „📅 Календар“, „💜 Срещите“,
 * „Табло“ и „Съобщения за срещите“, за да казват едно и също.
 */

type Sb = ReturnType<typeof createServiceClient>;

export interface OwnedKontakt {
  id: string;
  /** null — само при `{ all: true }`: картон без собственик */
  owner_id: string | null;
  source: string | null;
  company: string | null;
  business: string | null;
  /** етапът на картона (won = платил) — за изхода в „💜 Срещите“ (09.12.2026) */
  stage: string | null;
}

export interface OwnedIndex {
  find(phone: string | null | undefined, email: string | null | undefined): OwnedKontakt | null;
}

type KontaktRed = {
  id: string;
  phone: string | null;
  email: string | null;
  owner_id: string | null;
  source: string | null;
  company: string | null;
  business: string | null;
  stage: string | null;
};

/**
 * Картоните със собственик — по телефон и по имейл. `all` (09.12.2026, филтрите в
 * „💜 Срещите“) — и тези без собственик: продуктът и етапът трябват за всяка среща.
 * Тогава при два картона с един телефон печели този със собственик.
 */
export async function loadOwnedKontakti(sb: Sb, opts: { all?: boolean } = {}): Promise<OwnedIndex> {
  const { rows } = await allRows<KontaktRed>((from, to) => {
    let q = sb.from("contacts").select("id, phone, email, owner_id, source, company, business, stage");
    if (!opts.all) q = q.not("owner_id", "is", null);
    return q.order("id", { ascending: true }).range(from, to);
  });
  const byPhone = new Map<string, OwnedKontakt>();
  const byEmail = new Map<string, OwnedKontakt>();
  const put = (map: Map<string, OwnedKontakt>, key: string, k: OwnedKontakt) => {
    const prev = map.get(key);
    if (!prev || !prev.owner_id || k.owner_id) map.set(key, k);
  };
  for (const c of rows) {
    if (!c.owner_id && !opts.all) continue;
    const k: OwnedKontakt = { id: c.id, owner_id: c.owner_id ?? null, source: c.source, company: c.company, business: c.business, stage: c.stage ?? null };
    const p = phoneKey9(c.phone);
    if (p) put(byPhone, p, k);
    if (c.email) put(byEmail, c.email.trim().toLowerCase(), k);
  }
  return {
    find(phone, email) {
      const p = phoneKey9(phone);
      const e = (email ?? "").trim().toLowerCase();
      return (p ? byPhone.get(p) : undefined) ?? (e ? byEmail.get(e) : undefined) ?? null;
    },
  };
}

export interface SreshtaInfo {
  /** клоузърът, който води срещата; null = Ивайло / не личи */
  closerId: string | null;
  closer: string | null;
  /** 🏢 AI автоматизации / 🎓 Програма; null = не личи */
  produkt: Produkt | null;
}

const PRAZNO: SreshtaInfo = { closerId: null, closer: null, produkt: null };

/**
 * За всяка среща (по id): кой я води и за кое е човекът. `raw_payload` на срещата носи
 * замразения клоузър (затова е задължителен); без ключа `closer` важи собственикът на картона.
 * При грешка — пак замразеният (ако го има), иначе празно; срещата пак излиза.
 */
export async function sreshtaInfo(
  sb: Sb,
  rows: ReadonlyArray<{ id: string; phone: string | null | undefined; email?: string | null; raw_payload: unknown }>,
  given?: { index?: OwnedIndex; members?: TeamMember[] }
): Promise<Map<string, SreshtaInfo>> {
  const out = new Map<string, SreshtaInfo>();
  if (rows.length === 0) return out;
  try {
    const [index, members] = await Promise.all([given?.index ?? loadOwnedKontakti(sb), given?.members ?? listMembers()]);
    const byId = new Map(members.map((m) => [m.id, m]));
    const found = rows.map((r) => ({ r, k: index.find(r.phone, r.email ?? null) }));
    const kontakti = [...new Map(found.filter((f) => f.k).map((f) => [f.k!.id, f.k!])).values()];
    const produkti = await produktZaKontakti(sb, kontakti);
    for (const { r, k } of found) {
      const owner = k?.owner_id ? byId.get(k.owner_id) ?? null : null;
      out.set(r.id, {
        ...closerNaSreshta(r.raw_payload, owner, byId),
        produkt: k ? produkti.get(k.id) ?? null : null,
      });
    }
  } catch (e) {
    console.error("[sreshta-kontakt]", e instanceof Error ? e.message : e);
    // Замразеният клоузър не иска база — не се губи и при грешка в четенето на картоните.
    for (const r of rows) if (!out.has(r.id)) out.set(r.id, { ...PRAZNO, ...closerNaSreshta(r.raw_payload, null) });
  }
  return out;
}
