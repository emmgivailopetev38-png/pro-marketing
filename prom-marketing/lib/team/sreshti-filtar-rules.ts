/**
 * Филтрите в „💜 Срещите“ (09.12.2026, Сезер: „да имам да избера AI автоматизации,
 * т.е. B2B клиенти, B2C клиенти, които са за програмата… и да има една графа „Сезер“…
 * да ми излизат само тези, които са букнати от мене… И тук може да се добавят
 * затворени, no show, DQ… И тука да има и графа „не вдигна“.“).
 *
 * Три реда чипове, всеки с броя си, и всичко в адреса (?bk=&pr=&st=):
 *   Букнал — кой е записал срещата (човек от екипа · Ивайло · Ели · сам);
 *   За какво — 🏢 AI автоматизации (B2B) / 🎓 Програма (B2C), същото правило като
 *              чипа на картата (lib/leads/produkt.ts);
 *   Статус — предстоящи, не вдигна и изходите на срещата (izhodi-rules.ts).
 * Броят на всеки чип е според другите два избрани реда.
 *
 * Чисти правила, без база — за тестовете. Четенето е в sreshti-filtar.ts.
 */
import { readMeetingOutcome, type MeetingOutcomeRead } from "./izhodi-rules";
import { isNoAnswer } from "./queue-rules";
import type { Produkt } from "@/lib/leads/produkt";

// ── Кой е букнал ────────────────────────────────────────────────────────────

/** chovek — човек от екипа · ivailo · sam — записал се сам · eli — гласовият агент · afiliat — партньор от /afiliat · ekip — екипът, но не личи кой */
export type BukerVid = "chovek" | "ivailo" | "sam" | "eli" | "afiliat" | "ekip";

export interface Buker {
  vid: BukerVid;
  /** стойността в адреса (?bk=): slug-ът на човека или „ivailo“ / „sam“ / „eli“ / „ekip“ / „afiliat-<id>“ */
  param: string;
  ime: string;
  memberId: string | null;
}

export interface ChlenZaBuker {
  id: string;
  slug: string;
  full_name: string;
}

const IVAILO: Buker = { vid: "ivailo", param: "ivailo", ime: "Ивайло", memberId: null };
const SAM: Buker = { vid: "sam", param: "sam", ime: "Сам", memberId: null };
const ELI: Buker = { vid: "eli", param: "eli", ime: "Ели", memberId: null };
const EKIP: Buker = { vid: "ekip", param: "ekip", ime: "Екипът", memberId: null };

