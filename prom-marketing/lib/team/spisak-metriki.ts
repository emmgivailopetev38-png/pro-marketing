/**
 * „Откъде идва числото“ (/ekip/spisak) — метриките, техните имена и „Как се смята“ с едно
 * изречение, и параметрите в адреса. Без база — ползва се и от компонентите.
 */
import { DASH_PROIZHODI, type DashProizhod } from "./dashboard-types";

export const SPISAK_METRIKI = [
  "liidove",
  "nabirania",
  "vdignali",
  "razgovori",
  "followup",
  "dqobazhdane",
  "uebinar",
  "zapisani",
  "zapisvane",
  "pografik",
  "minali",
  "provedeni",
  "nedoshli",
  "otmeneni",
  "bezizhod",
  "predstoyat",
  "premesteni",
  "dq",
  "kachestveni",
  "showup",
  "showupotchet",
  "sdelki",
  "oferti",
  "closerate",
  "closerateotchet",
] as const;
export type SpisakMetrika = (typeof SPISAK_METRIKI)[number];

export const SPISAK_METRIKA: Record<SpisakMetrika, { label: string; kak: string }> = {
  liidove: { label: "Нови лийдове", kak: "Всеки нов картон, влязъл в периода (без личните контакти на Ивайло — източник hermes/manual)." },
  nabirania: { label: "Набирания", kak: "Всяко обаждане от човек от екипа + „Записах среща“, станала в разговор; автоматичните не се броят." },
  vdignali: { label: "Вдигнали", kak: "Вдигнал = „Говорихме“, „Не се интересува“ или DQ; процентът е вдигнали ÷ набиранията с отбелязан изход." },
  razgovori: { label: "Разговори", kak: "Истински разговор: „Говорихме“, „Ще звънне“, записана среща, предаден, пратен на уебинара." },
  followup: { label: "Follow-up", kak: "Набиране към човек, когото някой от екипа вече е търсил преди това (по цялата история)." },
  dqobazhdane: { label: "DQ в разговор", kak: "Обаждания, отбелязани като „не е за нас“ (DQ)." },
  uebinar: { label: "Пратени на уебинара", kak: "Обаждания с изход „Пратен на уебинара“." },
  zapisani: { label: "Записани срещи", kak: "Срещите, ЗАПИСАНИ в периода (по деня на записването, по „Букнал“); преместените се броят веднъж." },
  zapisvane: { label: "Записване %", kak: "Записани срещи ÷ вдигнали — за човека, който звъни." },
  pografik: { label: "Срещи по график", kak: "Срещите с ЧАС в периода без отменените; преместената се брои веднъж — с новия час." },
  minali: { label: "Срещи с минал час", kak: "Срещите с час в периода, който вече е минал: дошли + не дошли + без изход (както в „Отчет EOD“)." },
  provedeni: { label: "Дошли · проведени", kak: "Срещи с час в периода с изход затворена · оферта · DQ на срещата · проведена." },
  nedoshli: { label: "Не дошли", kak: "Срещи с час в периода, отбелязани „не дойде“." },
  otmeneni: { label: "Отменени", kak: "Срещи с час в периода, отбелязани като отменени." },
  bezizhod: { label: "Без изход", kak: "Срещи, чийто час е минал, а никой не е отбелязал как са минали — те свалят show-up-а." },
  predstoyat: { label: "Предстоят", kak: "Срещи с час в периода, който още не е дошъл." },
  premesteni: { label: "Преместени", kak: "Старите часове на преместените срещи — новият час е отделна среща." },
  dq: { label: "DQ на срещата", kak: "Проведени срещи, отбелязани „не е за нас“ (DQ)." },
  kachestveni: { label: "Качествени", kak: "Дошлите без DQ на срещата." },
  showup: { label: "Show-up", kak: "Дошли ÷ (дошли + не дошли); отменените и без изход не влизат (както в „Табло“)." },
  showupotchet: { label: "Show-up (Отчет)", kak: "Дошли ÷ срещите с минал час (дошли + не дошли + без изход) — както в „Отчет EOD“." },
  sdelki: { label: "Сделки", kak: "Първото „→ спечелен“ на картона в периода (по деня на спечелването, не на срещата)." },
  oferti: { label: "Оферти", kak: "Всяка пратена оферта (offer_sent) в периода." },
  closerate: { label: "Затваряне", kak: "Сделки ÷ дошли; над 100 % (сделки от по-стари срещи) е „—“." },
  closerateotchet: { label: "Close rate (Отчет)", kak: "Затворени ÷ качествени (дошли без DQ) — както в „Отчет EOD“." },
};

