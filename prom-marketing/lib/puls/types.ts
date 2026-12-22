// ─────────────────────────────────────────────────────────────────────────
// „Пулс“ — приложението на собственика (promarketing.pw/puls).
//
// Едно място за всичко, което се случва в бизнеса: запитвания, срещи,
// продажби, пари, екипът, рекламите, имейлите, SEO, сайтът и системата.
// Всяко събитие влиза в лентата и (според важността) идва като известие
// на телефона и на компютъра.
//
// Този файл е ДОГОВОРЪТ между сървърната част и екрана — само типове и
// константи, без зависимости. Безопасен е за клиентски компоненти.
// ─────────────────────────────────────────────────────────────────────────

export const PULS_TEMI = [
  "zapitvane",
  "sreshta",
  "prodazhba",
  "pari",
  "ekip",
  "reklama",
  "imeil",
  "seo",
  "sait",
  "sistema",
  "obzor",
] as const;

export type PulsTema = (typeof PULS_TEMI)[number];

export interface PulsTemaInfo {
  key: PulsTema;
  /** кратко име за филтъра и картата „Области“ */
  ime: string;
  /** едно изречение какво влиза тук — показва се в „Настройки“ */
  opisanie: string;
  emoji: string;
  /** цвят на акцента (точка, икона) — работи върху тъмен фон */
  cviat: string;
  /** къде в CRM-а се вижда цялата картина */
  crmUrl: string;
}

export const PULS_TEMA_INFO: Record<PulsTema, PulsTemaInfo> = {
  zapitvane: { key: "zapitvane", ime: "Запитвания", opisanie: "Нов лийд от реклама, от сайта, от чата или от гласовия агент.", emoji: "🔥", cviat: "#fb923c", crmUrl: "/admin/new-leads" },
  sreshta: { key: "sreshta", ime: "Срещи", opisanie: "Записана, преместена или отменена среща и как е минала.", emoji: "📅", cviat: "#22d3ee", crmUrl: "/ekip/kalendar" },
  prodazhba: { key: "prodazhba", ime: "Продажби", opisanie: "Оферта е отворена или приета, сделка е спечелена.", emoji: "🤝", cviat: "#a78bfa", crmUrl: "/admin/offers" },
  pari: { key: "pari", ime: "Пари", opisanie: "Плащане, фактура, засечен превод.", emoji: "💰", cviat: "#34d399", crmUrl: "/admin/pari" },
  ekip: { key: "ekip", ime: "Екипът", opisanie: "Обаждания, задачи и дневните отчети на търговците.", emoji: "👥", cviat: "#60a5fa", crmUrl: "/ekip/dashboard" },
  reklama: { key: "reklama", ime: "Реклами", opisanie: "Разход, цена на среща, спряна или отказана реклама.", emoji: "📣", cviat: "#f472b6", crmUrl: "/ekip/marketing" },
  imeil: { key: "imeil", ime: "Имейли", opisanie: "Човек отговори на писмо или отвори демото от писмото.", emoji: "✉️", cviat: "#facc15", crmUrl: "/admin/email" },
  seo: { key: "seo", ime: "SEO", opisanie: "Позиции в Google, нови страници, проверки на сайта за търсачките.", emoji: "🔎", cviat: "#4ade80", crmUrl: "/admin" },
  sait: { key: "sait", ime: "Сайтът", opisanie: "Работи ли сайтът, формите и записването.", emoji: "🌐", cviat: "#38bdf8", crmUrl: "/admin" },
  sistema: { key: "sistema", ime: "Системата", opisanie: "Автоматизациите, задачите по график, грешки и неща, които чакат решение.", emoji: "⚙️", cviat: "#94a3b8", crmUrl: "/admin/manual-review" },
  obzor: { key: "obzor", ime: "Обзор", opisanie: "Сутрешното и вечерното обобщение на деня.", emoji: "☀️", cviat: "#fbbf24", crmUrl: "/admin" },
};

/**
 * Колко шумно да е събитието:
 *   vazhno   — известие веднага, и в тихите часове
 *   normalno — известие извън тихите часове
 *   tiho     — само в лентата, без известие
 */
export const PULS_VAZHNOSTI = ["tiho", "normalno", "vazhno"] as const;
export type PulsVazhnost = (typeof PULS_VAZHNOSTI)[number];

