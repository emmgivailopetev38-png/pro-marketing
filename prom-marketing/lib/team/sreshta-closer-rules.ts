/**
 * При кой клоузър е записана срещата — замразено в самата среща (11.12.2026, Ивайло:
 * „да се направи това при кой е букнат никога да не изчезва в Sales CRM-а“).
 *
 * Дотук срещата нямаше свой клоузър: смяташе се всеки път от СЕГАШНИЯ собственик на
 * картона (contacts.owner_id). Освободен лийд, даден на сетър или на друг клоузър →
 * клоузърът изчезваше или се сменяше и на миналите срещи (на 11.12 две минали срещи
 * „води Теодор“ показваха Джордж). Затова срещата пази своя:
 *
 *   raw_payload.closer = { id, name, at, by }
 *     id   — team_members.id на клоузъра; null = Ивайло / без клоузър (също замразено);
 *     name — името му в момента на записа (показва се, дори човекът вече да не е клоузър);
 *     at   — кога е замразен;  by — кой (човекът от екипа, „сайта“, „Ели“, „система“, „baza:…“).
 *
 * Пише се при записа (/ekip, /booking, Ели), при изрична смяна на водещия (само за
 * бъдещите живи срещи) и от базата (тригерът в 20261211150000_bookings_pazi_closer.sql),
 * ако никой не го е подал. Минала среща не се пренаписва никога.
 *
 * Тук и кой е букнал срещата (`zapisaOt`) и сливането при повторен запис на същата
 * среща (`slejRawPayload`) — чисти правила, без база, за тестовете.
 */

export const CLOSER_KEY = "closer";

export interface ZamrazenCloser {
  /** team_members.id; null = Ивайло / без клоузър */
  id: string | null;
  name: string | null;
  at: string;
  by: string;
}

