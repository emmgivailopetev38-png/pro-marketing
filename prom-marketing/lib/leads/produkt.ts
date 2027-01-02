/**
 * „Продукт“ на лийда — за кое от двете е дошъл човекът (07.12.2026, Ивайло:
 * „пълна синхронизация от рекламите и в CRM-а, и в системата на момчетата, за
 * да виждат кои лийдове са за AI автоматизации и кои за програмата“).
 *
 *   🏢 AI автоматизации — фирмите. Страницата „Pro Marketing LTD“ (B2B, AI одит,
 *      наръчникът и курсът за собственика, обучението по АЗ), сайтът
 *      promarketing.pw, чатботът, Ели.
 *   🎓 Програма — „Пари с AI“. Страницата „Ивайло Петев AI“ (формата
 *      „Стратегически разговор“), /konsultacia и /programa, уебинарите,
 *      Академията, кампаниите „Пари с AI“, „Покрай работата“, менторската.
 *
 * Един източник на истина за картата в „Звънене“, „Всички лийдове“ (чиповете и
 * филтрите), „💼 Продажби“, картона в CRM-а и писмото за нов лийд. Уебхукът на
 * Meta записва продукта в metadata на активността `meta_lead` още при влизането;
 * за старите лийдове се смята тук — от кампанията, формата и източника.
 *
 * Печели ПОСЛЕДНАТА заявка на човека: Meta форма или записване за програмата
 * (уебинар, /konsultacia, /programa). Без такава — източникът на картона (той е
 * първото докосване); накрая попълнена фирма или дейност → фирма.
 *
 * Чист файл (без база и без "server-only") — ползват го браузърът и тестовете.
 * Четенето от базата е в produkt-db.ts.
 */
import { IVAILO_PAGE_ID, PRO_MARKETING_PAGE_ID } from "@/lib/meta/pages";
import { RUCHEN_AKTIVNOST } from "./ruchen";

export const PRODUKTI = ["ai_avtomatizacii", "programa"] as const;
export type Produkt = (typeof PRODUKTI)[number];

export const PRODUKT_INFO: Record<Produkt, { label: string; hint: string }> = {
  ai_avtomatizacii: {
    label: "🏢 AI автоматизации",
    hint: "Фирма, която иска AI автоматизации и системи (Pro Marketing LTD)",
  },
  programa: {
    label: "🎓 Програма",
    hint: "Човек за програмата „Пари с AI“: стратегическият разговор и уебинарите (Ивайло Петев AI)",
  },
};

export function isProdukt(v: unknown): v is Produkt {
  return v === "ai_avtomatizacii" || v === "programa";
}

export function produktLabel(p: Produkt | null | undefined): string | null {
  return p && isProdukt(p) ? PRODUKT_INFO[p].label : null;
}

/** „nito“ = нито едното, нито другото (трейдинг ботът) — спира и резервните правила. */
type Prisada = Produkt | "nito";

/** Една Meta заявка — каквото пише в metadata на активността `meta_lead` (или в meta_leads). */
export interface MetaZayavka {
  /** записан от уебхука при влизането (от 07.12.2026) */
  produkt?: unknown;
  page_id?: string | null;
  form_id?: string | null;
  form_name?: string | null;
  campaign_name?: string | null;
  adset_name?: string | null;
  meta_lead_id?: string | null;
}

// ── Имената на кампанията / ад сета / формата ──────────────────────────────
// Ред в едно име: явно за фирми → програмата → трейдинг → общо за фирми.
// „Пари с AI · … · форма БИЗНЕС“: кампанията казва програмата и тя печели,
// защото кампанията се проверява преди формата.
const FIRMI_YAVNO = /\bb2b\b|за\s+фирми|за\s+собственик/i;
const PROGRAMA_IMENA =
  /пари\s+с\s+ai|покрай\s+работата|менторск|академи[яи]|втори\s+доход|допълнителен\s+доход|доход\s+за\s+хора|стратегически\s+разговор|уебинар/i;
