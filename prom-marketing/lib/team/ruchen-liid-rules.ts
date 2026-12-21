/**
 * „➕ Нов лийд“ на ръка (11.12.2026, Ивайло: „въведи да се вмъкват хората ръчно нови
 * лийдове“) — чистите правила, без база, за да се тестват:
 *
 *   1. формата — какво е задължително и как се чисти (телефонът към +359, като в
 *      останалия CRM — normalizeBgPhone);
 *   2. дубликатът — същият човек по последните 9 цифри на телефона или по имейла
 *      (както phoneKey9 и sreshta-kontakt.ts): тогава НЕ се прави нов картон;
 *   3. чий е — по подразбиране на този, който го добавя; Ивайло и мениджърът могат да
 *      го дадат на човек от екипа или „по ротацията“ (същото правило като за новите
 *      от рекламата, без 50/50 с Ивайло — това е мрежата на екипа, не реклама);
 *   4. какво пише в картона — „➕ Добавен на ръка от <име> · <откъде>“.
 *
 * Кои автоматики го подминават (писма, Ели, Meta CAPI) — lib/leads/ruchen.ts.
 */
import { normalizeBgPhone } from "@/lib/leads/obuchenie-az";
import { PRODUKT_INFO, isProdukt, type Produkt } from "@/lib/leads/produkt";
import { RUCHEN_AKTIVNOST, eOtkade, otkadeLabel, type RuchnoOtkade } from "@/lib/leads/ruchen";
import { phoneKey9 } from "./manager-rules";
import type { Kto } from "./prava";
import { rotationPool } from "./routing-rules";
import { isKonsultant, type TeamMember, type TeamRole } from "./types";

// ── 1. Формата ──────────────────────────────────────────────────────────────

export const POLETA = ["ime", "telefon", "imeil", "firma", "produkt", "otkade", "belezhka", "chiy"] as const;
export type Pole = (typeof POLETA)[number];

/** Каквото идва от формата — само низове, нищо не е проверено. */
export type NovLiidVhod = Partial<Record<Pole, string | null | undefined>>;

export interface NovLiidDanni {
  ime: string;
  /** нормализиран: +359… за български, +цифрите за чужд */
  telefon: string;
  imeil: string | null;
  firma: string | null;
  produkt: Produkt;
  otkade: RuchnoOtkade;
  belezhka: string | null;
  /** суровият избор „Чий е“: "" (аз), "rotacia" или id на човек — решава chiyE() */
  chiy: string;
}

export type Validacia = { ok: true; danni: NovLiidDanni } | { ok: false; greshki: Partial<Record<Pole, string>> };

export const MAX_IME = 120;
export const MAX_FIRMA = 200;
export const MAX_BELEZHKA = 2000;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** Плейсхолдърите, които не са истински имейл (като realEmail в sreshti-zastapvane.ts). */
const PLACEHOLDER_EMAIL = /^(bez-imeil@promarketing\.pw|unknown@unknown)$/;

function chist(v: string | null | undefined): string {
  return String(v ?? "").replace(/\s+/g, " ").trim();
}

/** Имейл за сравнение: малки букви, без плейсхолдърите. null = няма истински. */
export function istinskiImeil(e: string | null | undefined): string | null {
  const v = String(e ?? "").trim().toLowerCase();
  return v && !PLACEHOLDER_EMAIL.test(v) ? v : null;
}