/** Параметрите на списъка освен периода. */
export interface SpisakFiltri {
  m: SpisakMetrika;
  /** човекът от таблото (?kto=) */
  kto?: string | null;
  /** записал срещата (Букнал) — редът на сетъра и „Идват ли“ по записал; списък със запетаи = „Общо“ на сетърите */
  zapisal?: string | null;
  /** води срещата — редът на клоузъра */
  vodi?: string | null;
  proizhod?: DashProizhod | null;
  /** ai_avtomatizacii | programa | drugo */
  produkt?: string | null;
}

type Param = string | string[] | null | undefined;
const one = (v: Param): string => (Array.isArray(v) ? v[0] ?? "" : v ?? "").trim();
const SLUG = /^[a-z0-9_-]{1,60}$/i;
const slug = (v: Param): string | null => (SLUG.test(one(v)) ? one(v) : null);

export function parseSpisakFiltri(sp: Record<string, Param>): SpisakFiltri {
  const m = one(sp.m);
  const pr = one(sp.proizhod);
  const prod = one(sp.produkt);
  return {
    m: (SPISAK_METRIKI as readonly string[]).includes(m) ? (m as SpisakMetrika) : "liidove",
    kto: slug(sp.kto),
    zapisal: one(sp.zapisal)
      .split(",")
      .every((x) => SLUG.test(x))
      ? one(sp.zapisal) || null
      : null,
    vodi: slug(sp.vodi),
    proizhod: (DASH_PROIZHODI as readonly string[]).includes(pr) ? (pr as DashProizhod) : null,
    produkt: ["ai_avtomatizacii", "programa", "drugo"].includes(prod) ? prod : null,
  };
}

/**
 * Адресът на списъка. `period` е периодът на страницата, от която се идва: ?p= или ?ot=&do=
 * (ключ „izbor“) — със същите параметри като в „Табло“.
 */
export function spisakHref(
  period: { p?: string | null; ot?: string | null; do?: string | null; oti?: string | null; doi?: string | null },
  f: Partial<Omit<SpisakFiltri, "m">> & { m: SpisakMetrika }
): string {
  const sp = new URLSearchParams();
  sp.set("m", f.m);
  if (period.oti && period.doi) {
    sp.set("oti", period.oti);
    sp.set("doi", period.doi);
  } else if (period.ot && period.do) {
    sp.set("ot", period.ot);
    sp.set("do", period.do);
  } else if (period.p) sp.set("p", period.p);
  for (const k of ["kto", "zapisal", "vodi", "proizhod", "produkt"] as const) {
    const v = f[k];
    if (v) sp.set(k, v);
  }
  return `/ekip/spisak?${sp.toString()}`;
}

/** Периодът на таблото като параметри за линка: свой период → ot/do, иначе p. */
export function periodParams(period: { key: string; sega: { otDen: string; doDen: string } }): { p?: string; ot?: string; do?: string } {
  return period.key === "izbor" ? { ot: period.sega.otDen, do: period.sega.doDen } : { p: period.key };
}

// ── „По дни“ → свой период ──────────────────────────────────────────────────

function plusDni(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Покритите дни на „По дни“: при период под 7 дни — последните 14 (както в buildDashboard). */
export function pokritieNaDni(period: { sega: { otDen: string; doDen: string; dni: number } }): { ot: string; do: string } {
  return { ot: period.sega.dni >= 7 ? period.sega.otDen : plusDni(period.sega.doDen, -13), do: period.sega.doDen };
}

/**
 * Дните зад един ред от „По дни“ (ден, седмица от понеделник или месец), отрязани до покритите —
 * линкът става „Свой период“ ?ot=&do= и списъкът брои точно като реда.
 */
export function dniNaReda(key: string, grupirane: "den" | "sedmica" | "mesec", pokritie: { ot: string; do: string }): { ot: string; do: string } {
  let ot = key;
  let doD = key;
  if (grupirane === "sedmica") doD = plusDni(key, 6);
  else if (grupirane === "mesec") {
    ot = `${key}-01`;
    const [y, m] = key.split("-").map(Number);
    doD = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  }
  return { ot: ot < pokritie.ot ? pokritie.ot : ot, do: doD > pokritie.do ? pokritie.do : doD };
}