const NITO_IMENA = /trading|трейдинг/i;
const FIRMI_IMENA = /автоматизац|бизнес|ai\s*одит|\bcrm\b|срм|гласов\s+агент/i;

function otIme(name: string | null | undefined): Prisada | null {
  const n = (name ?? "").trim();
  if (!n) return null;
  if (FIRMI_YAVNO.test(n)) return "ai_avtomatizacii";
  if (PROGRAMA_IMENA.test(n)) return "programa";
  if (NITO_IMENA.test(n)) return "nito";
  if (FIRMI_IMENA.test(n)) return "ai_avtomatizacii";
  return null;
}

/**
 * Формите, по които личи сигурно, и без име (meta_leads.form_name е празно за
 * лийдовете отпреди 07.10.2026). Останалите стари форми са на „Pro Marketing LTD“
 * и са за фирми — тях ги хваща правилото по подразбиране долу.
 */
const FORMI: Readonly<Record<string, Prisada>> = {
  "1170162689163584": "programa", // „Стратегически разговор · Допълнителен доход с AI · 12.2026 · v3 (отсяващи въпроси)“ (Ивайло Петев AI)
  "3062054670810313": "programa", // „Стратегически разговор · Допълнителен доход с AI · 12.2026 · v2“ (Ивайло Петев AI)
  "2162249194681625": "programa", // „Консултация · Допълнителен доход с AI · 12.2026“ (Ивайло Петев AI)
  "2092849658042640": "programa", // „ПАРИ С AI · менторска 4 мес · филтър“ (09.11)
  "3062805607239108": "programa", // „ПОКРАЙ РАБОТАТА · безплатен разговор 20 мин“ (08.11)
  "1114835581236832": "programa", // „Менторска програма · кандидатстване“ (10.2026)
  "2089140528450682": "ai_avtomatizacii", // „B2B · AI одит 45 мин · звъни екипът · 07.12“
  "1046695678065967": "nito", // „Trading Bot / AI / Индикатори“ (08.2026)
};

const STRANICI: Readonly<Record<string, Produkt>> = {
  [PRO_MARKETING_PAGE_ID]: "ai_avtomatizacii",
  [IVAILO_PAGE_ID]: "programa",
};

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** Има ли по какво да се познае заявката (празната metadata на ръчно вписан чужд лийд — няма). */
function imaInfo(m: MetaZayavka): boolean {
  return [m.produkt, m.page_id, m.form_id, m.form_name, m.campaign_name, m.adset_name, m.meta_lead_id].some((v) => str(v) !== "");
}

/**
 * Продуктът по една Meta заявка: записаният от уебхука → имената (кампания, ад
 * сет, форма) → id-то на формата → страницата. null = не личи.
 */
function prisadaOtMeta(m: MetaZayavka): Prisada | null {
  if (isProdukt(m.produkt)) return m.produkt;
  for (const name of [m.campaign_name, m.adset_name, m.form_name]) {
    const p = otIme(name);
    if (p) return p;
  }
  const byForm = FORMI[str(m.form_id)];
  if (byForm) return byForm;
  return STRANICI[str(m.page_id)] ?? null;
}

/** Продуктът на Meta заявка (за уебхука, при влизането на лийда). null = не личи или е трейдинг. */
export function produktOtMeta(m: MetaZayavka | null | undefined): Produkt | null {
  if (!m) return null;
  const p = prisadaOtMeta(m);
  return p === "nito" ? null : p;
}

/**
 * Минава ли новият Meta лийд през 50/50 с Ивайло (routeNewLead → split, lib/team/split-rules.ts).
 *
 * Програмата — НЕ: лийдът отива при сетъра, а той записва срещите при клоузърите, точно
 * както /konsultacia и /programa (решението на Ивайло от 03.12.2026 за директната кампания;
 * формата „Ивайло Петев AI“ и лендингът са A/B тест, затова рутирането е еднакво — 07.12.2026).
 * Фирмите (Pro Marketing LTD) и неясните — с 50/50, както досега, докато Ивайло не каже друго.
 */