/** Проверява и чисти формата. Грешките са на български, по поле — за екрана. */
export function validirai(v: NovLiidVhod): Validacia {
  const greshki: Partial<Record<Pole, string>> = {};

  const ime = chist(v.ime);
  if (!ime) greshki.ime = "Напиши името на човека.";
  else if (ime.length < 2) greshki.ime = "Името е твърде кратко.";
  else if (ime.length > MAX_IME) greshki.ime = `Името е твърде дълго (до ${MAX_IME} знака).`;

  const telSur = chist(v.telefon);
  const telefon = normalizeBgPhone(telSur);
  if (!telSur) greshki.telefon = "Телефонът е задължителен — по него звъним.";
  else if (!telefon) greshki.telefon = "Не прилича на телефон. Напиши го като 0888 123 456 или +359 888 123 456.";

  const imeilSur = String(v.imeil ?? "").trim().toLowerCase();
  if (imeilSur && (!EMAIL_RE.test(imeilSur) || imeilSur.length > 200)) greshki.imeil = "Имейлът не изглежда верен — поправи го или го остави празен.";

  const firma = chist(v.firma);
  if (firma.length > MAX_FIRMA) greshki.firma = `До ${MAX_FIRMA} знака.`;

  const produkt = chist(v.produkt);
  if (!isProdukt(produkt)) greshki.produkt = "Избери за какво е — 🏢 AI автоматизации или 🎓 Програма.";

  const otkade = chist(v.otkade);
  if (!eOtkade(otkade)) greshki.otkade = "Избери откъде е човекът.";

  const belezhka = String(v.belezhka ?? "").trim();
  if (belezhka.length > MAX_BELEZHKA) greshki.belezhka = `Бележката е твърде дълга (до ${MAX_BELEZHKA} знака).`;

  if (Object.keys(greshki).length > 0) return { ok: false, greshki };
  return {
    ok: true,
    danni: {
      ime,
      telefon: telefon as string,
      imeil: imeilSur || null,
      firma: firma || null,
      produkt: produkt as Produkt,
      otkade: otkade as RuchnoOtkade,
      belezhka: belezhka || null,
      chiy: chist(v.chiy),
    },
  };
}

/** Какво връща действието към формата (app/ekip/nov-liid-actions.ts → components/ekip/NovLiid.tsx). */
export type NovLiidStanje =
  | { status: "prazno" }
  | { status: "greshka"; greshka: string; greshki?: Partial<Record<Pole, string>> }
  | { status: "dublikat"; vid: "kontakt" | "studen"; tekst: string; link: string | null }
  | { status: "zapisan"; tekst: string; link: string | null }
  | { status: "belezhka"; tekst: string; link: string | null };

// ── 2. Дубликатът ───────────────────────────────────────────────────────────

/**
 * Същият човек ли е вече в списъка: първо по последните 9 цифри на телефона, после
 * по истинския имейл. При няколко — първият в подадения ред (подавай ги от най-стария:
 * така печели оригиналният картон, както в upsertContactAndLog).
 */
export function nameriDublikat<T extends { phone?: string | null; email?: string | null }>(
  redove: readonly T[],
  tarsen: { telefon: string | null | undefined; imeil?: string | null }
): T | null {
  const k = phoneKey9(tarsen.telefon);
  if (k) {
    const poTel = redove.find((r) => phoneKey9(r.phone) === k);
    if (poTel) return poTel;
  }
  const e = istinskiImeil(tarsen.imeil);
  if (e) {
    const poImeil = redove.find((r) => istinskiImeil(r.email) === e);
    if (poImeil) return poImeil;
  }
  return null;
}

/** Етапът с думи — същите като в търсачката на „Звънене“ (LeadCard). */
export const ETAP_DUMI: Record<string, string> = {
  lead: "нов лийд",
  contacted: "говорено",
  discovery: "среща уговорена",
  presentation_sent: "презентация пратена",
  offer_sent: "оферта пратена",
  negotiating: "преговори",
  won: "клиент",
  lost: "отказал / затворен",
};

export function etapDumi(stage: string | null | undefined): string {
  return ETAP_DUMI[String(stage ?? "")] ?? (stage || "—");
}

/** При кого е картонът: водещият (клоузърът) → човекът от ротацията → Ивайло. */
export function priKogo(ownerIme: string | null | undefined, routedIme: string | null | undefined): string {
  return chist(ownerIme) || chist(routedIme) || "Ивайло (никой от екипа)";
}

export interface Dublikat {
  /** kontakt — картон в CRM-а; studen — фирма от студените обаждания (prospects) */
  vid: "kontakt" | "studen";
  id: string;
  ime: string;
  pri: string;
  etap: string;
}

/** „Вече е в CRM-а: Иван Петров · при Сезер · нов лийд“. */
export function dublikatTekst(d: Pick<Dublikat, "vid" | "ime" | "pri" | "etap">): string {
  return d.vid === "studen"
    ? `Вече е в студените обаждания: ${d.ime} · при ${d.pri} · ${d.etap}`
    : `Вече е в CRM-а: ${d.ime} · при ${d.pri} · ${d.etap}`;
}

