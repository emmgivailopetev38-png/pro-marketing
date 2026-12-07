import { UEBINAR_LINKOVE } from "./linkove";
import { calendarUrl } from "./na-zhivo";
import { AB_PATH_B, type Varianta } from "./ab";

/**
 * Домейнът на уебинара — ivailopetev.com (вързан на 23.11.2026).
 *
 * На него живее само страницата за записване (/na-zhivo): началната му
 * страница Е лендингът, а всичко останало отива на основния сайт. Така
 * рекламите водят на чист адрес с името на Ивайло, без менюто и
 * страниците на promarketing.pw.
 *
 * Тук е и чисто новият Meta пиксел, който се учи само от уебинара —
 * зарежда се на лендинга вместо основния (виж MetaPixel.tsx).
 */

export const UEBINAR_HOSTS: readonly string[] = ["ivailopetev.com", "www.ivailopetev.com"];
export const UEBINAR_ORIGIN = "https://ivailopetev.com";
export const GLAVEN_ORIGIN = "https://promarketing.pw";

/** Пътят на лендинга в приложението (на основния сайт се отваря и директно). */
export const UEBINAR_PATH = "/na-zhivo";

/**
 * Подаръците за останалите до края (ivailopetev.com/podaraci). В приложението
 * живеят под /na-zhivo/podaraci — чистият адрес се пренаписва натам.
 */
export const PODARACI_PATH = "/podaraci";

/** /podaraci и /podaraci/… → вътрешният път /na-zhivo/podaraci… (иначе null). */
export function podaraciRewrite(pathname: string, search = ""): string | null {
  if (pathname !== PODARACI_PATH && !pathname.startsWith(`${PODARACI_PATH}/`)) return null;
  const p = pathname.replace(/\/+$/, "") || PODARACI_PATH;
  return `${UEBINAR_PATH}${p}${search}`;
}

/**
 * Meta пиксел „Ивайло Петев AI · уебинар (ivailopetev.com)“ — набор от данни
 * 29198929629764170 в портфолиото Top Helper, вързан към IVO 1AD.
 * Идентификаторът е публичен (вижда се в кода на всяка страница с пиксел).
 */
export const UEBINAR_PIXEL_ID = "29198929629764170";

/**
 * Страниците на директната фуния (promarketing.pw) — и те учат уебинарния
 * пиксел: рекламата „Консултация“ оптимизира по Lead на 29198929629764170,
 * където е целият learning от уебинарните кампании (03.12.2026).
 */
export const DIREKTNA_PATHS: readonly string[] = ["/konsultacia", "/programa"];

/**
 * Безплатният стратегически разговор (рекламата „Стратегически разговор“ за
 * програмата „Пари с AI“) живее на домейна на уебинара: ivailopetev.com/konsultacia
 * (Ивайло, 07.12.2026). В приложението е /na-zhivo/konsultacia; старият адрес
 * promarketing.pw/konsultacia пренасочва натам (konsultaciaKamUebinar, proxy.ts).
 */
export const KONSULTACIA_PATH = "/konsultacia";
export const KONSULTACIA_URL = `${UEBINAR_ORIGIN}${KONSULTACIA_PATH}`;
const KONSULTACIA_VATRE = `${UEBINAR_PATH}${KONSULTACIA_PATH}`;

/** Истинският основен домейн — само там старият адрес пренасочва (preview-тата и localhost показват страницата). */
export const GLAVNI_HOSTS: readonly string[] = ["promarketing.pw", "www.promarketing.pw"];

/**
 * Иконите на уебинара (снимката на Ивайло), манифестът и картинката при
 * споделяне — public/ivailo/. Имената са нови (ikona*), за да не взима
 * браузърът старата иконка на Pro Marketing от кеша си.
 */
export const IVAILO_ASSETS = "/ivailo";

