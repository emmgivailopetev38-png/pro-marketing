/**
 * Имейл маркетинг v2 (11.12.2026) — общите правила на потоците по аудитории.
 * Спецификацията: „Маркетинг/Имейл маркетинг/spec-nurture-v2-2026-12-11.md“.
 *
 * Две аудитории, два подателя, различни текстове:
 *   🏢 `ai_avtomatizacii` — фирмите. Подател `sendEmail` (ivailo@promarketing.pw).
 *   🎓 `programa` — хората за „Пари с AI“. Подател `prati()` (ivailo@ivailopetev.com).
 *
 * Флагът `NURTURE_V2`:
 *   • празно / `off` — новите текстове и пътеки НЕ тръгват. 🏢 получава старите
 *     писма (с поправените бъгове), 🎓 НЕ получава нищо от студената и топлата —
 *     пауза, вместо писма за фирми до хора, които искат програмата.
 *   • `on` — всичко ново. Пуска се само след „пускай“ от Ивайло.
 *
 * Чист файл (без база, без "server-only") — тестове и прегледът го четат направо.
 */
import { bezAvtomatiki } from "@/lib/leads/afiliat";
import { KAMPANIA_IZVOR } from "@/lib/team/kampania-rules";
import { firstStepForForm, LEAD_SEQUENCE, LEAD_SOURCES, VOICE_LEAD_SEQUENCE } from "./lead-steps";
import { WARM_SEQUENCE, WARM_TRACKS, type WarmTrack } from "./warm-steps";
import {
  D_9DUMI_FIRMA,
  S1_DOKAZATELSTVA,
  S1B_ISTORIYA,
  TRACK_NE_VDIGNA_FIRMA,
  TRACK_NEYAVIL_FIRMA,
  WARM_PROOF_FIRMA,
  W_KRAJ_FIRMA,
  temaSIme,
} from "./steps-firmi-v2";
import {
  D_9DUMI_PROGRAMA,
  PROGRAMA_COLD,
  PROGRAMA_WARM,
  TRACK_GOVORILI_PROGRAMA,
  TRACK_NE_VDIGNA_PROGRAMA,
  TRACK_NEYAVIL_PROGRAMA,
  W_KRAJ_PROGRAMA,
} from "./steps-programa";
import type { SeqProdukt, SequenceStep } from "./sequence-layout";

/* ═══════════════════════════════ флагът ═══════════════════════════════ */

/** `NURTURE_V2=on` пуска новите текстове и пътеки. Всичко друго = изключено. */
export function nurtureV2(value: string | null | undefined = process.env.NURTURE_V2): boolean {
  return (value ?? "").trim().toLowerCase() === "on";
}

/* ═══════════════════════════════ числата ═══════════════════════════════ */

const HOUR = 3_600_000;
const DAY = 86_400_000;

/** Най-много едно автоматично писмо на човек за ~20 ч — от всички потоци заедно. */
export const MIN_HOURS_BETWEEN = 20;
/** Таван на автоматичните писма на ден за един подател (🏢 promarketing.pw никога не е минавал ~45/ден). */
export const DAILY_CAP: Record<SeqProdukt, number> = { ai_avtomatizacii: 60, programa: 60 };
/** Таван на топлия кръг за едно пускане — 🏢 25 → 35, 🎓 отделно 40. */
export const WARM_MAX_PER_RUN: Record<SeqProdukt, number> = { ai_avtomatizacii: 35, programa: 40 };
/** Писмото от 9 думи (D) — до 15 на ден на аудитория, за да не тръгне вълна от стари адреси наведнъж. */
export const D_PER_DAY = 15;
/** Отговорил → топлата мълчи 14 дни (разговорът е при човек, не при машина). */
export const REPLY_PAUSE_DAYS = 14;
/** D: без допир от 45 до 180 дни. */
export const D_MIN_DAYS = 45;
export const D_MAX_DAYS = 180;
/** Залез: 120 дни в кръга без никаква реакция → „да продължа ли да ти пиша?“ и край. */
export const SUNSET_DAYS = 120;
/** 🎓 без съгласие: само пътеките до 30 дни след първия допир, после 9-те думи и край. */
export const PROGRAMA_NO_CONSENT_DAYS = 30;