// ── 3. Чий е ────────────────────────────────────────────────────────────────

/** Изборът „🔄 По ротацията“ във формата. */
export const ROTACIA = "rotacia";

export interface Kandidat {
  id: string;
  ime: string;
  rolya: TeamRole;
  /** има опашка за звънене (в кръга на ротацията) — там излиза лийдът */
  vOpashka: boolean;
}

type ChlenZaKandidat = Pick<TeamMember, "id" | "full_name" | "role" | "permissions" | "active" | "created_at"> & {
  org?: string | null;
  intake?: boolean | null;
};

/**
 * На кого може да се даде ръчен лийд: хората със „Звънене“ (кръгът на ротацията —
 * сетърът и клоузърите с опашка) и клоузърите без опашка (работят го от „💼 Продажби“).
 * Никога: Ивайло (той си има /admin), мениджърът (не звъни), консултантът, напомнянията.
 */
export function kandidatiZaLiid(members: readonly ChlenZaKandidat[]): Kandidat[] {
  const zhivi = members.filter((m) => m.active && !isKonsultant(m));
  const pool = rotationPool(zhivi);
  const vPool = new Set(pool.map((m) => m.id));
  const zakrivateli = zhivi
    .filter((m) => m.role === "sales" && !vPool.has(m.id))
    .sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "") || a.id.localeCompare(b.id));
  return [...pool, ...zakrivateli].map((m) => ({ id: m.id, ime: m.full_name, rolya: m.role, vOpashka: vPool.has(m.id) }));
}

/** Може ли да даде лийда на друг човек или по ротацията: само Ивайло и мениджърът (не консултантът). */
export function mozheDaIzbira(kto: Kto): boolean {
  if (kto.kind === "owner") return true;
  return kto.member.role === "manager" && !isKonsultant(kto.member);
}

export type Reshenie = { vid: "chovek"; kandidat: Kandidat } | { vid: "rotacia" } | { vid: "greshka"; greshka: string };

/**
 * Кой става собственик на новия лийд.
 *  - Ивайло и мениджърът: празно или „rotacia“ → по ротацията; id → точно този човек (ако поема лийдове).
 *  - Сетърът и клоузърът: винаги те самите. Чужд id от формата се отказва — сървърът не вярва на бутона.
 *    Човек без опашка и без „💼 Продажби“ (рядко — махнато „Звънене“) → по ротацията, за да не изпадне.
 */
export function chiyE(args: { kto: Kto; aktyorId: string | null; izbor: string | null | undefined; kandidati: readonly Kandidat[] }): Reshenie {
  const izbor = chist(args.izbor);
  if (mozheDaIzbira(args.kto)) {
    if (!izbor || izbor === ROTACIA) return { vid: "rotacia" };
    const k = args.kandidati.find((x) => x.id === izbor);
    return k ? { vid: "chovek", kandidat: k } : { vid: "greshka", greshka: "Този човек не поема лийдове — избери друг или „по ротацията“." };
  }
  if (izbor && izbor !== args.aktyorId) return { vid: "greshka", greshka: "Само Ивайло и мениджърът дават лийд на друг човек — твоят остава при теб." };
  const az = args.kandidati.find((x) => x.id === args.aktyorId);
  return az ? { vid: "chovek", kandidat: az } : { vid: "rotacia" };
}

/**
 * Полетата на картона за избрания човек: `routed_to` — в чия опашка излиза
 * (само ако има опашка; клоузър без „Звънене“ не е в кръга и лийдът му остава за
 * обаждане при сетъра, както всеки картон без човек); клоузърът и го води (`owner_id`) —
 * така стои в неговите „💼 Продажби“ и в „Лийдове“ като „води X“.
 * `routed_at` нарочно НЕ се пипа: ръчният лийд не мести реда на ротацията.
 */
export function poletaZaChovek(k: Pick<Kandidat, "id" | "rolya" | "vOpashka">): { routed_to: string | null; owner_id: string | null } {
  return { routed_to: k.vOpashka ? k.id : null, owner_id: k.rolya === "sales" ? k.id : null };
}

/** Писмо „нов човек за звънене“ — само ако лийдът е даден на ДРУГ човек с опашка (на себе си не си пишеш). */
export function uvedomiChoveka(kandidat: Pick<Kandidat, "id" | "vOpashka"> | null | undefined, aktyorId: string | null): boolean {
  return !!kandidat && kandidat.vOpashka && kandidat.id !== aktyorId;
}