function chistHost(host: string | null | undefined): string {
  return (host ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

export function isUebinarHost(host: string | null | undefined): boolean {
  return UEBINAR_HOSTS.includes(chistHost(host));
}

/**
 * promarketing.pw/konsultacia → https://ivailopetev.com/konsultacia + search (307), UTM и fbclid
 * се пазят. Само на promarketing.pw и www.promarketing.pw; иначе null.
 */
export function konsultaciaKamUebinar(host: string | null | undefined, pathname: string, search = ""): string | null {
  if (!GLAVNI_HOSTS.includes(chistHost(host))) return null;
  if (pathname !== KONSULTACIA_PATH && pathname !== `${KONSULTACIA_PATH}/`) return null;
  return `${KONSULTACIA_URL}${search}`;
}

export type UebinarHostAction =
  | { kind: "next" }
  | { kind: "rewrite"; to: string }
  | { kind: "redirect"; to: string; status: 307 | 308 };

/**
 * Какво става със заявка, дошла на домейна на уебинара.
 *   www.…            → без www (308)
 *   /                → показва лендинга (rewrite към /na-zhivo), адресът остава чист
 *   /podaraci…       → подаръците (rewrite към /na-zhivo/podaraci…)
 *   /na-zhivo        → / (един адрес за една страница)
 *   /na-zhivo/podaraci… → /podaraci… (чистият адрес)
 *   /konsultacia     → стратегическият разговор (rewrite към /na-zhivo/konsultacia)
 *   /na-zhivo/konsultacia → /konsultacia (чистият адрес)
 *   /razgovor        → календарът (rewrite към /na-zhivo/razgovor); /na-zhivo/razgovor → /razgovor
 *   /api/…, /_next/… → минават (формата записва през /api/uebinar/register)
 *   всичко друго     → същият път на основния сайт
 * `search` е с въпросителната (както го дава `nextUrl.search`) — UTM и fbclid се пазят.
 */
/** `varianta` — A/B тестът на лендинга (lib/uebinar/ab.ts): Б се показва от /na-zhivo/b на същия адрес. */
export function uebinarHostAction(host: string, pathname: string, search = "", varianta: Varianta = "A"): UebinarHostAction {
  const h = chistHost(host);
  if (h.startsWith("www.")) {
    return { kind: "redirect", to: `${UEBINAR_ORIGIN}${pathname}${search}`, status: 308 };
  }
  if (pathname === "/") return { kind: "rewrite", to: `${varianta === "B" ? AB_PATH_B : UEBINAR_PATH}${search}` };
  const podaraci = podaraciRewrite(pathname, search);
  if (podaraci) return { kind: "rewrite", to: podaraci };
  if (pathname === UEBINAR_PATH || pathname === `${UEBINAR_PATH}/`) {
    return { kind: "redirect", to: `${UEBINAR_ORIGIN}/${search}`, status: 307 };
  }
  const vatreshen = `${UEBINAR_PATH}${PODARACI_PATH}`;
  if (pathname === vatreshen || pathname.startsWith(`${vatreshen}/`)) {
    const chist = pathname.slice(UEBINAR_PATH.length).replace(/\/+$/, "");
    return { kind: "redirect", to: `${UEBINAR_ORIGIN}${chist}${search}`, status: 307 };
  }
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return { kind: "next" };
  // Кратките линкове от SMS-ите и писмата (виж linkove.ts); докато ги няма — лендингът.
  if (pathname === "/viber") return { kind: "redirect", to: UEBINAR_LINKOVE.viberKanal ?? `${UEBINAR_ORIGIN}/`, status: 307 };
  // /vlez предава параметрите (?email=…) към страницата за влизане на Notifier — тя предпопълва имейла (Алекс, 29.11.2026).
  if (pathname === "/vlez") return { kind: "redirect", to: `${UEBINAR_LINKOVE.zoom ?? `${UEBINAR_ORIGIN}/`}${search}`, status: 307 };
  // Нахъсващият линк от презентацията (Ивайло, 01.12.2026: „ivailopetev.com/promqna…
  // нещо нахъсващо да е линкът“). Пренасочва към /razgovor, не пренаписва: така
  // броенето „от уебинара“ (source_url съдържа /razgovor) си работи. /promqna е
  // резерва за изписване по слух.
  if (pathname === "/promyana" || pathname === "/promqna") {
    return { kind: "redirect", to: `${UEBINAR_ORIGIN}/razgovor${search}`, status: 307 };
  }
  // Безплатният стратегически разговор от рекламата (Ивайло, 07.12.2026: фунията на
  // домейна на уебинара, с неговия пиксел). Адресът остава /konsultacia.
  if (pathname === KONSULTACIA_PATH || pathname === `${KONSULTACIA_PATH}/`) {
    return { kind: "rewrite", to: `${KONSULTACIA_VATRE}${search}` };
  }
  if (pathname === KONSULTACIA_VATRE || pathname === `${KONSULTACIA_VATRE}/`) {
    return { kind: "redirect", to: `${KONSULTACIA_URL}${search}`, status: 307 };
  }
  // „Запишете си разговор“ от презентацията → чистата страница само с календара
  // (Ивайло, 29.11.2026: „само календар и да се запишат среща“). Адресът остава /razgovor.
  if (pathname === "/razgovor" || pathname === "/razgovor/") {
    return { kind: "rewrite", to: `/na-zhivo/razgovor${search}` };
  }
  if (pathname === `${UEBINAR_PATH}/razgovor` || pathname === `${UEBINAR_PATH}/razgovor/`) {
    return { kind: "redirect", to: `${UEBINAR_ORIGIN}/razgovor${search}`, status: 307 };
  }
  // „Запази си часа в календара“ от писмата — кратък линк на домейна (Resend: линковете да са от домейна на подателя).
  if (pathname === "/kalendar") return { kind: "redirect", to: calendarUrl(), status: 307 };
  // Иконите, манифестът и картинката при споделяне на уебинара (public/ivailo/).
  if (pathname.startsWith(`${IVAILO_ASSETS}/`)) return { kind: "next" };
  return { kind: "redirect", to: `${GLAVEN_ORIGIN}${pathname}${search}`, status: 307 };
}
