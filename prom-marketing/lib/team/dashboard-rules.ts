/**
 * „Табло“ (/ekip/dashboard) — правилата. Чисти функции, без база и без "server-only":
 * страницата, тестовете и (ако потрябва) кроновете смятат по едно и също.
 *
 * Формата на изхода е в dashboard-types.ts (единственият източник на истина за
 * компонентите). Четенето от базата е в dashboard.ts.
 *
 * Защо обажданията минават през splitByPerson + callStats: числата на таблото
 * трябва да са СЪЩИТЕ като в „Напредък“ — иначе Рей вижда 412 набирания тук и
 * 398 там и спира да вярва и на двете.
 */
import { dayKey } from "@/lib/contacts/followup";
import { sofiaLocalToIso } from "./time";
import { shiftMonth } from "./po-dni-rules";
import {
  OWNER_REF,
  actedAt,
  actorOf,
  callStats,
  ratePct,
  splitByPerson,
  type CallStats,
  type NapredakActivity,
  type PersonRef,
} from "./napredak-rules";
import type { Buker, Izhod } from "./sreshti-filtar-rules";
import type { Produkt } from "@/lib/leads/produkt";
import { eRuchenLiid } from "@/lib/leads/ruchen";
import {
  DASH_GRUPIRANE,
  DASH_PERIODI,
  DASH_PERIOD_DEFAULT,
  DASH_PERIOD_LABEL,
  DASH_PROIZHODI,
  DASH_PROIZHOD_LABEL,
  type Dashboard,
  type DashChovek,
  type DashCloserRed,
  type DashDenRed,
  type DashGrupirane,
  type DashKpi,
  type DashPeriod,
  type DashPeriodKey,
  type DashProizhod,
  type DashProzorec,
  type DashSetterRed,
  type DashShowRed,
  type DashSreshti,
  type DashStapka,
} from "./dashboard-types";

// ── Дните по София ──────────────────────────────────────────────────────────

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MESECI_KRATKO = ["яну", "фев", "мар", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"];
const MESECI = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];
const DNI_KRATKO = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];
/**
 * Денят, от който почва „От началото“, ако базата не е подала първия си запис
 * (първият картон в CRM-а е от 23.05.2026). Страницата подава истинския (nachaloNaBiznesa).
 */
export const NACHALO_PODRAZBIRANE = "2026-05-23";

/** Над толкова дни „По дни“ е само по месец. */
export const MAX_DNI_PO_DEN = 366;

/** „2026-12-10“ + n дни → ключ (календарна аритметика, без часови зони). */
function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Колко дни има от a до b включително. */
function daysIncl(a: string, b: string): number {
  const ua = Date.parse(`${a}T00:00:00Z`);
  const ub = Date.parse(`${b}T00:00:00Z`);
  return Math.round((ub - ua) / 86_400_000) + 1;
}

function validDay(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  if (!DAY_RE.test(s)) return null;
  // 2026-02-31 минава регулярния израз — проверката е, че денят съществува.
  return addDays(s, 0) === s ? s : null;
}

/**
 * Полунощ в София за деня. НЕ sofiaDayStart от napredak-rules: той взима
 * отместването по обяд, а в дните на смяната на часа (25.10, 28.03) полунощта е
 * още в старото време — излиза с час отместване. sofiaLocalToIso проверява два пъти.
 */
function dayStartMs(key: string): number {
  const iso = sofiaLocalToIso(`${key}T00:00`);
  return iso ? Date.parse(iso) : Date.parse(`${key}T00:00:00Z`);
}

/** Последната милисекунда на деня (включително) — 23:59:59.999 по София. */
function dayEndMs(key: string): number {
  return dayStartMs(addDays(key, 1)) - 1;
}

function lastDayOfMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function weekday(key: string): number {
  return new Date(`${key}T12:00:00Z`).getUTCDay();
}

/** Понеделникът на седмицата на деня. */
function mondayOf(key: string): string {
  return addDays(key, -((weekday(key) + 6) % 7));
}

