/**
 * Календарът на кампанията (/kampania, 01.01.2027). Ридван (маркетинг екипът) във Viber:
 * „към кой календар да направим да букват лийдовете“ → Ивайло: „да направя ли специално за
 * кампанията“ → „ако можеш, ще е супер, за да следим кой от къде е“.
 *
 * Същите свободни часове и същият запис като /booking. Разликата е следата: адресът, от който
 * човекът се записва, носи откъде идва (`?ot=<етикет>` и/или стандартните utm_*), и тя остава
 * в срещата (`bookings.raw_payload.kampania`). Вижда се в „Маркетинг“ на /ekip.
 *
 * Чистите правила, без Supabase, за тестовете.
 */
import { IZHOD_LABEL, IZHOD_TON, izhodNaSreshta, type ChipTon, type Izhod } from "./sreshti-filtar-rules";

export const KAMPANIA_PAT = "/kampania";

/**
 * Същият календар за вграждане в чужда страница (02.01.2027, Неджми: „календара не можем да го
 * вградим директно на страницата, можеш ли да ми изпратиш embed код“). Зарежда го скриптът
 * public/vgradi/kalendar.js, който пренася в адреса му ot, utm_* и fbclid от страницата с видеото.
 */
export const KAMPANIA_VGRADEN_PAT = "/kampania/vgradi";

/**
 * contacts.source на картон, дошъл от въпросника на страницата на кампанията (/api/kampania/liid).
 * Влиза в източниците на екипа (karton-rules.ts). Автоматични писма към него не тръгват
 * (lib/email/nurture-rules.ts) и не се брои в 50/50 (lib/team/routing.ts).
 */
export const KAMPANIA_IZVOR = "kampania";

/** Ключът в bookings.raw_payload. Пази се при повторен запис на срещата (PAZENI_KLYUCHOVE). */
export const KAMPANIA_KEY = "kampania";

export const UTM_POLETA = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type UtmPole = (typeof UTM_POLETA)[number];

/** Следата в срещата: всичко идва от адреса, тоест от чужди ръце. Пази се изчистено и късо. */
export interface KampaniaSleda {
  /** `?ot=` — името на източника, както го е написал маркетингът: „vsl-1“, „banner-2“, „имейл“ */
  ot: string | null;
  utm: Partial<Record<UtmPole, string>>;
  /** адресът носи fbclid: човекът е кликнал реклама или пост във Facebook/Instagram */
  fbclid: boolean;
  /** записът е от календара, вграден в чужда страница (/kampania/vgradi) */
  vgraden?: true;
  /** страницата, в която е вграден: „ivaylo-vsl.vercel.app/“; подава я скриптът за вграждане */
  stranica?: string;
}

const MAX_DALZHINA = 80;

/** Половинка от знак извън основната равнина (емоджи): базата отказва такъв текст в jsonb. */
const SAMOTEN_SUROGAT = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/**
 * Стойност от адреса: без управляващи знаци и ъглови скоби, едно разстояние, до 80 знака.
 * Реже се по цели знаци, за да не остане половин емоджи накрая. Ползва я и лийдът от
 * въпросника (lib/leads/kampania-liid.ts), където някои полета са по-дълги: затова `max`.
 */
