/**
 * Екипът в CRM-а — типове без "server-only", за да ги ползват и клиентските
 * компоненти (картата на лийда, страницата „Екип“).
 */
import type { OfferKey } from "@/lib/leads/lead-offers";
import type { Produkt } from "@/lib/leads/produkt";

export const TEAM_ROLES = ["owner", "manager", "setter", "sales", "delivery", "marketing", "napomnyane"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const TEAM_ROLE_LABEL: Record<TeamRole, string> = {
  owner: "Собственик",
  manager: "Мениджър продажби · вижда целия екип по продажбите",
  setter: "Срещи · звъни на лийдовете",
  sales: "Продавач · води разговорите и затваря",
  delivery: "Проекти · изпълнение и CRM системи",
  marketing: "Маркетинг · реклами и съдържание",
  napomnyane: "Напомняния · звъни само преди уебинара",
};

/** Кратък етикет за шапката и списъците. */
export const TEAM_ROLE_SHORT: Record<TeamRole, string> = {
  owner: "собственик",
  manager: "мениджър",
  setter: "сетър",
  sales: "продавач",
  delivery: "изпълнение",
  marketing: "маркетинг",
  napomnyane: "напомняния",
};

/**
 * Модулите на /ekip. Кой какво вижда идва от ролята (lib/team/roles.ts), а
 * `permissions.modules` на човека го променя — така Ивайло сглобява „варианти
 * на профили“ без нова роля.
 */
export const TEAM_MODULES = [
  // „Табло“ (10.12.2026) — първо в менюто: числата на екипа и дневният отчет (EOD).
  "dashboard",
  // „Отчет EOD“ (11.12.2026, Ивайло): таблицата на Рей в CRM-а — числата от бутоните + каквото човекът
  // дописва в края на деня (съобщения, cash, revenue, оценка, възражения, трудности). Веднага след „Табло“.
  "otchet",
  "ekipat",
  "biznes",
  "kalendar",
  "liidove",
  "klasacia",
  "asistent",
  "uebinar",
  "zvanene",
  "prodazhbi",
  "proekti",
  "zadachi",
  "saobshtenia",
  "materiali",
  // „Демота“ (15.12.2026, Ивайло): всички лични демота за лийдовете — кой, линк, пратено ли е, отваряно ли е.
  "demota",
  // „Какво автоматизираме“ (15.12.2026, обещано на екипа на 09.12): всичко, което можем да
  // автоматизираме за клиента — за кого, болката, какво прави, пример. За всички роли.
  "avtomatizacii",
  "ceni",
  "oferti",
  // „Договори“ (24.12.2026, Ивайло): типовите договори, които клиентът подписва онлайн. Веднага след офертите.
  "dogovori",
  "komisioni",
  "napredak",
  // „Маркетинг“ (10.12.2026, Ивайло): целият текущ маркетинг на едно място — разходът, живите
  // кампании и €/проведена среща. До числата, защото е за екипа по продажбите и за маркетинга.
  "marketing",
  "belezhki",
  "demo",
  "razgovori",
  // „Оперативки“ (11.12.2026, Ивайло): записите от ежедневните срещи на екипа по продажбите (Fathom) —
  // линкът, какво решихме и кой какво поема. До „Разговори“, защото и двете са записи за гледане.
  "operativki",
  "trenirovka",
  "tablo",
  "napomnyaniya",
] as const;
export type TeamModule = (typeof TEAM_MODULES)[number];

/** Партньорите, чиито хора работят в CRM-а. „promarketing“ = нашите. */
export const TEAM_ORGS = ["promarketing", "revstream", "konsultant"] as const;
export type TeamOrg = (typeof TEAM_ORGS)[number];
export const TEAM_ORG_LABEL: Record<string, string> = { promarketing: "ProMarketing", revstream: "RevStream", konsultant: "Консултант" };
export function orgOf(m: { org?: string | null } | null | undefined): string {
  return (m?.org ?? "").trim() || "promarketing";
}

/**
 * „Консултант“ (30.11.2026, Стефчо — консултантът по фунията): гледа работата на
 * екипа, разговорите и уебинарното табло, но НИКОГА пари — суми, комисионни, цени,
 * оферти, бизнесът. Модулите му са само тези; отметка не може да добави друг.
 */
export const KONSULTANT_ORG = "konsultant";
export const KONSULTANT_MODULES: readonly TeamModule[] = ["ekipat", "tablo", "razgovori", "kalendar", "liidove", "trenirovka", "avtomatizacii"];
export function isKonsultant(m: { org?: string | null } | null | undefined): boolean {
  return orgOf(m) === KONSULTANT_ORG;
}

/** Единственият модул на ролята „напомняне“ (30.11.2026, Росенка). */
export const NAPOMNYANE_MODULE: TeamModule = "napomnyaniya";

export const TEAM_MODULE_LABEL: Record<TeamModule, string> = {
  dashboard: "Табло · лийдове, обаждания, срещи и дневен отчет (EOD)",
  ekipat: "Екипът · хора, срещи и числа (мениджър)",
  biznes: "Бизнесът · реклами, цена на лийд, история (мениджър)",
  kalendar: "Календар · срещите на екипа",
  liidove: "Всички лийдове · чути и нечути, срещи",
  klasacia: "Сделки и класация",
  asistent: "AI асистент · въпроси и корекции",
  uebinar: "Уебинарът · стратегия, оферта, скриптове",
  zvanene: "Звънене · опашка",
  prodazhbi: "Продажби · моите хора",
  proekti: "Проекти · изпълнение",
  zadachi: "Задачи",
  saobshtenia: "Съобщения",
  materiali: "Материали · обучение",
  demota: "Демота · личните демота на лийдовете: пратено, отваряно",
  avtomatizacii: "Какво автоматизираме",
  ceni: "Цени",
  komisioni: "Комисионни",
  napredak: "Напредък · моите числа",
  marketing: "Маркетинг · разход, живите кампании, € на проведена среща",
  belezhki: "Бележки · за системата",
  demo: "Демо · системата, сайтът, видеата",
  oferti: "Оферти · PDF за клиента",
  dogovori: "Договори · типови, с подпис онлайн",
  razgovori: "Разговори · записите и разборите на срещите",
  otchet: "Отчет EOD · таблицата на Рей: ден, седмица, месец",
  operativki: "Оперативки · записите от срещите на екипа (Fathom)",
  trenirovka: "Тренировка · разговор с AI лийд",
  tablo: "Таблото на уебинара · записани, дошли, разговори (продажбите, без парите)",
  napomnyaniya: "Напомняния · звънене преди уебинара",
};

export const TEAM_MODULE_HREF: Record<TeamModule, string> = {
  dashboard: "/ekip/dashboard",
  otchet: "/ekip/otchet",
  ekipat: "/ekip/ekipat",
  biznes: "/ekip/biznes",
  kalendar: "/ekip/kalendar",
  liidove: "/ekip/liidove",
  klasacia: "/ekip/klasacia",
  asistent: "/ekip/asistent",
  uebinar: "/ekip/uebinar",
  zvanene: "/ekip",
  prodazhbi: "/ekip/prodazhbi",
  proekti: "/ekip/proekti",
  zadachi: "/ekip/zadachi",
  demota: "/ekip/demota",
  avtomatizacii: "/ekip/avtomatizacii",
  saobshtenia: "/ekip/saobshtenia",
  materiali: "/ekip/materiali",
  ceni: "/ekip/ceni",
  komisioni: "/ekip/komisioni",
  napredak: "/ekip/napredak",
  marketing: "/ekip/marketing",
  belezhki: "/ekip/belezhki",
  demo: "/ekip/demo",
  oferti: "/ekip/oferti",
  dogovori: "/ekip/dogovori",
  razgovori: "/ekip/razgovori",
  operativki: "/ekip/operativki",
  trenirovka: "/ekip/trenirovka",
  tablo: "/ekip/tablo",
  napomnyaniya: "/ekip/napomnyaniya",
};

export interface TeamPermissions {
  /** true = вижда модула, false = не го вижда; липсващ ключ = по ролята */
  modules?: Partial<Record<TeamModule, boolean>>;
}

export interface TeamMember {
  id: string;
  slug: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: TeamRole;
  /** длъжност, както се показва на екрана („appointment setter“, „маркетинг“) */
  title?: string | null;
  permissions?: TeamPermissions | null;
  /** чий човек е: „promarketing“ (наш) или партньорът, който го е довел („revstream“) — от него зависи кой мениджър вижда парите му */
  org?: string | null;
  /** получава ли НОВИТЕ лийдове от рекламата и неразпределените стари (сетърът — да; клоузър, който само води срещи — не) */
  intake?: boolean | null;
  /** постоянният му Meet линк — той е домакин на срещите си */
  meet_url?: string | null;
  /** „🗓 Моят график“ — кога може да води срещи (lib/team/grafik-rules.ts); null = без график */
  availability?: { week: Record<string, number[]>; days: Record<string, number[]> } | null;
  active: boolean;
  notify_new_leads: boolean;
  notes: string | null;
  last_login_at: string | null;
  created_at: string;
  /** до кога важи личният линк /ekip/v/<токен> (само „napomnyane“); null = няма. Хешът не се чете в приложението. */
  login_token_expires_at?: string | null;
}

/** Дейностите, между които човекът за срещите избира с едно докосване. */
export const BUSINESS_OPTIONS = [
  "Онлайн магазин / е-търговия",
  "Търговия / магазин",
  "Услуги / кабинет / салон",
  "Производство / цех",
  "Строителство / имоти / ремонти",
  "Счетоводство / консултации / обучения",
  "Транспорт / логистика",
  "Ресторант / хотел / туризъм",
  "Друго",
] as const;

export interface FormAnswer {
  question: string;
  answer: string;
}

/**
 * Последният опит за контакт от картона (call / meeting / viber_sent).
 * `outcome` е бутонът, който човекът от екипа е натиснал; `hidden` — той сам е
 * махнал картата от „чакат обратно обаждане“; `handoff` — предал е човека на
 * Ивайло и картата вече не е в неговия списък.
 */
export interface LastAttempt {
  title: string;
  at: string;
  by: string | null;
  outcome: string | null;
  hidden: boolean;
  handoff: boolean;
}

/** Бележка от картона, както стои на картата в опашката. */
export interface CardNote {
  body: string;
  at: string;
  by: string | null;
  /** С кой изход е записана — „Говорихме · чуване пак на …“; няма го при „Само бележка“. */
  context?: string | null;
  /** „imeil“ — това е отговорът на човека на наше писмо (думите са негови, не на екипа). */
  kind?: "imeil";
  /** Снимките към бележка от афилиейт (страница зад вход). */
  url?: string;
}

/** Ред в опашката за звънене — картонът плюс каквото трябва за разговора. */
export interface QueueLead {
  id: string;
  full_name: string | null;
  phone: string;
  email: string | null;
  company: string | null;
  business: string | null;
  source: string;
  stage: string;
  followup_status: string | null;
  next_followup_at: string | null;
  created_at: string;
  notes: string | null;
  ad_name: string | null;
  /** „🤝 Афилиейт · Име, град“: кой го е препоръчал (22.12.2026) */
  afiliat?: string | null;
  form_answers: FormAnswer[];
  attempts: number;
  last_attempt: LastAttempt | null;
  /** Колко пъти не е вдигнал — от него зависи бутонът „Спираме да звъним“. */
  no_answers?: number;
  /** Обажданията на екипа от последния нов повод — „Опит N от 7“ (opiti-rules.ts). */
  opit?: number;
  /** „🪫 7 опита без отговор“ — кога; null = не е изчерпан. */
  izcherpan_at?: string | null;
  /** Последният запис от разговор / гласова бележка (без линк — слуша се с бутон). */
  posleden_zapis?: import("./razgovor-zapis-rules").ZapisKratko | null;
  /** Последните бележки в картона („Само бележка“ и др.), най-новата отгоре. */
  team_notes?: CardNote[];
  /** Ако е при екипа: защо — „не вдига“, „разбрахте се…“, „отказа срещата“. */
  given_reason?: string | null;
  /** При „не се яви“: коя среща е пропуснал (ISO) и линкът ѝ — за готовото съобщение. */
  missed_at?: string | null;
  missed_url?: string | null;
  missed_booking_id?: string | null;
  /** Човек на Ивайло (Академията, разговор с него, среща в календара му) — защо не се звъни. Излиза само в търсачката. */
  ivailo_note?: string | null;
  /** Какво е поискал (lib/leads/lead-offers.ts): наръчник, безплатен курс, AI одит… — значката и първото изречение. */
  offer_key?: OfferKey | null;
  offer_label?: string | null;
  /** За кое е — 🏢 AI автоматизации / 🎓 Програма (lib/leads/produkt.ts); null = не личи. */
  produkt?: Produkt | null;
  /** Пак е оставил данни на рекламата — кога (тогава картата е в „🆕 Нови“, макар картонът да е стар). */
  relead_at?: string | null;
  /** Във формата е отбелязал, че търси само безплатно (lib/leads/bezplatno.ts) — чипът „🆓 Търси безплатно“. */
  tarsi_bezplatno?: boolean;
  /** Какво е правила Ели (гласовият агент) с лийда — редът и резюмето за картата (eli-rules.ts). */
  eli?: { line: string; summary: string | null } | null;
  /** Опашките след уебинара (lib/uebinar/prisastvie.ts): първото изречение според групата — вместо това на офертата. */
  opener_override?: string | null;
  /** Бил ли е на уебинарите и колко е стоял (Сезер, 02.12) — по издание, най-новото първо. */
  uebinar_istoria?: UebinarIstoriaRed[];
}

/** Един ред от „🎓 Уебинарите“ на картата — какво е правил човекът на едно издание. */
export interface UebinarIstoriaRed {
  /** ключът на изданието („2026-11-29“) */
  izdanie: string;
  /** влязъл ли е изобщо (vlyazal_at) */
  vlyazal: boolean;
  minuti: number | null;
  chulOfertata: boolean;
  toplinaNivo: string | null;
  /** записал си е час за разговор след уебинара */
  zapisalChas: boolean;
  /** това е изданието, по което се звъни сега (activeZvaneneEdition) — „🆕“ на реда (04.12.2026) */
  aktivno?: boolean;
}

export interface BookedRow {
  id: string;
  attendee_name: string;
  attendee_phone: string | null;
  scheduled_at: string;
  business: string | null;
  status: string;
  notes: string | null;
  /** 📝 бележките на екипа към срещата (raw_payload.team_notes, 07.12.2026) */
  teamNotes?: import("./sreshta-belezhki").MeetingNote[];
}

/**
 * Откъде идва картата на екрана — определя кои бутони са отпред:
 * fresh — нов, за първи разговор · given — Ивайло го е дал на екипа ·
 * cancelled — човекът е отказал срещата и трябва да се премести ·
 * noshow — не се е явил на срещата: звъни се пак и се записва нов час ·
 * retry — обещано чуване, чийто ден е дошъл ·
 * waiting — не е вдигнал / чуване по-късно, може да върне обаждане ·
 * search — намерен през търсачката (върнал е обаждане, който и да е).
 */
export type LeadCardMode = "fresh" | "given" | "cancelled" | "noshow" | "retry" | "waiting" | "search" | "stari";

export const EKIP_ACTIONS = [
  "no_answer",
  "callback",
  "talked",
  "will_call",
  "meeting",
  "handoff",
  "not_interested",
  "dq",
  "wrong_number",
  "give_up",
  "note",
  "hide",
  // „🎓 Прати на уебинара“ (01.12.2026, Сезер) — lib/team/prati-na-uebinara-rules.ts
  "sent_to_webinar",
] as const;
export type EkipActionKind = (typeof EKIP_ACTIONS)[number];

export interface EkipActionResult {
  ok: boolean;
  message?: string;
  error?: string;
  /** Картата остава на екрана (бележка) — не се заменя със зеленото „готово“. */
  keep?: boolean;
  /** „🎓 Прати на уебинара“: какво да каже сетърът на човека веднага. */
  say?: string;
  /** „🎓 Прати на уебинара“: готовото съобщение за Viber и линкът към чата (null = невалиден номер). */
  viberTekst?: string;
  viberLink?: string | null;
  /**
   * Записах среща, а човекът има минала среща без изход (30.11.2026) — под отговора излизат
   * бутоните за изхода (Затворена / Оферта / DQ / Не се яви / Отменена), ако записващият може да ги отбележи.
   */
  hanging?: Array<{ id: string; whenIso: string; when: string; canMark: boolean }>;
}