/* ═══════════════════════════════ аудиторията ═══════════════════════════════ */

export type Audience = SeqProdukt;

export const AUDIENCE_LABEL: Record<Audience, string> = {
  ai_avtomatizacii: "🏢 фирми",
  programa: "🎓 програма",
};

const FIRMI_SOURCES: readonly string[] = LEAD_SOURCES;
/** 🎓 студената: формите на /konsultacia и /programa (+ Meta формата за програмата). НЕ уебинарите — те имат „след уебинара“. */
export const PROGRAMA_COLD_SOURCES: readonly string[] = ["konsultacia", "programa"];

/**
 * Без автоматични писма от нас: вписаните на ръка и от афилиейт (bezAvtomatiki) и лийдовете от
 * въпросника на кампанията (source „kampania“, 02.01.2027). На тях им звъни екипът, а писмата
 * към тях са на маркетинг екипа, който води кампанията.
 */
export function bezPisma(source: string | null | undefined): boolean {
  return bezAvtomatiki(source) || source === KAMPANIA_IZVOR;
}

/**
 * На коя аудитория пишем. Продуктът е от `produktZaKontakti` (последната заявка
 * печели). Неизвестен → 🏢 само ако е дошъл от meta_lead / website_form / voice_web;
 * иначе никой (личните контакти от Хермес, ръчните — не са лийдове).
 * Вписаните на ръка от екипа („➕ Нов лийд“, ekip_ruchno) — никога: на тях им звъни човекът,
 * който ги е довел, без автоматични писма (11.12.2026). Същото за препоръчаните от афилиейт
 * и за лийдовете от страницата на кампанията (виж bezPisma).
 */
export function audienceFor(produkt: string | null | undefined, source: string | null | undefined): Audience | null {
  if (bezPisma(source)) return null;
  if (produkt === "ai_avtomatizacii" || produkt === "programa") return produkt;
  if (PROGRAMA_COLD_SOURCES.includes(source ?? "")) return "programa";
  return FIRMI_SOURCES.includes(source ?? "") ? "ai_avtomatizacii" : null;
}

/* ═══════════════════════════════ студената (A) ═══════════════════════════════ */

/** Първото писмо на 🏢 лийд при v2: лийд магнитът и гласовата реклама пазят своите, останалите — доказателствата. */
export function firstColdStepFirmi(source: string | null | undefined, formId: string | null | undefined, v2: boolean): SequenceStep {
  if (source === "voice_web") return VOICE_LEAD_SEQUENCE[0];
  const byForm = source === "meta_lead" ? firstStepForForm(formId) : LEAD_SEQUENCE[0];
  if (!v2) return byForm;
  return byForm.variant ? byForm : S1_DOKAZATELSTVA;
}

/** 🏢 студената при v2: A0 · A1 (историята, ден 1) · s2 d3 · s3 d7 · s4 d11. */
export function coldStepsFirmi(source: string | null | undefined, formId: string | null | undefined, v2: boolean): SequenceStep[] {
  const first = firstColdStepFirmi(source, formId, v2);
  const rest = LEAD_SEQUENCE.slice(1);
  return v2 ? [first, S1B_ISTORIYA, ...rest] : [first, ...rest];
}

export type ColdPlan = { audience: Audience; steps: SequenceStep[] } | { skip: string };

/**
 * Коя студена поредица получава човекът — или защо никоя.
 *   🏢: източник meta_lead / website_form / voice_web.
 *   🎓: само при v2; източник konsultacia / programa или Meta форма за програмата.
 *       Уебинарите — никога (имат си „след уебинара“). Без v2 — пауза, никога текстове за фирми.
 */