function kratko(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MESECI_KRATKO[m - 1]}`;
}

/** „ср 10 дек“ · „4 – 10 дек“ · „27 ное – 3 дек“ · „ноември“ (с година, ако не е тази). */
function opisanieOt(otDen: string, doDen: string, godina: string): string {
  const [y1, m1, d1] = otDen.split("-").map(Number);
  const [y2, m2, d2] = doDen.split("-").map(Number);
  const yr = (y: number) => (String(y) === godina ? "" : ` ${y}`);
  if (otDen === doDen) return `${DNI_KRATKO[weekday(otDen)]} ${kratko(otDen)}${yr(y1)}`;
  if (y1 === y2 && m1 === m2 && d1 === 1 && d2 === lastDayOfMonth(doDen.slice(0, 7))) return `${MESECI[m1 - 1]}${yr(y1)}`;
  if (y1 === y2 && m1 === m2) return `${d1} – ${d2} ${MESECI_KRATKO[m1 - 1]}${yr(y1)}`;
  if (y1 === y2) return `${kratko(otDen)} – ${kratko(doDen)}${yr(y1)}`;
  return `${kratko(otDen)} ${y1} – ${kratko(doDen)} ${y2}`;
}

/** „8 – 14 дек“ / „29 дек – 4 яну“ — седмицата в „По дни“, отрязана до покритите дни. */
function obhvat(ot: string, doD: string): string {
  if (ot === doD) return kratko(ot);
  if (ot.slice(0, 7) === doD.slice(0, 7)) return `${Number(ot.slice(8, 10))} – ${kratko(doD)}`;
  return `${kratko(ot)} – ${kratko(doD)}`;
}

function chasSofia(ms: number): string {
  return new Date(ms).toLocaleTimeString("bg-BG", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

/**
 * Прозорец от цели дни. `cutMs` — краят на свършената работа (сега или „същият час“
 * в предишния период); без него — краят на последния ден.
 */
function prozorec(otDen: string, doDen: string, cutMs?: number): DashProzorec {
  const from = dayStartMs(otDen);
  const end = dayEndMs(doDen);
  const to = cutMs === undefined ? end : Math.max(from, Math.min(end, cutMs));
  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    toEnd: new Date(end).toISOString(),
    otDen,
    doDen,
    dni: daysIncl(otDen, doDen),
  };
}

// ── Периодът ────────────────────────────────────────────────────────────────

type Param = string | string[] | null | undefined;
const one = (v: Param): string => (Array.isArray(v) ? v[0] ?? "" : v ?? "").trim();

/** ?p= → ключ; непознатото → DASH_PERIOD_DEFAULT. „izbor“ идва само от ?ot=&do= (виж dashPeriod). */
export function parseDashPeriod(v: Param): DashPeriodKey {
  const s = one(v);
  return (DASH_PERIODI as readonly string[]).includes(s) ? (s as DashPeriodKey) : DASH_PERIOD_DEFAULT;
}

/**
 * Текущият и предишният прозорец. Сравнението е „същото със същото“: днес до 14:00
 * срещу вчера до 14:00, този месец до 10-ти 14:00 срещу миналия до 10-ти 14:00 —
 * иначе всеки незавършен период изглежда като срив.
 */
export function dashPeriod(a: { p?: string | null; ot?: string | null; do?: string | null; now: Date; nachalo?: string | null }): DashPeriod {
  const nowMs = a.now.getTime();
  const dnes = dayKey(a.now);
  const godina = dnes.slice(0, 4);
  // Колко е минало от полунощ днес — „същият час“ в предишния ден/месец.
  const izminalo = nowMs - dayStartMs(dnes);
  const sashtiyaChas = (den: string) => dayStartMs(den) + izminalo;

  let key: DashPeriodKey = parseDashPeriod(a.p);
  let sega: DashProzorec;
  let predi: DashProzorec;

  const ot = validDay(a.ot);
  let doD = validDay(a.do);
  if (ot && doD && ot <= doD && ot <= dnes) {
    if (doD > dnes) doD = dnes;
    // Без таван (15.12.2026): всяко число трябва да може да се проследи до началото на бизнеса,
    // но не по-назад от него (иначе ?ot=1900-01-01 прави десетки хиляди празни дни).
    const nachalo = validDay(a.nachalo) ?? NACHALO_PODRAZBIRANE;
    const otD = ot < nachalo ? nachalo : ot;
    if (otD > doD) doD = otD;
    key = "izbor";
    const n = daysIncl(otD, doD);
    sega = prozorec(otD, doD, nowMs);
    // Ако периодът стига до днес, днешният ден е недовършен → и предишният се реже на същия час.
    predi = prozorec(addDays(otD, -n), addDays(otD, -1), doD === dnes ? sashtiyaChas(addDays(otD, -1)) : undefined);
  } else {
    switch (key) {
      case "dnes": {
        const vchera = addDays(dnes, -1);
        sega = prozorec(dnes, dnes, nowMs);
        predi = prozorec(vchera, vchera, sashtiyaChas(vchera));
        break;
      }
      case "vchera": {
        const v = addDays(dnes, -1);
        const pv = addDays(dnes, -2);
        sega = prozorec(v, v);
        predi = prozorec(pv, pv);
        break;
      }
      case "mesec": {
        const mesec = dnes.slice(0, 7);
        const minal = shiftMonth(mesec, -1);
        const den = Number(dnes.slice(8, 10));
        const posleden = lastDayOfMonth(minal);
        sega = prozorec(`${mesec}-01`, dnes, nowMs);
        if (den <= posleden) {
          const doP = `${minal}-${String(den).padStart(2, "0")}`;
          predi = prozorec(`${minal}-01`, doP, sashtiyaChas(doP));
        } else {
          // 31 март срещу февруари: целият февруари.
          predi = prozorec(`${minal}-01`, `${minal}-${String(posleden).padStart(2, "0")}`);
        }
        break;
      }
      case "minal": {
        const minal = shiftMonth(dnes.slice(0, 7), -1);
        const predMinal = shiftMonth(minal, -1);
        sega = prozorec(`${minal}-01`, `${minal}-${String(lastDayOfMonth(minal)).padStart(2, "0")}`);
        predi = prozorec(`${predMinal}-01`, `${predMinal}-${String(lastDayOfMonth(predMinal)).padStart(2, "0")}`);
        break;
      }
      case "vsichko": {
        // „От началото“: от първия запис в базата до сега; преди — същият брой дни преди него.
        let otD = validDay(a.nachalo) ?? NACHALO_PODRAZBIRANE;
        if (otD > dnes) otD = dnes;
        const n = daysIncl(otD, dnes);
        sega = prozorec(otD, dnes, nowMs);
        predi = prozorec(addDays(otD, -n), addDays(otD, -1), sashtiyaChas(addDays(otD, -1)));
        break;
      }
      default: {
        // 7d / 30d / 90d — последните N дни ВКЛЮЧИТЕЛНО днес; преди — N цели дни преди тях.
        const n = key === "30d" ? 30 : key === "90d" ? 90 : 7;
        if (key !== "30d" && key !== "90d") key = "7d";
        const otD = addDays(dnes, -(n - 1));
        sega = prozorec(otD, dnes, nowMs);
        // Днес е недовършен ден → и последният ден на предишния период се реже на същия час.
        predi = prozorec(addDays(otD, -n), addDays(otD, -1), sashtiyaChas(addDays(otD, -1)));
      }
    }
  }

  const prediOpis = opisanieOt(predi.otDen, predi.doDen, godina);
  const otryazan = Date.parse(predi.to) < Date.parse(predi.toEnd);
  return {
    key,
    label: DASH_PERIOD_LABEL[key],
    opisanie: opisanieOt(sega.otDen, sega.doDen, godina),
    opisaniePredi: otryazan ? `${prediOpis} · до ${chasSofia(Date.parse(predi.to))}` : prediOpis,
    sega,
    predi,
  };
}

/**
 * Прозорец от точни моменти (15.12.2026) — за „Напредък“, който брои плъзгащо „последните N × 24 ч“,
 * а не цели дни. Списъкът „Откъде идва числото“ с ?oti=&doi= брои точно в същия прозорец.
 * Предишният е със същата дължина точно преди него. null = невалидни моменти.
 */
export function dashPeriodOtMomenti(fromIso: string | null | undefined, toIso: string | null | undefined, now: Date): DashPeriod | null {
  const f = Date.parse(fromIso ?? "");
  const t = Date.parse(toIso ?? "");
  if (!Number.isFinite(f) || !Number.isFinite(t) || f > t) return null;
  const to = Math.min(t, now.getTime());
  const len = to - f;
  const w = (a: number, b: number): DashProzorec => {
    const otDen = dayKey(new Date(a));
    const doDen = dayKey(new Date(b));
    return { from: new Date(a).toISOString(), to: new Date(b).toISOString(), toEnd: new Date(b).toISOString(), otDen, doDen, dni: daysIncl(otDen, doDen) };
  };
  const sega = w(f, to);
  const predi = w(f - len - 1, f - 1);
  const godina = dayKey(now).slice(0, 4);
  const chas = (ms: number) => `${opisanieOt(dayKey(new Date(ms)), dayKey(new Date(ms)), godina)} ${chasSofia(ms)}`;
  return {
    key: "izbor",
    label: DASH_PERIOD_LABEL.izbor,
    opisanie: `${chas(f)} – ${chas(to)}`,
    opisaniePredi: `${chas(f - len - 1)} – ${chas(f - 1)}`,
    sega,
    predi,
  };
}

/** ?gr= печели, ако е валидно; иначе до 31 дни — по ден, до 120 — по седмица, нагоре — по месец. */
export function parseGrupirane(v: Param, dni: number): DashGrupirane {
  const s = one(v);
  if ((DASH_GRUPIRANE as readonly string[]).includes(s)) return s as DashGrupirane;
  if (dni <= 31) return "den";
  if (dni <= 120) return "sedmica";
  return "mesec";
}

// ── Произходът ──────────────────────────────────────────────────────────────

const SAIT_IZVORI = new Set(["website_form", "booking_site", "cal_booking", "konsultacia", "programa", "akademia", "site_chatbot", "kampania"]);

/** contacts.source → откъде е дошъл човекът (за „Идват ли на срещите“ по произход). */
export function proizhodOtIzvor(source: string | null | undefined): DashProizhod {
  const s = (source ?? "").trim().toLowerCase();
  if (!s) return "drugo";
  if (s === "meta_lead") return "reklama";
  if (eRuchenLiid(s)) return "ruchno";
  if (s.startsWith("uebinar") || s === "tombola_uebinar" || s.startsWith("razgovor")) return "uebinar";
  if (s.startsWith("voice")) return "eli";
  if (SAIT_IZVORI.has(s) || s.startsWith("sait")) return "sait";
  return "drugo";
}

// ── Входът ──────────────────────────────────────────────────────────────────

export interface DashSreshtaVhod {
  id: string;
  createdAt: string;
  scheduledAt: string;
  /** заменена от нов ред (raw_payload.moved_to) — брои се само в „премествания“ */
  moved: boolean;
  status: string;
  izhod: Izhod | null;
  buker: Buker;
  /** slug-ът на клоузъра, който я води; null = Ивайло */
  closerKey: string | null;
  produkt: Produkt | null;
  proizhod: DashProizhod;
  /** картонът на човека (contacts.id), ако се намира по телефон/имейл — за списъка „Откъде идва числото“ */
  kontaktId?: string | null;
  /** името от записването (bookings.attendee_name) */
  ime?: string | null;
}

export interface DashLiidVhod {
  id: string;
  createdAt: string;
  produkt: Produkt | null;
  proizhod: DashProizhod;
  /** contacts.full_name и contacts.source — само за списъка, не влизат в числата */
  ime?: string | null;
  izvor?: string | null;
}

export interface DashSdelkaVhod {
  at: string;
  contactId: string;
  personKey: string;
  amount: number | null;
}

export interface DashOfertaVhod {
  at: string;
  contactId: string;
  personKey: string;
}

export interface DashVhod {
  hora: DashChovek[];
  aktivnosti: NapredakActivity[];
  teamNames: string[];
  sreshti: DashSreshtaVhod[];
  liidove: DashLiidVhod[];
  sdelki: DashSdelkaVhod[];
  oferti: DashOfertaVhod[];
}

export interface DashOpcii {
  period: DashPeriod;
  now: Date;
  kto?: string | null;
  grupirane?: DashGrupirane | null;
  vizhdaPari: (c: DashChovek) => boolean;
}

// ── Помощните ───────────────────────────────────────────────────────────────

export interface W {
  from: number;
  to: number;
  toEnd: number;
}

export function msW(p: DashProzorec): W {
  return { from: Date.parse(p.from), to: Date.parse(p.to), toEnd: Date.parse(p.toEnd) };
}

/** Свършената работа: [from, to]. */
export function vRabota(iso: string, w: W): boolean {
  const t = Date.parse(iso);
  return t >= w.from && t <= w.to;
}

/** Срещите по час: [from, toEnd] — днешните по-късни също са тук (предстоят). */
export function vChas(iso: string, w: W): boolean {
  const t = Date.parse(iso);
  return t >= w.from && t <= w.toEnd;
}

export type Klasa = "provedeni" | "neDoshli" | "otmeneni" | "bezIzhod" | "predstoyat";

export function klasa(s: DashSreshtaVhod, nowMs: number): Klasa {
  switch (s.izhod) {
    case "zatvorena":
    case "oferta":
    case "pregovori": // 🤝 в преговори: дошъл и квалифициран (не е DQ)
    case "dq":
    case "provedena":
      return "provedeni";
    case "no_show":
      return "neDoshli";
    case "otmenena":
      return "otmeneni";
    default:
      return Date.parse(s.scheduledAt) > nowMs ? "predstoyat" : "bezIzhod";
  }
}

type Razbivka = Omit<DashSreshti, "premesteni" | "showRatePredi">;

function razbivka(list: readonly DashSreshtaVhod[], nowMs: number): Razbivka {
  const r = { poGrafik: 0, provedeni: 0, neDoshli: 0, otmeneni: 0, bezIzhod: 0, predstoyat: 0, showRate: null as number | null };
  for (const s of list) r[klasa(s, nowMs)] += 1;
  r.poGrafik = r.provedeni + r.neDoshli + r.bezIzhod + r.predstoyat;
  r.showRate = ratePct(r.provedeni, r.provedeni + r.neDoshli);
  return r;
}

/** Срещата „на човека“ по час: записал я е, води я, или (за Ивайло) никой клоузър не я води. */
export function negovaPoChas(s: DashSreshtaVhod, key: string): boolean {
  return s.buker.param === key || s.closerKey === key || (key === OWNER_REF.key && s.closerKey === null);
}

/** Промяната: брой → % (null при 0 преди); процент → процентни пунктове. */
function deltaZa(vid: DashKpi["vid"], value: number | null, predi: number | null): number | null {
  if (value === null || predi === null) return null;
  if (vid === "procent") return value - predi;
  if (predi === 0) return null;
  return Math.round(((value - predi) / predi) * 100);
}

function kpi(key: DashKpi["key"], label: string, vid: DashKpi["vid"], value: number | null, predi: number | null, poyasnenie: string): DashKpi {
  return { key, label, vid, value, predi, delta: deltaZa(vid, value, predi), poyasnenie, nagoreEDobre: true };
}

const PROIZHOD_RED = new Map(DASH_PROIZHODI.map((k, i) => [k, i]));

const BUKER_LABEL: Record<Exclude<Buker["vid"], "chovek" | "afiliat">, string> = {
  ivailo: "Ивайло",
  sam: "Сам · от сайта или линк",
  eli: "Ели · гласов агент",
  ekip: "Екипът · не личи кой",
};

const PRODUKT_LABEL: Record<Produkt | "drugo", string> = {
  ai_avtomatizacii: "🏢 AI автоматизации",
  programa: "🎓 Програма",
  drugo: "Не личи",
};

function showRedove(list: readonly DashSreshtaVhod[], nowMs: number, keyOf: (s: DashSreshtaVhod) => { key: string; label: string }): DashShowRed[] {
  const groups = new Map<string, { label: string; items: DashSreshtaVhod[] }>();
  for (const s of list) {
    const { key, label } = keyOf(s);
    const g = groups.get(key) ?? { label, items: [] };
    g.items.push(s);
    groups.set(key, g);
  }
  const out: DashShowRed[] = [];
  for (const [key, g] of groups) {
    const r = razbivka(g.items, nowMs);
    const sreshti = r.provedeni + r.neDoshli + r.bezIzhod + r.predstoyat;
    if (sreshti === 0) continue;
    out.push({ key, label: g.label, sreshti, provedeni: r.provedeni, neDoshli: r.neDoshli, bezIzhod: r.bezIzhod, predstoyat: r.predstoyat, showRate: r.showRate });
  }
  return out;
}

/** Сделки ÷ дошли. Сделките са по деня на спечелването → може да са от по-стари срещи; над 100 % не е процент, а „—“. */
export function zatvaryane(sdelki: number, provedeni: number): number | null {
  return sdelki > provedeni ? null : ratePct(sdelki, provedeni);
}

function broiChast(n: number, dumi: string): string | null {
  return n > 0 ? `${dumi} ${n}` : null;
}

// ── Сглобяването ────────────────────────────────────────────────────────────

/**
 * Общото смятане зад всяко число на таблото — изнесено (15.12.2026, „Откъде идва числото“),
 * за да вадят buildDashboard и списъкът /ekip/spisak редовете от ЕДНИ И СЪЩИ функции:
 * бройката в списъка е бройката в плочката по построение, не по съвпадение.
 */
export interface DashKontekst {
  nowMs: number;
  sega: W;
  predi: W;
  byKey: Map<string, DashChovek>;
  kto: DashChovek | null;
  ktoKey: string | null;
  /** обажданията по човек (splitByPerson — като в „Напредък“) */
  split: Map<string, NapredakActivity[]>;
  aktZa: (key: string | null) => NapredakActivity[];
  statsZa: (key: string | null, w: W) => CallStats;
  /** обаждания към човек, когото някой от екипа вече е търсил по-рано */
  followUp: Set<NapredakActivity>;
  /** срещите без заменените (преместените) */
  zhivi: DashSreshtaVhod[];
  premesteni: DashSreshtaVhod[];
  zapisaniZa: (key: string | null, w: W) => DashSreshtaVhod[];
  poChasZa: (key: string | null, w: W, list?: readonly DashSreshtaVhod[]) => DashSreshtaVhod[];
  liidoveV: (w: W) => DashLiidVhod[];
  sdelkiZa: (key: string | null, w: W) => DashSdelkaVhod[];
  ofertiZa: (key: string | null, w: W) => DashOfertaVhod[];
  /** чий ред в „EOD · клоузъри“ е срещата (непознатият клоузър → Ивайло) */
  closerNa: (s: DashSreshtaVhod) => string;
}

export function dashKontekst(vhod: DashVhod, o: Pick<DashOpcii, "period" | "now" | "kto">): DashKontekst {
  const nowMs = o.now.getTime();
  const period = o.period;
  const sega = msW(period.sega);
  const predi = msW(period.predi);

  const byKey = new Map(vhod.hora.map((c) => [c.key, c]));
  const kto = o.kto ? byKey.get(o.kto) ?? null : null;
  const ktoKey = kto?.key ?? null;

  // ── Хората и обажданията — точно както в „Напредък“ ──
  const refs: PersonRef[] = vhod.hora.map((c) =>
    c.key === OWNER_REF.key
      ? { ...OWNER_REF, name: c.name }
      : { key: c.key, name: c.name, role: c.role, kind: "team", memberId: c.memberId }
  );
  const split = splitByPerson(vhod.aktivnosti, refs, vhod.teamNames);
  const vsichkiNashi = [...split.values()].flat();
  const aktZa = (key: string | null): NapredakActivity[] => (key ? split.get(key) ?? [] : vsichkiNashi);
  const statsZa = (key: string | null, w: W): CallStats => callStats(aktZa(key).filter((a) => vRabota(actedAt(a), w)));

  // Follow-up: обаждане към човек, когото някой от хората вече е търсил по-рано (по цялата история).
  const followUp = new Set<NapredakActivity>();
  {
    const calls = vhod.aktivnosti
      .filter((a) => a.activity_type === "call" && actorOf(a, vhod.teamNames).kind !== "auto")
      .map((a, i) => ({ a, t: Date.parse(actedAt(a)), i }))
      .sort((x, y) => x.t - y.t || x.i - y.i);
    const seen = new Set<string>();
    for (const { a } of calls) {
      if (seen.has(a.contact_id)) followUp.add(a);
      else seen.add(a.contact_id);
    }
  }

  // ── Срещите ──
  const zhivi = vhod.sreshti.filter((s) => !s.moved);
  const premesteni = vhod.sreshti.filter((s) => s.moved);
  const zapisaniZa = (key: string | null, w: W) => zhivi.filter((s) => vRabota(s.createdAt, w) && (!key || s.buker.param === key));
  const poChasZa = (key: string | null, w: W, list: readonly DashSreshtaVhod[] = zhivi) =>
    list.filter((s) => vChas(s.scheduledAt, w) && (!key || negovaPoChas(s, key)));

  const liidoveV = (w: W) => vhod.liidove.filter((l) => vRabota(l.createdAt, w));
  const sdelkiZa = (key: string | null, w: W) => vhod.sdelki.filter((d) => vRabota(d.at, w) && (!key || d.personKey === key));
  const ofertiZa = (key: string | null, w: W) => vhod.oferti.filter((d) => vRabota(d.at, w) && (!key || d.personKey === key));
  const closerNa = (s: DashSreshtaVhod) => (s.closerKey && byKey.has(s.closerKey) ? s.closerKey : OWNER_REF.key);

  return { nowMs, sega, predi, byKey, kto, ktoKey, split, aktZa, statsZa, followUp, zhivi, premesteni, zapisaniZa, poChasZa, liidoveV, sdelkiZa, ofertiZa, closerNa };
}

export function buildDashboard(vhod: DashVhod, o: DashOpcii): Dashboard {
  const period = o.period;
  const { nowMs, sega, predi, kto, ktoKey, split, aktZa, statsZa, followUp, zhivi, premesteni, zapisaniZa, poChasZa, liidoveV, sdelkiZa, ofertiZa, closerNa } =
    dashKontekst(vhod, o);

  // ── Горният ред ──
  const cs = statsZa(ktoKey, sega);
  const csP = statsZa(ktoKey, predi);
  const zap = zapisaniZa(ktoKey, sega);
  const zapP = zapisaniZa(ktoKey, predi);
  const chas = poChasZa(ktoKey, sega);
  const chasP = poChasZa(ktoKey, predi);
  const r = razbivka(chas, nowMs);
  const rP = razbivka(chasP, nowMs);
  const liid = liidoveV(sega);
  const liidP = liidoveV(predi);
  const sd = sdelkiZa(ktoKey, sega);
  const sdP = sdelkiZa(ktoKey, predi);
  const of = ofertiZa(ktoKey, sega);

  const known = cs.calls - cs.unknown;
  const knownP = csP.calls - csP.unknown;
  const vid = (v: Buker["vid"]) => zap.filter((s) => s.buker.vid === v).length;
  const ekipa = vid("chovek") + vid("ivailo") + vid("ekip");
  const b2b = liid.filter((l) => l.produkt === "ai_avtomatizacii").length;
  const prog = liid.filter((l) => l.produkt === "programa").length;
  // Ръчните („➕ Нов лийд“) влизат в „Нови лийдове“ — и преди 11.12 ги нямаше, затова се казват отделно.
  const ruchni = liid.filter((l) => l.proizhod === "ruchno").length;

  const kpis: DashKpi[] = [
    kpi("liidove", "Нови лийдове", "broi", liid.length, liidP.length, [broiChast(b2b, "🏢"), broiChast(prog, "🎓"), broiChast(ruchni, "ръчно")].filter(Boolean).join(" · ")),
    kpi("nabirania", "Набирания", "broi", cs.calls, csP.calls, `${cs.talked} разговора${cs.unknown > 0 ? ` · ${cs.unknown} без изход` : ""}`),
    kpi("vdignali", "Вдигнали", "procent", ratePct(cs.reached, known), ratePct(csP.reached, knownP), `${cs.reached} от ${known} набирания`),
    kpi(
      "zapisani",
      "Записани срещи",
      "broi",
      zap.length,
      zapP.length,
      [broiChast(ekipa, "от екипа"), broiChast(vid("sam"), "сами"), broiChast(vid("afiliat"), "от афилиейти"), broiChast(vid("eli"), "Ели")].filter(Boolean).join(" · ")
    ),
    kpi("showup", "Show-up", "procent", r.showRate, rP.showRate, `${r.provedeni} дошли от ${r.provedeni + r.neDoshli} с ясен изход`),
    kpi("sdelki", "Сделки", "broi", sd.length, sdP.length, of.length > 0 ? `${of.length} оферти` : ""),
  ];

  // ── Фунията ──
  const stapki: Array<[DashStapka["key"], string, number]> = [
    ["nabirania", "Набирания", cs.calls],
    ["vdignali", "Вдигнали", cs.reached],
    ["razgovori", "Разговори", cs.talked],
    ["zapisani", "Записани срещи", zap.length],
    ["provedeni", "Проведени срещи", r.provedeni],
    ["oferti", "Оферти", of.length],
    ["sdelki", "Сделки", sd.length],
  ];
  const funia: DashStapka[] = stapki.map(([key, label, value], i) => {
    const prev = i === 0 ? 0 : stapki[i - 1][2];
    // Записаните включват и записалите се сами от сайта → може да са повече от разговорите; тогава това не е „превръщане“.
    return { key, label, value, otPredishnata: i === 0 || prev === 0 || value > prev ? null : Math.round((100 * value) / prev) };
  });

  const sreshti: DashSreshti = {
    ...r,
    premesteni: poChasZa(ktoKey, sega, premesteni).length,
    showRatePredi: rP.showRate,
  };

  // ── Идват ли: по произход, по записал, по продукт (без отменените) ──
  const bezOtmeneni = chas.filter((s) => s.izhod !== "otmenena");
  const poProizhod = showRedove(bezOtmeneni, nowMs, (s) => ({ key: s.proizhod, label: DASH_PROIZHOD_LABEL[s.proizhod] })).sort(
    (a, b) => (PROIZHOD_RED.get(a.key as DashProizhod) ?? 99) - (PROIZHOD_RED.get(b.key as DashProizhod) ?? 99)
  );
  const poZapisvane = showRedove(bezOtmeneni, nowMs, (s) => ({
    key: s.buker.param,
    label: s.buker.vid === "chovek" || s.buker.vid === "afiliat" ? s.buker.ime : BUKER_LABEL[s.buker.vid],
  })).sort((a, b) => b.sreshti - a.sreshti || a.label.localeCompare(b.label, "bg"));
  const produktRed: Record<string, number> = { ai_avtomatizacii: 0, programa: 1, drugo: 2 };
  const poProdukt = showRedove(bezOtmeneni, nowMs, (s) => {
    const key = s.produkt ?? "drugo";
    return { key, label: PRODUKT_LABEL[key] };
  }).sort((a, b) => produktRed[a.key] - produktRed[b.key]);

  // ── По дни ──
  const covDo = period.sega.doDen;
  const covOt = period.sega.dni >= 7 ? period.sega.otDen : addDays(covDo, -13);
  const covDni = daysIncl(covOt, covDo);
  // Над година — винаги по месец, каквото и да пише в ?gr= (иначе хиляди редове „по ден“).
  const grupirane = covDni > MAX_DNI_PO_DEN ? "mesec" : o.grupirane ?? parseGrupirane(null, covDni);
  const kofaOt = (den: string): string => (grupirane === "den" ? den : grupirane === "sedmica" ? mondayOf(den) : den.slice(0, 7));
  const kofi = new Map<string, { red: DashDenRed; ot: string; do: string }>();
  for (let den = covDo; den >= covOt; den = addDays(den, -1)) {
    const k = kofaOt(den);
    const kofa = kofi.get(k);
    if (kofa) kofa.ot = den;
    else
      kofi.set(k, {
        red: { key: k, label: "", liidove: 0, liidoveB2b: 0, liidovePrograma: 0, liidoveDrugi: 0, nabirania: 0, vdignali: 0, razgovori: 0, zapisani: 0, poGrafik: 0, provedeni: 0, neDoshli: 0, sdelki: 0 },
        ot: den,
        do: den,
      });
  }
  const kofaZa = (iso: string) => {
    const den = dayKey(iso);
    if (den < covOt || den > covDo) return null;
    return kofi.get(kofaOt(den))?.red ?? null;
  };
  for (const l of vhod.liidove) {
    const red = kofaZa(l.createdAt);
    if (!red || Date.parse(l.createdAt) > nowMs) continue;
    red.liidove += 1;
    if (l.produkt === "ai_avtomatizacii") red.liidoveB2b += 1;
    else if (l.produkt === "programa") red.liidovePrograma += 1;
    else red.liidoveDrugi += 1;
  }
  for (const a of aktZa(ktoKey)) {
    const at = actedAt(a);
    const red = kofaZa(at);
    if (!red || Date.parse(at) > nowMs) continue;
    const s1 = callStats([a]);
    red.nabirania += s1.calls;
    red.vdignali += s1.reached;
    red.razgovori += s1.talked;
  }
  for (const s of zhivi) {
    const redZ = Date.parse(s.createdAt) <= nowMs && (!ktoKey || s.buker.param === ktoKey) ? kofaZa(s.createdAt) : null;
    if (redZ) redZ.zapisani += 1;
    if (ktoKey && !negovaPoChas(s, ktoKey)) continue;
    const redC = kofaZa(s.scheduledAt);
    if (!redC) continue;
    const k = klasa(s, nowMs);
    if (k === "otmeneni") continue;
    redC.poGrafik += 1;
    if (k === "provedeni") redC.provedeni += 1;
    else if (k === "neDoshli") redC.neDoshli += 1;
  }
  for (const d of vhod.sdelki) {
    if (ktoKey && d.personKey !== ktoKey) continue;
    const red = kofaZa(d.at);
    if (red && Date.parse(d.at) <= nowMs) red.sdelki += 1;
  }
  const dni: DashDenRed[] = [];
  for (const { red, ot, do: doD } of kofi.values()) {
    if (grupirane === "den") {
      const [, m, d] = ot.split("-");
      red.label = `${DNI_KRATKO[weekday(ot)]} ${d}.${m}`;
    } else if (grupirane === "sedmica") red.label = obhvat(ot, doD);
    else red.label = MESECI[Number(red.key.slice(5, 7)) - 1];
    dni.push(red);
  }
  const dniObshto: Omit<DashDenRed, "key" | "label"> = {
    liidove: 0,
    liidoveB2b: 0,
    liidovePrograma: 0,
    liidoveDrugi: 0,
    nabirania: 0,
    vdignali: 0,
    razgovori: 0,
    zapisani: 0,
    poGrafik: 0,
    provedeni: 0,
    neDoshli: 0,
    sdelki: 0,
  };
  for (const red of dni) for (const k of Object.keys(dniObshto) as Array<keyof typeof dniObshto>) dniObshto[k] += red[k];

  // ── Сетърите (EOD) — винаги целият екип, без ?kto= ──
  const setteri: DashSetterRed[] = [];
  // Знаменателите на общия ред — процентите се смятат наново от сборовете, не като средно.
  let sumKnown = 0;
  let sumProv = 0;
  let sumNe = 0;
  for (const c of vhod.hora) {
    const mine = split.get(c.key) ?? [];
    const v = mine.filter((a) => vRabota(actedAt(a), sega));
    const st = callStats(v);
    const stP = statsZa(c.key, predi);
    const z = zapisaniZa(c.key, sega).length;
    const zP = zapisaniZa(c.key, predi).length;
    const imaSega = st.calls > 0 || z > 0;
    const imaPredi = stP.calls > 0 || zP > 0;
    // Напусналият, който е работил само в предишния период, не е ред в днешния отчет
    // (10.12.2026: Димитър излизаше с нули заради обажданията си от октомври).
    if (!imaSega && !(c.active && (imaPredi || c.role === "setter"))) continue;
    const negovi = zhivi.filter((s) => s.buker.param === c.key && vChas(s.scheduledAt, sega));
    const rz = razbivka(negovi, nowMs);
    const kn = st.calls - st.unknown;
    sumKnown += kn;
    sumProv += rz.provedeni;
    sumNe += rz.neDoshli;
    setteri.push({
      chovek: c,
      nabirania: st.calls,
      vdignali: st.reached,
      razgovori: st.talked,
      followUp: v.filter((a) => followUp.has(a)).length,
      zapisani: z,
      dq: st.dq,
      naUebinar: st.sentToWebinar,
      vdignaliPct: ratePct(st.reached, kn),
      zapisvanePct: ratePct(z, st.reached),
      showRate: rz.showRate,
      prediNabirania: stP.calls,
      prediZapisani: zP,
    });
  }
  setteri.sort((a, b) => b.nabirania - a.nabirania || b.zapisani - a.zapisani || a.chovek.name.localeCompare(b.chovek.name, "bg"));
  let setteriObshto: Omit<DashSetterRed, "chovek"> | null = null;
  if (setteri.length > 0) {
    const sum = (f: (x: DashSetterRed) => number) => setteri.reduce((s, x) => s + f(x), 0);
    const vd = sum((x) => x.vdignali);
    const zp = sum((x) => x.zapisani);
    setteriObshto = {
      nabirania: sum((x) => x.nabirania),
      vdignali: vd,
      razgovori: sum((x) => x.razgovori),
      followUp: sum((x) => x.followUp),
      zapisani: zp,
      dq: sum((x) => x.dq),
      naUebinar: sum((x) => x.naUebinar),
      vdignaliPct: ratePct(vd, sumKnown),
      zapisvanePct: ratePct(zp, vd),
      showRate: ratePct(sumProv, sumProv + sumNe),
      prediNabirania: sum((x) => x.prediNabirania),
      prediZapisani: sum((x) => x.prediZapisani),
    };
  }

  // ── Клоузърите (EOD) — срещите по час, по това кой ги води ──
  const poCloser = new Map<string, DashSreshtaVhod[]>();
  for (const s of zhivi) {
    if (!vChas(s.scheduledAt, sega)) continue;
    const k = closerNa(s);
    poCloser.set(k, [...(poCloser.get(k) ?? []), s]);
  }
  const closeri: DashCloserRed[] = [];
  for (const c of vhod.hora) {
    const list = poCloser.get(c.key) ?? [];
    const ofN = ofertiZa(c.key, sega).length;
    const sdL = sdelkiZa(c.key, sega);
    if (list.length === 0 && ofN === 0 && sdL.length === 0 && !(c.active && c.role === "sales")) continue;
    const rz = razbivka(list, nowMs);
    closeri.push({
      chovek: c,
      poGrafik: rz.poGrafik,
      provedeni: rz.provedeni,
      neDoshli: rz.neDoshli,
      otmeneni: rz.otmeneni,
      bezIzhod: rz.bezIzhod,
      predstoyat: rz.predstoyat,
      dq: list.filter((s) => s.izhod === "dq").length,
      oferti: ofN,
      sdelki: sdL.length,
      showRate: rz.showRate,
      closeRate: zatvaryane(sdL.length, rz.provedeni),
      stoinost: o.vizhdaPari(c) ? sdL.reduce((s, d) => s + (d.amount ?? 0), 0) : null,
    });
  }
  closeri.sort((a, b) => b.poGrafik - a.poGrafik || a.chovek.name.localeCompare(b.chovek.name, "bg"));
  let closeriObshto: Omit<DashCloserRed, "chovek"> | null = null;
  if (closeri.length > 0) {
    const sum = (f: (x: DashCloserRed) => number) => closeri.reduce((s, x) => s + f(x), 0);
    const prov = sum((x) => x.provedeni);
    const ne = sum((x) => x.neDoshli);
    const sdN = sum((x) => x.sdelki);
    const vidimi = closeri.filter((x) => x.stoinost !== null);
    closeriObshto = {
      poGrafik: sum((x) => x.poGrafik),
      provedeni: prov,
      neDoshli: ne,
      otmeneni: sum((x) => x.otmeneni),
      bezIzhod: sum((x) => x.bezIzhod),
      predstoyat: sum((x) => x.predstoyat),
      dq: sum((x) => x.dq),
      oferti: sum((x) => x.oferti),
      sdelki: sdN,
      showRate: ratePct(prov, prov + ne),
      closeRate: zatvaryane(sdN, prov),
      // Сбор само ако гледащият вижда парите на ВСИЧКИ редове — частичен сбор под „Общо“ лъже.
      stoinost: vidimi.length === closeri.length ? vidimi.reduce((s, x) => s + (x.stoinost ?? 0), 0) : null,
    };
  }

  // ── Падащият списък „Човек“ ──
  const vHora = new Set([...setteri.map((x) => x.chovek.key), ...closeri.map((x) => x.chovek.key)]);
  const hora = vhod.hora
    .filter((c) => vHora.has(c.key))
    .sort((a, b) => Number(b.key === OWNER_REF.key) - Number(a.key === OWNER_REF.key) || a.name.localeCompare(b.name, "bg"));

  return {
    period,
    kto,
    hora,
    kpi: kpis,
    funia,
    sreshti,
    poProizhod,
    poZapisvane,
    poProdukt,
    grupirane,
    dni,
    dniObshto,
    setteri,
    setteriObshto,
    closeri,
    closeriObshto,
    imaPari: closeri.some((x) => x.stoinost !== null),
    smetnatoV: o.now.toISOString(),
  };
}