export function splitZaProdukt(produkt: Produkt | null | undefined): boolean {
  return produkt !== "programa";
}

// ── Източникът на картона (contacts.source) ─────────────────────────────────
const PROGRAMA_IZVORI = new Set(["konsultacia", "programa", "razgovor", "akademia"]);
/** Същите „бизнес канали“, които досега правеха „🏢 Фирми“ в „Всички лийдове“. */
/** „kampania“ — въпросникът на страницата на кампанията (lib/leads/kampania-liid.ts): какво от работата на екипа може да поеме AI. */
const FIRMI_IZVORI = new Set(["meta_lead", "website_form", "site_chatbot", "voice_web", "voice_phone", "sait-obuchenie-az", "kampania"]);
const NITO_IZVORI = new Set(["trading_funnel"]);
/** Не са лийдове — личните контакти на Ивайло; попълнената фирма не ги прави „🏢“. */
const NE_SA_LIIDOVE = new Set(["hermes", "manual"]);

function prisadaOtIzvor(source: string | null | undefined): Prisada | null {
  const s = str(source);
  if (!s) return null;
  if (PROGRAMA_IZVORI.has(s) || s.startsWith("uebinar") || s.startsWith("razgovor")) return "programa";
  if (FIRMI_IZVORI.has(s)) return "ai_avtomatizacii";
  if (NITO_IZVORI.has(s)) return "nito";
  return null;
}

/** Продуктът само по източника — за местата, където друго няма. */
export function produktOtIzvor(source: string | null | undefined): Produkt | null {
  const p = prisadaOtIzvor(source);
  return p === "nito" ? null : p;
}

export interface ProduktVhod {
  /** contacts.source */
  source?: string | null;
  /** ПОСЛЕДНАТА Meta заявка на човека и кога е (occurred_at на активността) */
  meta?: (MetaZayavka & { at?: string | null }) | null;
  /** последното записване за програмата: уебинар, /konsultacia, /programa */
  programaAt?: string | null;
  /** „➕ Нов лийд“ на ръка от екипа (11.12.2026): изборът „За какво“ и кога е вписан */
  ruchno?: { produkt: Produkt; at: string } | null;
  company?: string | null;
  business?: string | null;
}

function vreme(at: string | null | undefined): number {
  const t = Date.parse(str(at));
  return Number.isFinite(t) ? t : Number.NEGATIVE_INFINITY;
}

function krai(p: Prisada): Produkt | null {
  return p === "nito" ? null : p;
}

/**
 * За кое е лийдът: 'ai_avtomatizacii' | 'programa' | null (не личи).
 *
 * 1) Последната заявка печели: Meta формата или записването за програмата.
 *    Meta заявка, по която не личи, е за фирми — всички до 07.12.2026 са от
 *    „Pro Marketing LTD“, а новите носят продукта си от уебхука.
 * 2) Без заявки — източникът на картона.
 * 3) Накрая попълнена фирма/дейност → фирма (освен личните контакти на Ивайло).
 */
export function produktZaLiid(v: ProduktVhod): Produkt | null {
  const meta = v.meta && imaInfo(v.meta) ? (prisadaOtMeta(v.meta) ?? "ai_avtomatizacii") : null;
  const programa = str(v.programaAt) ? vreme(v.programaAt) : null;
  // Вписан на ръка с „За какво“ — той е заявката, докато не дойде по-нова (Meta форма, записване).
  if (v.ruchno && isProdukt(v.ruchno.produkt)) {
    const t = vreme(v.ruchno.at);
    if ((!meta || t >= vreme(v.meta?.at)) && (programa === null || t >= programa)) return v.ruchno.produkt;
  }
  if (meta && programa !== null) return programa > vreme(v.meta?.at) ? "programa" : krai(meta);
  if (meta) return krai(meta);
  if (programa !== null) return "programa";

  const izvor = prisadaOtIzvor(v.source);
  if (izvor) return krai(izvor);
  if (NE_SA_LIIDOVE.has(str(v.source))) return null;
  if (str(v.company) || str(v.business)) return "ai_avtomatizacii";
  return null;
}