export function coldPlan(args: {
  source: string | null | undefined;
  produkt?: string | null;
  formId?: string | null;
  v2: boolean;
}): ColdPlan {
  const source = args.source ?? "";
  const audience = audienceFor(args.produkt, source);
  if (!audience) return { skip: "no_audience" };
  if (audience === "programa") {
    if (!args.v2) return { skip: "programa_paused" };
    if (source.startsWith("uebinar")) return { skip: "uebinar" };
    if (!PROGRAMA_COLD_SOURCES.includes(source) && source !== "meta_lead") return { skip: "not_cold_source" };
    return { audience, steps: PROGRAMA_COLD };
  }
  if (!FIRMI_SOURCES.includes(source)) return { skip: "not_cold_source" };
  return { audience, steps: coldStepsFirmi(source, args.formId, args.v2) };
}

/**
 * Писмото, което е дошло на ред: ПЪРВОТО непратено, чийто срок е настъпил
 * (не последното — ако един ден кронът не мине, междинното писмо не се губи,
 * бъг 6 от одита). И поне 20 ч след предишното автоматично писмо от който и да е поток.
 */
export function dueColdStep(args: {
  steps: readonly SequenceStep[];
  ageDays: number;
  sentKeys?: ReadonlySet<string>;
  hoursSinceLastEmail?: number | null;
}): SequenceStep | null {
  const h = args.hoursSinceLastEmail;
  if (h !== null && h !== undefined && h < MIN_HOURS_BETWEEN) return null;
  const sent = args.sentKeys ?? new Set<string>();
  return args.steps.find((s) => s.afterDays <= args.ageDays && !sent.has(s.key)) ?? null;
}

/* ═══════════════════════════════ топлият кръг (v2) ═══════════════════════════════ */

/** Подреждането по приоритет: оферта > презентация > не се яви > говорили > не вдигна > обща. */
export const TRACK_PRIORITY: readonly WarmTrack[] = ["oferta", "prezentacia", "neyavil", "govorili", "ne_vdigna", "obshta"];

const OFFER_STAGES = new Set(["offer_sent", "negotiating"]);
const OFFER_STATUSES = new Set(["sent_offer", "sent_proforma", "ready_to_close"]);
const PREZ_STAGES = new Set(["presentation_sent"]);
const PREZ_STATUSES = new Set(["sent_presentation"]);

/**
 * Пътеката при v2. „Говорили“ иска ИСТИНСКИ разговор (razgovor-rules.ts) —
 * писмото започва с „радвам се, че се чухме“. Звънили, без никой да вдигне → „не вдигна“.
 * Записан, не дошъл, без нов час → „не се яви“. Загубен, който никога не е
 * вдигнал → само „не вдигна“ (и 9-те думи) — „не сега“ от човек, с когото не сме
 * говорили, е наша преценка, не негова.
 */
export function warmTrackV2(
  c: { stage: string; followup_status: string | null },
  s: { talked: boolean; calls: number; noShowOpen: boolean; lostNeverTalked?: boolean }
): WarmTrack {
  if (s.lostNeverTalked) return "ne_vdigna";
  const fs = c.followup_status ?? "";
  if (c.stage === "lost" || fs === "not_interested") return "obshta";
  if (OFFER_STAGES.has(c.stage) || OFFER_STATUSES.has(fs)) return "oferta";
  if (PREZ_STAGES.has(c.stage) || PREZ_STATUSES.has(fs)) return "prezentacia";
  if (s.noShowOpen) return "neyavil";
  if (s.talked) return "govorili";
  if (s.calls > 0) return "ne_vdigna";
  return "obshta";
}

/** Пътеките за 🏢 — старите три + двете нови. */
export const TRACKS_FIRMI: Record<WarmTrack, SequenceStep[]> = {
  oferta: WARM_TRACKS.oferta,
  prezentacia: WARM_TRACKS.prezentacia,
  govorili: WARM_TRACKS.govorili,
  neyavil: TRACK_NEYAVIL_FIRMA,
  ne_vdigna: TRACK_NE_VDIGNA_FIRMA,
  obshta: [],
};