export function chista(v: string | null | undefined, max: number = MAX_DALZHINA): string | null {
  const s = (v ?? "")
    .replace(SAMOTEN_SUROGAT, "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...s].slice(0, max).join("").trim() || null;
}

function adres(sourceUrl: string | null | undefined): URL | null {
  try {
    return new URL(sourceUrl ?? "");
  } catch {
    return null;
  }
}

/** Коя от двете страници на календара е адресът: самата /kampania или вградената. null = друга страница. */
function vidStranica(u: URL | null): "stranica" | "vgraden" | null {
  const pat = u?.pathname.replace(/\/+$/, "");
  return pat === KAMPANIA_PAT ? "stranica" : pat === KAMPANIA_VGRADEN_PAT ? "vgraden" : null;
}

/** Записът идва ли от календара на кампанията (по пътя на страницата), вграден или не. */
export function otKampania(sourceUrl: string | null | undefined): boolean {
  return vidStranica(adres(sourceUrl)) !== null;
}

/**
 * Следата от адреса на страницата. null = записът не е от календара на кампанията.
 * От него следа има винаги, и когато линкът е гол: тогава е „без етикет“.
 */
export function kampaniaOtAdres(sourceUrl: string | null | undefined): KampaniaSleda | null {
  const u = adres(sourceUrl);
  const vid = vidStranica(u);
  if (!u || !vid) return null;
  const utm: KampaniaSleda["utm"] = {};
  for (const k of UTM_POLETA) {
    const v = chista(u.searchParams.get(k));
    if (v) utm[k] = v;
  }
  const sleda: KampaniaSleda = { ot: chista(u.searchParams.get("ot")), utm, fbclid: !!u.searchParams.get("fbclid")?.trim() };
  if (vid === "vgraden") {
    sleda.vgraden = true;
    const stranica = chista(u.searchParams.get("str"));
    if (stranica) sleda.stranica = stranica;
  }
  return sleda;
}

/** Знаците, от които се състои fbclid; всичко друго в параметъра не е от Meta. */
const FBCLID = /^[A-Za-z0-9_-]{8,500}$/;

/**
 * `_fbc` за Meta, когато бисквитката липсва. Вграденият календар е в чужда страница и браузърът
 * не му дава бисквитките на Meta; кликът от рекламата идва само като fbclid в адреса. Форматът е
 * на Meta: fb.1.<кога, в милисекунди>.<fbclid>. Важи само за вградения календар.
 */
export function fbcOtAdres(sourceUrl: string | null | undefined, sega: number): string | null {
  const u = adres(sourceUrl);
  if (!u || vidStranica(u) !== "vgraden") return null;
  const fbclid = u.searchParams.get("fbclid")?.trim() ?? "";
  return FBCLID.test(fbclid) ? `fb.1.${Math.trunc(sega)}.${fbclid}` : null;
}

/** Следата, прочетена обратно от raw_payload (писана от нас, но пак се чете внимателно). */
export function kampaniaOtRaw(raw: unknown): KampaniaSleda | null {
  const k = raw && typeof raw === "object" ? (raw as Record<string, unknown>)[KAMPANIA_KEY] : null;
  if (!k || typeof k !== "object") return null;
  const o = k as Record<string, unknown>;
  const utmRaw = o.utm && typeof o.utm === "object" ? (o.utm as Record<string, unknown>) : {};
  const utm: KampaniaSleda["utm"] = {};
  for (const p of UTM_POLETA) {
    const v = chista(typeof utmRaw[p] === "string" ? (utmRaw[p] as string) : null);
    if (v) utm[p] = v;
  }
  const sleda: KampaniaSleda = { ot: chista(typeof o.ot === "string" ? o.ot : null), utm, fbclid: o.fbclid === true };
  if (o.vgraden === true) sleda.vgraden = true;
  const stranica = chista(typeof o.stranica === "string" ? o.stranica : null);
  if (stranica) sleda.stranica = stranica;
  return sleda;
}

/**
 * Новият ред на преместена среща (raw_payload.moved_to.booking_id): нов час, записан от картона,
 * прави нов ред, а старият става отменен с тази препратка. null = не е преместена или новият не е известен.
 */
export function premestenaKam(raw: unknown): string | null {
  const m = raw && typeof raw === "object" ? (raw as Record<string, unknown>).moved_to : null;
  const id = m && typeof m === "object" ? (m as Record<string, unknown>).booking_id : null;
  return typeof id === "string" && id ? id : null;
}

const MAX_SKOKA = 5;

/** Редът, с който срещата живее сега: по преместванията до последния известен ред (без въртене в кръг). */
export function kraenRed<T extends { id: string; raw_payload: unknown }>(nachalo: T, poId: ReadonlyMap<string, T>): T {
  let sega = nachalo;
  const minati = new Set([nachalo.id]);
  for (let i = 0; i < MAX_SKOKA; i++) {
    const nov = premestenaKam(sega.raw_payload);
    const red = nov ? poId.get(nov) : undefined;
    if (!red || minati.has(red.id)) break;
    minati.add(red.id);
    sega = red;
  }
  return sega;
}

export const BEZ_ETIKET = "без етикет";

/**
 * По какво се групира „откъде е“: етикетът от `?ot=`; без него — utm кампанията и рекламата;
 * без нищо — „без етикет“ (голият линк).
 */
export function kampaniaEtiket(s: KampaniaSleda): string {
  if (s.ot) return s.ot;
  const utm = [s.utm.utm_source, s.utm.utm_campaign, s.utm.utm_content].filter(Boolean).join(" · ");
  return utm || BEZ_ETIKET;
}

/** Подробностите под етикета: utm полетата, които не са вече в него, и знакът за клик от Meta. */
export function kampaniaPodrobno(s: KampaniaSleda): string {
  const chasti = UTM_POLETA.filter((k) => s.utm[k]).map((k) => `${k.slice(4)}: ${s.utm[k]}`);
  if (s.fbclid) chasti.push("клик от Facebook/Instagram");
  if (s.vgraden) chasti.push(s.stranica ? `вграден в ${s.stranica}` : "вграден календар");
  return chasti.join(" · ");
}

/**
 * Редът за бележката на срещата: „Кампания: vsl-1“. Етикетът идва от адреса, а по бележката
 * се разпознават подписът „Записа: <име>“ и „Записа се сам от /razgovor“ (уебинарът) —
 * затова тук той е без двоеточие и без наклонена черта.
 */
export function kampaniaBelezhka(s: KampaniaSleda): string {
  const etiket = kampaniaEtiket(s).replace(/[:/\\]+/g, " ").replace(/\s+/g, " ").trim();
  return `Кампания: ${etiket || BEZ_ETIKET}`;
}

/** Готовият линк за даден източник. Празен етикет = голият линк. */
export function kampaniaLink(site: string, etiket?: string | null): string {
  const osnova = `${site.replace(/\/+$/, "")}${KAMPANIA_PAT}`;
  const e = chista(etiket);
  return e ? `${osnova}?ot=${encodeURIComponent(e)}` : osnova;
}

/** Изходът на срещата (sreshti-filtar-rules), а за живите: предстои или минала без отбелязан изход. */
export type KampaniaSastoyanie = Izhod | "predstoi" | "bez_izhod";

export const KAMPANIA_SASTOYANIE_LABEL: Record<KampaniaSastoyanie, string> = {
  ...IZHOD_LABEL,
  predstoi: "📅 Предстои",
  bez_izhod: "⚠️ Чака изход",
};
export const KAMPANIA_SASTOYANIE_TON: Record<KampaniaSastoyanie, ChipTon> = {
  ...IZHOD_TON,
  predstoi: "sky",
  bez_izhod: "amber",
};

/** Човекът е дошъл: затворена, оферта, в преговори, DQ на срещата или проведена без разбивка. */
const PROVEDENI: ReadonlySet<KampaniaSastoyanie> = new Set<KampaniaSastoyanie>(["zatvorena", "oferta", "pregovori", "dq", "provedena"]);

/**
 * Състоянието на срещата: записаният изход (raw_payload.outcome) или статусът; иначе по часа ѝ.
 * `stage` е етапът на картона: оферта или проведена среща на човек, който после е платил, е затворена.
 */
export function kampaniaSastoyanie(v: { status: string | null | undefined; rawOutcome?: unknown; stage?: string | null; at: string; now: Date }): KampaniaSastoyanie {
  const izhod = izhodNaSreshta({ status: v.status, rawOutcome: v.rawOutcome, stage: v.stage });
  if (izhod) return izhod;
  return new Date(v.at).getTime() > v.now.getTime() ? "predstoi" : "bez_izhod";
}

export interface KampaniaRedVhod {
  etiket: string;
  sastoyanie: KampaniaSastoyanie;
}

export interface KampaniaBroiki {
  zapisani: number;
  provedeni: number;
  /** от проведените: платили */
  zatvoreni: number;
  neDoshli: number;
  predstoyat: number;
  otmeneni: number;
  bezIzhod: number;
  /** дошли ÷ (дошли + не дошли); null = още няма минала среща с изход */
  showRate: number | null;
}

export interface KampaniaPoEtiket extends KampaniaBroiki {
  etiket: string;
}

const PRAZNI: KampaniaBroiki = { zapisani: 0, provedeni: 0, zatvoreni: 0, neDoshli: 0, predstoyat: 0, otmeneni: 0, bezIzhod: 0, showRate: null };

function dobavi(g: KampaniaBroiki, s: KampaniaSastoyanie): void {
  g.zapisani += 1;
  if (PROVEDENI.has(s)) g.provedeni += 1;
  if (s === "zatvorena") g.zatvoreni += 1;
  else if (s === "no_show") g.neDoshli += 1;
  else if (s === "predstoi") g.predstoyat += 1;
  else if (s === "otmenena") g.otmeneni += 1;
  else if (s === "bez_izhod") g.bezIzhod += 1;
}

function sShow<T extends KampaniaBroiki>(g: T): T {
  const minali = g.provedeni + g.neDoshli;
  g.showRate = minali > 0 ? (g.provedeni / minali) * 100 : null;
  return g;
}

/** Общите бройки на всички записани през календара на кампанията. */
export function kampaniaObshto(rows: readonly KampaniaRedVhod[]): KampaniaBroiki {
  const g = { ...PRAZNI };
  for (const r of rows) dobavi(g, r.sastoyanie);
  return sShow(g);
}

/** Бройките по източник, най-много записани най-горе; „без етикет“ винаги последен. */
export function kampaniaPoEtiket(rows: readonly KampaniaRedVhod[]): KampaniaPoEtiket[] {
  const m = new Map<string, KampaniaPoEtiket>();
  for (const r of rows) {
    let g = m.get(r.etiket);
    if (!g) {
      g = { etiket: r.etiket, ...PRAZNI };
      m.set(r.etiket, g);
    }
    dobavi(g, r.sastoyanie);
  }
  return [...m.values()]
    .map(sShow)
    .sort((a, b) => Number(a.etiket === BEZ_ETIKET) - Number(b.etiket === BEZ_ETIKET) || b.zapisani - a.zapisani || a.etiket.localeCompare(b.etiket, "bg"));
}