const OWNER_IMENA = new Set(["ивайло", "ivailo", "ивайло петев", "ivailo petev"]);
/** Подписът на екипа в бележката: „… · Записа: Сезер Дурмуш“ (app/ekip/actions.ts). „Записа се сам“ няма двоеточие. */
const ZAPISA = /Записа:\s*([^·(\n]+)/u;

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function chovek(m: ChlenZaBuker): Buker {
  return { vid: "chovek", param: m.slug, ime: m.full_name, memberId: m.id };
}

/**
 * Кой е букнал срещата — по реда на сигурност:
 *  1. raw_payload.booked_by.id — записва се от 09.12.2026 при „Записах среща“ (id на човека или „owner“);
 *     или „afiliat:<id>“, когато часа е запазил партньор (30.12.2026);
 *  2. подписът „Записа: <име>“ в бележката — всяка среща от /ekip от 16.09.2026 насам;
 *  3. сам — /booking и /razgovor („Записа се сам от …“), томболата, Cal.com от календара;
 *  4. Ели — ключът `glas:` от гласовия агент;
 *  5. от екипа без подпис → „❔ екипът“; всичко друго (Хермес, на ръка) → Ивайло.
 */
export function bukerNaSreshta(raw: Record<string, unknown> | null | undefined, calBookingId: string | null | undefined, members: readonly ChlenZaBuker[]): Buker {
  const r = raw ?? {};
  const byName = (name: string): Buker | null => {
    const low = name.trim().toLowerCase();
    if (!low) return null;
    if (OWNER_IMENA.has(low)) return IVAILO;
    const m = members.find((x) => x.full_name.trim().toLowerCase() === low);
    return m ? chovek(m) : null;
  };

  const bb = r.booked_by && typeof r.booked_by === "object" ? (r.booked_by as Record<string, unknown>) : null;
  if (bb) {
    const id = str(bb.id);
    if (id === "owner") return IVAILO;
    if (id.startsWith("afiliat:")) return { vid: "afiliat", param: `afiliat-${id.slice(8).toLowerCase()}`, ime: str(bb.name) || "Афилиейт", memberId: null };
    const m = members.find((x) => x.id === id);
    if (m) return chovek(m);
    const n = byName(str(bb.name));
    if (n) return n;
  }

  const source = str(r.source);
  const notes = str(r.notes);
  const cb = str(calBookingId);
  const sig = ZAPISA.exec(notes);
  if (sig) {
    const n = byName(sig[1]);
    if (n) return n;
  }
  if (source === "booking" || source === "tombola" || cb.startsWith("tombola:") || /Записа се сам/u.test(notes)) return SAM;
  if (cb.startsWith("glas:") || source === "voice" || source === "voice_public" || source === "voice_agent") return ELI;
  if (source === "ekip") return EKIP;
  // Записана от календара: човекът си е избрал час в Cal.com (синхронът пише „Cal.com…“ в бележката).
  if (/cal\.com/i.test(notes) || (!source && "triggerEvent" in r)) return SAM;
  return IVAILO;
}

// ── Как е минала ────────────────────────────────────────────────────────────

export const IZHODI = ["zatvorena", "oferta", "pregovori", "dq", "no_show", "otmenena", "provedena"] as const;
export type Izhod = (typeof IZHODI)[number];

const OT_IZHOD: Record<MeetingOutcomeRead, Izhod> = {
  closed: "zatvorena",
  offered: "oferta",
  // 🤝 В преговори (16.12.2026): проведена и квалифицирана, оферта още няма — не е DQ, не е оферта.
  negotiating: "pregovori",
  dq: "dq",
  no_show: "no_show",
  cancelled: "otmenena",
  // Пропусната от нас: не е проведена и не е „не се яви“ — в числата стои при отменените.
  missed_by_us: "otmenena",
  held: "provedena",
};

/**
 * Изходът на срещата: записаният в нея (raw_payload.outcome) → от активността
 * meeting_outcome → „🚫 DQ“ от картата, с който срещата е отпаднала → статусът.
 * Проведена без ясен изход, а картонът е спечелен (платил) → затворена.
 * null = жива среща (предстои или чака изход).
 */
export function izhodNaSreshta(v: {
  status: string | null | undefined;
  rawOutcome?: unknown;
  aktIzhod?: MeetingOutcomeRead | null;
  setterDq?: boolean;
  stage?: string | null;
}): Izhod | null {
  const o = readMeetingOutcome(v.rawOutcome) ?? v.aktIzhod ?? null;
  const won = str(v.stage) === "won";
  // Оферта на срещата, а после човекът е платил (картонът е won) → затворена.
  if ((o === "offered" || o === "negotiating") && won) return "zatvorena";
  if (o && o !== "held") return OT_IZHOD[o];
  if (v.setterDq) return "dq";
  const s = str(v.status);
  if (o === "held" || s === "completed") return won ? "zatvorena" : "provedena";
  if (s === "no_show") return "no_show";
  if (s === "cancelled" || s === "rejected") return "otmenena";
  return null;
}

// ── „📵 Не вдигна“ ──────────────────────────────────────────────────────────

export interface ZvanRed {
  activity_type: string;
  occurred_at: string;
  title: string | null;
  created_by: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface PosledenZvan {
  at: string;
  by: string | null;
  neVdigna: boolean;
}

/**
 * Последното обаждане до човека след записването на срещата (активност `call` —
 * същата като бутоните в Звънене и „📵 Не вдигна“ / „✅ Вдигна“ на срещата).
 * Не вдигна ли на него — срещата е в „📵 Не вдигна“, докато някой не се чуе с него.
 */
export function posledenZvanSled(rows: readonly ZvanRed[], sledIso: string, now: Date = new Date()): PosledenZvan | null {
  const from = Date.parse(sledIso);
  const to = now.getTime();
  let best: ZvanRed | null = null;
  for (const r of rows) {
    if (r.activity_type !== "call") continue;
    const t = Date.parse(r.occurred_at);
    if (!Number.isFinite(t) || t <= from || t > to) continue;
    if (!best || t > Date.parse(best.occurred_at)) best = r;
  }
  if (!best) return null;
  return { at: best.occurred_at, by: best.created_by ?? null, neVdigna: isNoAnswer({ title: best.title ?? "", metadata: best.metadata ?? {} }) };
}

/** Срещите, отпаднали с „🚫 Неквалифициран (DQ)“ от картата (metadata.cancelled_meetings на обаждането). */
export function setterDqSreshti(rows: ReadonlyArray<{ activity_type: string; metadata?: Record<string, unknown> | null }>): Set<string> {
  const out = new Set<string>();
  for (const r of rows) {
    const m = r.metadata ?? {};
    if (m.dq !== true) continue;
    const list = Array.isArray(m.cancelled_meetings) ? m.cancelled_meetings : [];
    for (const x of list) {
      const id = x && typeof x === "object" ? str((x as Record<string, unknown>).booking_id) : "";
      if (id) out.add(id);
    }
  }
  return out;
}

// ── Филтрите ────────────────────────────────────────────────────────────────

export interface SreshtaZaFiltar {
  buker: Buker;
  /**
   * Букналият ЛИЙДА, когато е друг човек от екипа (записал първата среща на човека) —
   * 18.12.2026, Сезер: „тези, които аз съм ги букнал, да са завинаги, че аз съм ги букнал“.
   * Филтърът „кой е букнал“ го включва; числата (таблото, napredak) — не.
   */
  bukval?: Buker | null;
  produkt: Produkt | null;
  izhod: Izhod | null;
  /** жива и още не е започнала */
  predstoi: boolean;
  /** жива и последното обаждане след записването е „не вдигна“ */
  neVdigna: boolean;
}

export const STATUS_FILTRI = ["vsichki", "predstoyashti", "ne_vdigna", "zatvoreni", "oferta", "pregovori", "dq", "no_show", "otmeneni", "provedeni", "bez_izhod"] as const;
export type StatusFiltar = (typeof STATUS_FILTRI)[number];
export const STATUS_PODRAZBIRANE: StatusFiltar = "predstoyashti";

export const PRODUKT_FILTRI = ["b2b", "b2c", "ne"] as const;
export type ProduktFiltar = (typeof PRODUKT_FILTRI)[number];

export interface SreshtiFiltar {
  /** null = всички; „moi“ = букнатите от гледащия; иначе Buker.param */
  bk: string | null;
  pr: ProduktFiltar | null;
  st: StatusFiltar;
}

const PR_OT: Record<ProduktFiltar, Produkt | null> = { b2b: "ai_avtomatizacii", b2c: "programa", ne: null };

type Param = string | string[] | undefined | null;
const one = (v: Param): string => (Array.isArray(v) ? v[0] ?? "" : v ?? "").trim();

export function parseSreshtiFiltar(sp: { bk?: Param; pr?: Param; st?: Param }): SreshtiFiltar {
  const bk = one(sp.bk).toLowerCase();
  const pr = one(sp.pr);
  const st = one(sp.st);
  return {
    bk: /^[a-z0-9-]{2,80}$/.test(bk) ? bk : null,
    pr: (PRODUKT_FILTRI as readonly string[]).includes(pr) ? (pr as ProduktFiltar) : null,
    st: (STATUS_FILTRI as readonly string[]).includes(st) ? (st as StatusFiltar) : STATUS_PODRAZBIRANE,
  };
}

/** Линкът към „💜 Срещите“ с тези филтри; подразбиранията не се пишат. `as` — прегледът на Ивайло (?as=). */
export function sreshtiHref(f: SreshtiFiltar, as?: string | null): string {
  const p = new URLSearchParams({ vid: "sreshti" });
  if (f.bk) p.set("bk", f.bk);
  if (f.pr) p.set("pr", f.pr);
  if (f.st !== STATUS_PODRAZBIRANE) p.set("st", f.st);
  if (as) p.set("as", as);
  return `/ekip?${p.toString()}`;
}

export function vStatus(r: SreshtaZaFiltar, st: StatusFiltar): boolean {
  switch (st) {
    case "vsichki":
      return true;
    case "predstoyashti":
      return r.izhod === null && r.predstoi;
    case "ne_vdigna":
      return r.izhod === null && r.neVdigna;
    case "bez_izhod":
      return r.izhod === null && !r.predstoi;
    case "zatvoreni":
      return r.izhod === "zatvorena";
    case "oferta":
      return r.izhod === "oferta";
    case "pregovori":
      return r.izhod === "pregovori";
    case "dq":
      return r.izhod === "dq";
    case "no_show":
      return r.izhod === "no_show";
    case "otmeneni":
      return r.izhod === "otmenena";
    case "provedeni":
      return r.izhod === "provedena";
  }
}

function vBuker(r: SreshtaZaFiltar, bk: string | null, moi: string): boolean {
  if (!bk) return true;
  const t = bk === "moi" ? moi : bk;
  return r.buker.param === t || (!!r.bukval && r.bukval.param === t);
}

function vProdukt(r: SreshtaZaFiltar, pr: ProduktFiltar | null): boolean {
  return !pr || (r.produkt ?? null) === PR_OT[pr];
}

/** Срещите по трите филтъра заедно. `moi` — Buker.param на гледащия (slug-ът му или „ivailo“). */
export function filtrirai<T extends SreshtaZaFiltar>(rows: readonly T[], f: SreshtiFiltar, moi: string): T[] {
  return rows.filter((r) => vBuker(r, f.bk, moi) && vProdukt(r, f.pr) && vStatus(r, f.st));
}

/**
 * Кой какво вижда: Ивайло — всичко; екипът — срещите, които води клоузър, и тези,
 * които екипът е записал (личните срещи на Ивайло остават негови — като в „📅 Календар“).
 */
export function vidimaZa(r: { closerId: string | null; buker: Buker }, viewer: "owner" | "member"): boolean {
  if (viewer === "owner") return true;
  return !!r.closerId || r.buker.vid === "chovek" || r.buker.vid === "ekip";
}

// ── Чиповете ────────────────────────────────────────────────────────────────

export type ChipTon = "cyan" | "sky" | "violet" | "emerald" | "amber" | "rose" | "neutral";

export interface Chip {
  /** стойността на филтъра (null = „Всички“) */
  param: string | null;
  label: string;
  count: number;
  on: boolean;
  href: string;
  ton: ChipTon;
}

export const STATUS_LABEL: Record<StatusFiltar, string> = {
  vsichki: "Всички",
  predstoyashti: "🗓 Предстоящи",
  ne_vdigna: "📵 Не вдигна",
  zatvoreni: "✅ Затворени",
  oferta: "📄 Оферта",
  pregovori: "🤝 В преговори",
  dq: "⛔ DQ",
  no_show: "🚫 No show",
  otmeneni: "❌ Отменени",
  provedeni: "✔️ Проведени",
  bez_izhod: "⏳ Без изход",
};

const STATUS_TON: Record<StatusFiltar, ChipTon> = {
  vsichki: "cyan",
  predstoyashti: "cyan",
  ne_vdigna: "amber",
  zatvoreni: "emerald",
  oferta: "amber",
  pregovori: "amber",
  dq: "neutral",
  no_show: "rose",
  otmeneni: "rose",
  provedeni: "neutral",
  bez_izhod: "amber",
};

/** Етикетът на изхода в реда — същите думи като чиповете. */
export const IZHOD_LABEL: Record<Izhod, string> = {
  zatvorena: "✅ Затворена",
  oferta: "📄 Оферта",
  pregovori: "🤝 В преговори",
  dq: "⛔ DQ",
  no_show: "🚫 No show",
  otmenena: "❌ Отменена",
  provedena: "✔️ Проведена",
};
export const IZHOD_TON: Record<Izhod, ChipTon> = {
  zatvorena: "emerald",
  oferta: "amber",
  pregovori: "amber",
  dq: "neutral",
  no_show: "rose",
  otmenena: "rose",
  provedena: "neutral",
};

/** Статусите, които Сезер поиска — стоят винаги, и с 0; другите излизат, когато ги има. */
const VINAGI: ReadonlySet<StatusFiltar> = new Set(["vsichki", "predstoyashti", "ne_vdigna", "zatvoreni", "oferta", "dq", "no_show", "otmeneni"]);

const BUKER_ETIKET: Record<Exclude<BukerVid, "chovek" | "afiliat">, string> = {
  ivailo: "🧑‍💼 Ивайло",
  sam: "🙋 Сам",
  eli: "🤖 Ели",
  ekip: "❔ Екипът",
};

export function bukerEtiket(b: Buker): string {
  if (b.vid === "chovek") return b.ime;
  return b.vid === "afiliat" ? `🤝 ${b.ime}` : BUKER_ETIKET[b.vid];
}

/**
 * Трите реда чипове с броя им. Броят на чип = срещите, които минават другите два
 * избрани филтъра и този чип. `moi` — Buker.param на гледащия.
 */
export function chipove(
  rows: readonly SreshtaZaFiltar[],
  f: SreshtiFiltar,
  opts: { moi: string; as?: string | null }
): { bk: Chip[]; pr: Chip[]; st: Chip[] } {
  const href = (patch: Partial<SreshtiFiltar>) => sreshtiHref({ ...f, ...patch }, opts.as);

  // Букнал — по продукта и статуса.
  const zaBk = rows.filter((r) => vProdukt(r, f.pr) && vStatus(r, f.st));
  const broiBk = (param: string | null) => zaBk.filter((r) => vBuker(r, param, opts.moi)).length;
  const hora = new Map<string, { b: Buker; total: number }>();
  for (const r of rows) {
    for (const b of r.bukval ? [r.buker, r.bukval] : [r.buker]) {
      if (b.param === opts.moi) continue;
      const h = hora.get(b.param) ?? { b, total: 0 };
      h.total++;
      hora.set(b.param, h);
    }
  }
  // „🙋 Сам“ стои винаги — Сезер иска да вижда и записалите се сами.
  if (!hora.has(SAM.param)) hora.set(SAM.param, { b: SAM, total: 0 });
  const red: Record<BukerVid, number> = { chovek: 0, ivailo: 1, eli: 2, afiliat: 3, sam: 4, ekip: 5 };
  const drugi = [...hora.values()].sort((a, b) => red[a.b.vid] - red[b.b.vid] || b.total - a.total || a.b.ime.localeCompare(b.b.ime, "bg"));
  const bk: Chip[] = [
    { param: null, label: "Всички", count: broiBk(null), on: f.bk === null, href: href({ bk: null }), ton: "cyan" },
    { param: "moi", label: "👤 Букнати от мен", count: broiBk("moi"), on: f.bk === "moi" || f.bk === opts.moi, href: href({ bk: "moi" }), ton: "cyan" },
    ...drugi.map(({ b }) => ({
      param: b.param,
      label: bukerEtiket(b),
      count: broiBk(b.param),
      on: f.bk === b.param,
      href: href({ bk: b.param }),
      ton: "cyan" as const,
    })),
  ];

  // За какво — по букналия и статуса.
  const zaPr = rows.filter((r) => vBuker(r, f.bk, opts.moi) && vStatus(r, f.st));
  const broiPr = (pr: ProduktFiltar | null) => zaPr.filter((r) => vProdukt(r, pr)).length;
  const imaBezProdukt = rows.some((r) => !r.produkt);
  const pr: Chip[] = [
    { param: null, label: "Всички", count: broiPr(null), on: f.pr === null, href: href({ pr: null }), ton: "cyan" },
    { param: "b2b", label: "🏢 AI автоматизации", count: broiPr("b2b"), on: f.pr === "b2b", href: href({ pr: "b2b" }), ton: "sky" },
    { param: "b2c", label: "🎓 Програма", count: broiPr("b2c"), on: f.pr === "b2c", href: href({ pr: "b2c" }), ton: "violet" },
    ...(imaBezProdukt || f.pr === "ne"
      ? [{ param: "ne", label: "❔ Не личи", count: broiPr("ne"), on: f.pr === "ne", href: href({ pr: "ne" }), ton: "neutral" as const }]
      : []),
  ];

  // Статус — по букналия и продукта.
  const zaSt = rows.filter((r) => vBuker(r, f.bk, opts.moi) && vProdukt(r, f.pr));
  const st: Chip[] = STATUS_FILTRI.map((s) => ({
    param: s,
    label: STATUS_LABEL[s],
    count: zaSt.filter((r) => vStatus(r, s)).length,
    on: f.st === s,
    href: href({ st: s }),
    ton: STATUS_TON[s],
  })).filter((c) => VINAGI.has(c.param as StatusFiltar) || c.on || rows.some((r) => vStatus(r, c.param as StatusFiltar)));

  return { bk, pr, st };
}

/**
 * Редът в списъка: предстоящите отпред по часа (най-близката първа), после
 * миналите — най-скорошната първа.
 */
export function podrediSreshti<T extends { whenIso: string }>(rows: readonly T[], now: Date = new Date()): T[] {
  const t = now.getTime();
  const napred = rows.filter((r) => Date.parse(r.whenIso) > t).sort((a, b) => a.whenIso.localeCompare(b.whenIso));
  const minali = rows.filter((r) => Date.parse(r.whenIso) <= t).sort((a, b) => b.whenIso.localeCompare(a.whenIso));
  return [...napred, ...minali];
}

// ── Записът ─────────────────────────────────────────────────────────────────

/** raw_payload.booked_by при „Записах среща“ от /ekip — id на човека или „owner“ (Ивайло). */
export function bookedByZaZapis(actor: { name: string; memberId: string | null }): { id: string; name: string } {
  return { id: actor.memberId ?? "owner", name: actor.name };
}

export const ZVAN_IZHODI = ["no_answer", "talked"] as const;
export type ZvanIzhod = (typeof ZVAN_IZHODI)[number];

/**
 * „📵 Не вдигна“ / „✅ Вдигна“ на срещата (обаждането за потвърждение): обикновена
 * активност `call` в картона с изхода от Звънене — брои се в „Напредък“ като
 * всяко обаждане. Картонът не мърда: срещата е следващата стъпка.
 * `booking_call` — за да се знае, че е за срещата, а не за нов час.
 */
export function zvanZaSreshta(a: {
  izhod: ZvanIzhod;
  bookingId: string;
  when: string;
  actor: { name: string; memberId: string | null; slug: string };
}): { activity_type: "call"; title: string; created_by: string; metadata: Record<string, unknown> } {
  return {
    activity_type: "call",
    title: a.izhod === "no_answer" ? `📵 Не вдигна · обаждане за срещата ${a.when}` : `✅ Вдигна · потвърди срещата ${a.when}`,
    created_by: a.actor.name,
    metadata: {
      team: true,
      team_member_id: a.actor.memberId,
      team_member_slug: a.actor.slug,
      outcome: a.izhod,
      booking_id: a.bookingId,
      booking_call: true,
    },
  };
}