/** Пътеките за 🎓. Оферта и презентация за програмата нямат писма — там води клоузърът лично. */
export const TRACKS_PROGRAMA: Record<WarmTrack, SequenceStep[] | null> = {
  oferta: null,
  prezentacia: null,
  govorili: TRACK_GOVORILI_PROGRAMA,
  neyavil: TRACK_NEYAVIL_PROGRAMA,
  ne_vdigna: TRACK_NE_VDIGNA_PROGRAMA,
  obshta: [],
};

/**
 * 🏢 общият кръг при v2: старите w1…w10 с видео доказателствата вмъкнати —
 * w2b след w2, w4b след w4 (по номера в ключа). Без номер → накрая.
 */
export function withProofs(base: readonly SequenceStep[], proofs: readonly SequenceStep[]): SequenceStep[] {
  const out = [...base];
  for (const p of proofs) {
    const m = /^w(\d+)b_/.exec(p.key);
    const at = m ? out.findIndex((s) => s.key.startsWith(`w${m[1]}_`)) : -1;
    if (at >= 0) out.splice(at + 1, 0, p);
    else out.push(p);
  }
  return out;
}

export const WARM_GENERAL_FIRMI_V2: SequenceStep[] = withProofs(WARM_SEQUENCE, WARM_PROOF_FIRMA);

/** 9-те думи (D) по аудитория. 🎓 g5 от студената е СЪЩОТО писмо — който го е получил, не получава второ. */
export const NINE_WORDS: Record<Audience, SequenceStep> = { ai_avtomatizacii: D_9DUMI_FIRMA, programa: D_9DUMI_PROGRAMA };
export const NINE_WORD_KEYS: Record<Audience, readonly string[]> = {
  ai_avtomatizacii: [D_9DUMI_FIRMA.key],
  programa: [D_9DUMI_PROGRAMA.key, ...PROGRAMA_COLD.filter((s) => /9dumi/.test(s.key)).map((s) => s.key)],
};
/** Ключовете на D (реактивацията) — за тавана от 15 на ден. */
export const D_KEYS: readonly string[] = [D_9DUMI_FIRMA.key, D_9DUMI_PROGRAMA.key];
/** Залезът по аудитория. */
export const SUNSET_STEP: Record<Audience, SequenceStep> = { ai_avtomatizacii: W_KRAJ_FIRMA, programa: W_KRAJ_PROGRAMA };
/** C1 — първото писмо след „не се яви“: по заявката, тръгва и в събота/неделя. */
export const C1_KEYS: readonly string[] = [TRACK_NEYAVIL_FIRMA[0]?.key, TRACK_NEYAVIL_PROGRAMA[0]?.key].filter(Boolean) as string[];

/** Ключовете на топлия кръг (без 9-те думи от студената) — за „топлата пое, студената спира“. */
export const WARM_KEYS: ReadonlySet<string> = new Set(
  [
    ...WARM_TRACKS.govorili,
    ...WARM_TRACKS.prezentacia,
    ...WARM_TRACKS.oferta,
    ...WARM_GENERAL_FIRMI_V2,
    ...TRACK_NEYAVIL_FIRMA,
    ...TRACK_NE_VDIGNA_FIRMA,
    ...TRACK_GOVORILI_PROGRAMA,
    ...TRACK_NEYAVIL_PROGRAMA,
    ...TRACK_NE_VDIGNA_PROGRAMA,
    ...PROGRAMA_WARM,
    D_9DUMI_FIRMA,
    D_9DUMI_PROGRAMA,
    W_KRAJ_FIRMA,
    W_KRAJ_PROGRAMA,
  ].map((s) => s.key)
);

/** Потокът на едно писмо — за сутрешния отчет и тага в Resend. */
export type Flow = "studena" | "pateka" | "krag" | "d9" | "kraj";

export const FLOW_LABEL: Record<Flow, string> = {
  studena: "студена",
  pateka: "пътека",
  krag: "кръг",
  d9: "9 думи",
  kraj: "залез",
};