/** Ред от таблицата `puls_sabitia`, както го вижда екранът. */
export interface PulsSabitie {
  id: string;
  /** ISO */
  created_at: string;
  tema: PulsTema;
  vazhnost: PulsVazhnost;
  zaglavie: string;
  tekst: string | null;
  /** къде води „Отвори“ — относителен път в сайта (/admin/…) или пълен https адрес */
  url: string | null;
  /** кой го е записал: crm · telegram · zadacha:<име> · hermes · cron · demo */
  izvor: string;
  /** ISO, null = непрочетено */
  procheteno_at: string | null;
}

/** Какво подава този, който записва събитие (zapishiPuls и POST /api/puls/sabitie). */
export interface NovoSabitie {
  tema: PulsTema;
  zaglavie: string;
  tekst?: string | null;
  url?: string | null;
  /** по подразбиране „normalno“ */
  vazhnost?: PulsVazhnost;
  /** по подразбиране „crm“ */
  izvor?: string;
  /** едно и също събитие не влиза два пъти */
  dedupe_key?: string | null;
  danni?: Record<string, unknown>;
}

export interface PulsNastroiki {
  /** теми с изключено известие: { reklama: false }. Липсваща тема = включена. */
  temi: Partial<Record<PulsTema, boolean>>;
  /** тихи часове по софийско време, цели часове 0–23; ot === do → няма тихи часове */
  tih_ot: number;
  tih_do: number;
}

export const PULS_NASTROIKI_PODRAZBIRANE: PulsNastroiki = { temi: {}, tih_ot: 22, tih_do: 8 };

/** Устройство с включени известия (ред от `puls_abonamenti`, без ключовете). */
export interface PulsUstroistvo {
  id: string;
  ustroistvo: string | null;
  created_at: string;
  posledno_ok_at: string | null;
}

/** Една плочка с число на екрана „Днес“. */
export interface PulsChislo {
  key: string;
  etiket: string;
  /** вече форматирано за показване: „7“, „42,50 €“, „63 %“, „—“ */
  stoinost: string;
  /** малкият ред под числото: „вчера 5“, „7 дни“ */
  pod?: string | null;
  /** посока спрямо предишния период; null = не се сравнява */
  promiana?: "nagore" | "nadolu" | "ravno" | null;
  /** дали „нагоре“ е добре (лийдове) или зле (цена на среща) */
  nagoreEDobre?: boolean;
  url?: string | null;
}

/** Състоянието на една област — за картата „Целият бизнес“. */
export interface PulsOblast {
  tema: PulsTema;
  /** ok · vnimanie (жълто) · problem (червено) · nyama (няма данни) */
  sastoyanie: "ok" | "vnimanie" | "problem" | "nyama";
  /** един ред с числото, което казва най-много: „3 нови днес“, „2 от 14 позиции в топ 10“ */
  red: string;
  /** брой непрочетени събития по темата */
  neprocheteni: number;
  posledno: PulsSabitie | null;
}

/** Всичко за екрана „Днес“ с една заявка. */
export interface PulsDnes {
  /** ISO — кога е смятано */
  smetnatoV: string;
  chisla: PulsChislo[];
  oblasti: PulsOblast[];
  neprocheteni: number;
}

/** Товарът на едно web push известие (чете го public/puls-sw.js). */
export interface PulsPushTovar {
  id: string;
  tema: PulsTema;
  zaglavie: string;
  tekst: string | null;
  /** къде да отвори приложението при докосване: /puls?s=<id> */
  otvori: string;
  /** за значката върху иконата */
  neprocheteni: number;
}

/** Етикетът на устройството по user agent — „iPhone“, „Mac · Chrome“. */
export function pulsUstroistvoOt(ua: string | null | undefined): string {
  const s = ua ?? "";
  const os = /iPhone/.test(s) ? "iPhone" : /iPad/.test(s) ? "iPad" : /Android/.test(s) ? "Android" : /Macintosh|Mac OS X/.test(s) ? "Mac" : /Windows/.test(s) ? "Windows" : "Устройство";
  if (os === "iPhone" || os === "iPad") return os;
  const br = /Edg\//.test(s) ? "Edge" : /Chrome\//.test(s) ? "Chrome" : /Firefox\//.test(s) ? "Firefox" : /Safari\//.test(s) ? "Safari" : "";
  return br ? `${os} · ${br}` : os;
}