// ── Откъде е дошъл — разбираемо, вместо суровия source ───────────────────────
const IZVOR_OPISANIE: Readonly<Record<string, string>> = {
  konsultacia: "Стратегически разговор от сайта (/konsultacia)",
  programa: "Кандидатура от сайта (/programa)",
  razgovor: "Записан разговор (/razgovor)",
};

/** „Стратегически разговор от сайта (/konsultacia)“ — за редовете, до които стои чипът на продукта. null = няма такъв. */
export function izvorOpisanie(source: string | null | undefined): string | null {
  return IZVOR_OPISANIE[str(source)] ?? null;
}

/** „🎓 Програма · стратегически разговор от сайта (/konsultacia)“ — където чип няма (картонът, писмата). null = няма такъв. */
export function izvorEtiket(source: string | null | undefined): string | null {
  const op = izvorOpisanie(source);
  return op ? `${PRODUKT_INFO.programa.label} · ${op.charAt(0).toLowerCase()}${op.slice(1)}` : null;
}

// ── От активностите на картона ──────────────────────────────────────────────
/** metadata.form_id на /konsultacia и /programa (lib/leads/direktna-funia.ts → FORM_ID). */
export const DIREKTNA_FORM_IDS: readonly string[] = ["sait-konsultacia", "sait-programa"];

export interface ProduktAktivnost {
  activity_type: string;
  occurred_at: string;
  /** четат се само ключовете на MetaZayavka и form_id; останалото няма значение */
  metadata?: Record<string, unknown> | null;
}

/**
 * Последната Meta заявка и последното записване за програмата — от активностите
 * на един човек, в какъвто и да е ред: `meta_lead`, `uebinar_registration` и
 * `website_form` от /konsultacia и /programa; плюс „За какво“ от „➕ Нов лийд“ (`ekip_ruchno`).
 */
export function signaliOtAktivnosti(rows: readonly ProduktAktivnost[]): Pick<ProduktVhod, "meta" | "programaAt" | "ruchno"> {
  let meta: (MetaZayavka & { at: string }) | null = null;
  let programaAt: string | null = null;
  let ruchno: { produkt: Produkt; at: string } | null = null;
  for (const r of rows) {
    const md = r.metadata ?? {};
    if (r.activity_type === RUCHEN_AKTIVNOST) {
      if (isProdukt(md.produkt) && (!ruchno || vreme(r.occurred_at) > vreme(ruchno.at))) ruchno = { produkt: md.produkt, at: r.occurred_at };
    } else if (r.activity_type === "meta_lead") {
      const z: MetaZayavka = {
        produkt: md.produkt,
        page_id: str(md.page_id) || null,
        form_id: str(md.form_id) || null,
        form_name: str(md.form_name) || null,
        campaign_name: str(md.campaign_name) || null,
        adset_name: str(md.adset_name) || null,
        meta_lead_id: str(md.meta_lead_id) || null,
      };
      if (!imaInfo(z)) continue;
      if (!meta || vreme(r.occurred_at) > vreme(meta.at)) meta = { ...z, at: r.occurred_at };
    } else if (
      r.activity_type === "uebinar_registration" ||
      (r.activity_type === "website_form" && DIREKTNA_FORM_IDS.includes(str(md.form_id)))
    ) {
      if (!programaAt || vreme(r.occurred_at) > vreme(programaAt)) programaAt = r.occurred_at;
    }
  }
  return { meta, programaAt, ruchno };
}