export function warmFlowOf(stepKey: string, track: WarmTrack, audience: Audience): Flow {
  if (D_KEYS.includes(stepKey) || NINE_WORD_KEYS[audience].includes(stepKey)) return "d9";
  if (stepKey === SUNSET_STEP[audience].key) return "kraj";
  const tracks = audience === "programa" ? TRACKS_PROGRAMA[track] : TRACKS_FIRMI[track];
  if (tracks?.some((s) => s.key === stepKey)) return "pateka";
  return "krag";
}

/**
 * Линкът за съгласие („Да, пращай ми“) — само в 🎓 писмата по заявката (студената и
 * пътеките) до хора, които още не са казали „да“. Не в 🏢, не в 9-те думи и залеза
 * (там няма линкове), не ако вече е дал съгласие.
 */
export function wantsConsentLink(args: { audience: Audience; consent: boolean; flow: Flow; step?: SequenceStep }): boolean {
  if (args.step && isNineWordStep(args.step)) return false;
  return args.audience === "programa" && !args.consent && (args.flow === "studena" || args.flow === "pateka");
}

/**
 * Писмото от 9 думи (g5, последното на „не вдигна“ / „не се яви“, D): един въпрос,
 * без нито един линк — и без „Да, пращай ми“ отдолу. Познава се по темата: при
 * него темата е самото име (temaSIme, steps-firmi-v2.ts) — така списъкът живее на
 * едно място, при текстовете.
 */
const NAME_PROBE = "\u2063probe";
export function isNineWordStep(step: SequenceStep): boolean {
  return temaSIme(step, NAME_PROBE) === NAME_PROBE;
}

/** Всички писма от 9 думи (и в пътеките, и g5, и D) — за „загубеният получава само едно такова“. */
export const ALL_NINE_WORD_KEYS: ReadonlySet<string> = new Set(
  [
    ...TRACK_NE_VDIGNA_FIRMA,
    ...TRACK_NEYAVIL_FIRMA,
    ...TRACK_NE_VDIGNA_PROGRAMA,
    ...TRACK_NEYAVIL_PROGRAMA,
    ...PROGRAMA_COLD,
    D_9DUMI_FIRMA,
    D_9DUMI_PROGRAMA,
  ]
    .filter(isNineWordStep)
    .map((x) => x.key)
);

/**
 * Ключът на писмото от линка (`?v=s1_lichno`, bookingLink в sequence-layout.ts), който
 * формите пращат обратно — за да се мери кое писмо води до заявка/час. Само кратък
 * ключ от латиница, цифри и `_.:-`; всичко друго → null (не чупи заявката).
 */
export function emailKeyFromParam(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  return /^[\w.:-]{1,64}$/.test(s) ? s : null;
}

/* ═══════════════════════════════ времето в София ═══════════════════════════════ */

const TZ = "Europe/Sofia";

function sofiaParts(t: number): { y: number; m: number; d: number; h: number; mi: number; s: number; wd: string } {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(t))) p[x.type] = x.value;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second, wd: p.weekday };
}

/** Събота или неделя в София — топлата не пише (писмата по заявката — винаги). */
export function isWeekendSofia(t: number): boolean {
  const wd = sofiaParts(t).wd;
  return wd === "Sat" || wd === "Sun";
}

/** Полунощ в София за деня на `t` (UTC мс) — началото на дневния таван. */
export function sofiaDayStart(t: number): number {
  const p = sofiaParts(t);
  const guess = Date.UTC(p.y, p.m - 1, p.d);
  const offsetAt = (x: number) => {
    const q = sofiaParts(x);
    return Date.UTC(q.y, q.m - 1, q.d, q.h, q.mi, q.s) - Math.floor(x / 1000) * 1000;
  };
  let start = guess - offsetAt(guess);
  const again = guess - offsetAt(start);
  if (again !== start) start = again;
  return start;
}

/** Часове от последното ни писмо (null = никога). */
export function hoursSince(lastEmailAt: number | null | undefined, now: number): number | null {
  return lastEmailAt ? (now - lastEmailAt) / HOUR : null;
}

export { DAY as NURTURE_DAY_MS };