// ── 4. Какво пише в картона ─────────────────────────────────────────────────

/** contacts.notes на новия картон — стои на картата в опашката („📝“ под името). */
export function belezhkaNaKartona(a: { aktyor: string; danni: Pick<NovLiidDanni, "otkade" | "belezhka"> }): string {
  const red = `➕ Добавен на ръка от ${a.aktyor} · ${otkadeLabel(a.danni.otkade) ?? a.danni.otkade}`;
  return a.danni.belezhka ? `${red}\n${a.danni.belezhka}` : red;
}

export interface AktivnostRed {
  activity_type: string;
  title: string;
  body: string | null;
  metadata: Record<string, unknown>;
}

/** Активността „➕ Добавен на ръка от <име> · <откъде>“ — носи продукта (за чипа 🏢/🎓) и кой го добави. */
export function aktivnostDobaven(a: {
  aktyor: string;
  aktyorId: string | null;
  aktyorSlug: string;
  danni: NovLiidDanni;
  /** при кого отиде (името) и как */
  pri: string | null;
  priId: string | null;
  poRotacia: boolean;
}): AktivnostRed {
  const otkade = otkadeLabel(a.danni.otkade) ?? a.danni.otkade;
  const body = [
    `За: ${PRODUKT_INFO[a.danni.produkt].label}`,
    `Откъде: ${otkade}`,
    a.danni.firma ? `Фирма / бизнес: ${a.danni.firma}` : null,
    a.pri ? `Чий е: ${a.pri}${a.poRotacia ? " (по ротацията)" : ""}` : "Чий е: никой от екипа (няма кой да поеме)",
    a.danni.belezhka ? `Бележка: ${a.danni.belezhka}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  return {
    activity_type: RUCHEN_AKTIVNOST,
    title: `➕ Добавен на ръка от ${a.aktyor} · ${otkade}`,
    body,
    metadata: {
      team: true,
      ruchno: true,
      produkt: a.danni.produkt,
      otkade: a.danni.otkade,
      team_member_id: a.aktyorId,
      team_member_slug: a.aktyorSlug,
      dobavi: a.aktyor,
      to_member_id: a.priId,
      to_name: a.pri,
      po_rotacia: a.poRotacia,
      note: a.danni.belezhka,
    },
  };
}

/**
 * „📝 Добави бележката към него“ — при дубликат. Същата бележка като „Само бележка“ от
 * картата (activity `note`, „Бележка от <име>“), за да излезе в „📝 История на разговорите“.
 */
export function belezhkaKamStar(a: {
  aktyor: string;
  aktyorId: string | null;
  aktyorSlug: string;
  otkade: string | null | undefined;
  belezhka: string | null | undefined;
}): AktivnostRed | null {
  const b = String(a.belezhka ?? "").trim().slice(0, MAX_BELEZHKA);
  const o = otkadeLabel(a.otkade);
  if (!b && !o) return null;
  return {
    activity_type: "note",
    title: `Бележка от ${a.aktyor}`,
    body: [o ? `➕ Пак дойде при нас · ${o}` : null, b || null].filter(Boolean).join("\n"),
    metadata: {
      team: true,
      team_member_id: a.aktyorId,
      team_member_slug: a.aktyorSlug,
      outcome: "note",
      note: b || null,
      ruchno_dubl: true,
      otkade: eOtkade(a.otkade) ? a.otkade : null,
    },
  };
}

/** Студената фирма няма активности — бележката отива най-отгоре в last_note (старото остава отдолу). */
export function belezhkaZaStuden(a: { staro: string | null | undefined; aktyor: string; koga: string; otkade: string | null | undefined; belezhka: string | null | undefined }): string | null {
  const b = String(a.belezhka ?? "").trim();
  const o = otkadeLabel(a.otkade);
  if (!b && !o) return null;
  const red = `📝 ${a.koga} · ${a.aktyor}${o ? ` · ${o}` : ""}${b ? `: ${b}` : ""}`;
  const staro = String(a.staro ?? "").trim();
  return (staro ? `${red}\n${staro}` : red).slice(0, MAX_BELEZHKA);
}