function obj(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/**
 * Замразеният клоузър от raw_payload. `undefined` — ключът го няма (стара среща, още
 * незамразена → по картона, както досега). JSON null се чете като „без клоузър“ —
 * така го чете и базата (`raw_payload ? 'closer'`).
 */
export function readZamrazenCloser(raw: unknown): ZamrazenCloser | undefined {
  const r = obj(raw);
  if (!r || !(CLOSER_KEY in r)) return undefined;
  const v = r[CLOSER_KEY];
  if (v === null) return { id: null, name: null, at: "", by: "" };
  const c = obj(v);
  if (!c) return undefined;
  return { id: str(c.id) || null, name: str(c.name) || null, at: str(c.at), by: str(c.by) };
}

/** Стойността за raw_payload.closer при записа: избраният клоузър или null (води Ивайло). */
export function zamraziCloser(
  closer: { id: string; full_name: string } | null | undefined,
  by: string,
  now: Date = new Date()
): ZamrazenCloser {
  return { id: closer?.id ?? null, name: closer?.full_name?.trim() || null, at: now.toISOString(), by: by.trim() || "система" };
}

export interface CloserChlen {
  id: string;
  full_name: string;
  role: string;
}

export interface CloserNaSreshta {
  closerId: string | null;
  closer: string | null;
}

/**
 * Кой води срещата:
 *  1. замразеният в нея (raw_payload.closer) — печели винаги, дори човекът вече да не
 *     е клоузър или да е неактивен (историята не се губи); id null → без клоузър;
 *  2. няма ли го — собственикът на картона, ако е клоузър (role sales), както досега.
 * `members` — за сегашното име на замразения (ако е преименуван); иначе името от срещата.
 */
export function closerNaSreshta(
  raw: unknown,
  owner: CloserChlen | null | undefined,
  members?: ReadonlyMap<string, Pick<CloserChlen, "full_name">>
): CloserNaSreshta {
  const z = readZamrazenCloser(raw);
  if (z !== undefined) {
    if (!z.id) return { closerId: null, closer: null };
    return { closerId: z.id, closer: members?.get(z.id)?.full_name ?? z.name };
  }
  if (owner && owner.role === "sales") return { closerId: owner.id, closer: owner.full_name };
  return { closerId: null, closer: null };
}

/**
 * Стои ли срещата в „💼 Продажби · моите срещи“ на този член на екипа (15.12.2026). Замразеният
 * в срещата клоузър печели: неговата е, и когато картонът е при друг (сетъра); на друг клоузър
 * или на Ивайло — не е негова, дори картонът да е негов. Без замразен — по картона, както досега.
 */
export function sreshtataENa(raw: unknown, memberId: string, kartonatENegov: boolean): boolean {
  const z = readZamrazenCloser(raw);
  if (z === undefined) return kartonatENegov;
  return z.id === memberId;
}

// ── Кой я е букнал ──────────────────────────────────────────────────────────

/** Подписът на екипа в бележката: „… · Записа: Сезер Дурмуш“. „Записа се сам“ няма двоеточие. */
export const ZAPISA_PODPIS = /Записа:\s*([^·(\n]+)/u;

/**
 * Името на човека, който е записал срещата: raw_payload.booked_by.name (от 09.12.2026
 * при „Записах среща“), иначе подписът „Записа: <име>“ в бележката. null — не личи
 * (Cal.com, сайтът, Ели, Хермес); всеки екран решава сам какво значи това.
 */
export function zapisaOt(raw: unknown): string | null {
  const r = obj(raw);
  if (!r) return null;
  const bb = obj(r.booked_by);
  const ime = bb ? str(bb.name) : "";
  if (ime) return ime;
  const m = ZAPISA_PODPIS.exec(str(r.notes));
  return m ? m[1].trim() || null : null;
}

// ── Повторен запис на същата среща ──────────────────────────────────────────

/**
 * Ключовете, които повторният запис на същата среща (същият cal_booking_id — синхронът
 * на календара, Хермес, второ „Записах среща“ през Cal.com) не бива да забравя, ако
 * новият запис не ги носи изрично: кой я води и кой я записа, поканите в календарите
 * (иначе се пращат втори път), отметката от общия календар, писмото от /booking, и
 * каквото е написал човек — бележките на екипа, пратените напомняния, изходът.
 */
export const PAZENI_KLYUCHOVE = [
  "closer",
  "booked_by",
  "owner_invite",
  "lead_invite",
  "closer_invite",
  "gcal_event_id",
  "gcal_added_at",
  "v",
  "team_notes",
  "msgs",
  "outcome",
  "za_ekipa",
  "meet_smenen",
  // следата от календара на кампанията (/kampania, 01.01.2027): откъде е дошъл човекът
  "kampania",
] as const;

export const MEET_SMENEN_KEY = "meet_smenen";

/**
 * Следата в raw_payload, че Meet линкът на срещата е сменен, когато е минала при друг
 * клоузър („🔁 При друг клоузър“, 31.12.2026): кой линк, за кой клоузър, кога и кой.
 */
export function meetSmenen(url: string, closerId: string, by: string, now: Date = new Date()): { url: string; closer_id: string; at: string; by: string } {
  return { url: url.trim(), closer_id: closerId, at: now.toISOString(), by: by.trim() || "система" };
}

/**
 * Линкът, който повторният запис на същата среща (синхронът на календара, Хермес) НЕ бива
 * да върне към стария: сменен е при минаването ѝ при друг клоузър и срещата още е при него.
 * null — няма такъв (или срещата вече е при друг и линкът му не важи).
 */
export function pazenMeetLink(raw: unknown): string | null {
  const r = obj(raw);
  const m = obj(r?.[MEET_SMENEN_KEY]);
  if (!r || !m) return null;
  const url = str(m.url);
  if (!/^https:\/\/\S+$/.test(url)) return null;
  const z = readZamrazenCloser(r);
  return z?.id && z.id === str(m.closer_id) ? url : null;
}

/**
 * Новият raw_payload при повторен запис: новият печели за всичко, което носи изрично
 * (и `closer: null` е изрично — „води Ивайло“); пазените ключове, които новият не носи,
 * идват от стария. Ако старата бележка е подписана („Записа: X“), а новата не е —
 * подписът се прехвърля в края ѝ.
 */
export function slejRawPayload(prev: unknown, next: Record<string, unknown>): Record<string, unknown> {
  const p = obj(prev) ?? {};
  const out: Record<string, unknown> = { ...next };
  for (const k of PAZENI_KLYUCHOVE) {
    if (out[k] !== undefined) continue;
    if (!(k in p) || p[k] === undefined) continue;
    // null е стойност само за клоузъра (= без клоузър); за другите значи „няма“.
    if (p[k] === null && k !== CLOSER_KEY) continue;
    out[k] = p[k];
  }
  const staroIme = ZAPISA_PODPIS.exec(str(p.notes))?.[1]?.trim();
  const novi = str(out.notes);
  if (staroIme && !ZAPISA_PODPIS.test(novi)) {
    out.notes = [novi, `Записа: ${staroIme}`].filter(Boolean).join(" · ");
  }
  return out;
}
