/**
 * „🔥 Затоплящи материали“ (07.12.2026, оперативката на екипа по продажбите: Рей от RevStream,
 * Тео и Жорката клоузъри, Сезер сетър): „в CRM-а да се добави една графа — да има линкчета за
 * видеа… затоплящи материали, и да си е пълничко там… като дойде време за follow-up-и — цак,
 * цак — взимаме си всяко нещо и могат да си го пратят“.
 *
 * Линковете са в ekip_linkove (vid 'zatoplyane', lib/team/ekip-linkove.ts). Тук са само чистите
 * правила, без база и без "server-only" — ползват ги и картата на лийда, и сървърът:
 * категориите, кой вижда и кой добавя, проверката на нов линк, малкото име и готовото съобщение.
 *
 * Съобщението следва правилата за Viber към лийд (както 📬 Follow-up, lib/team/follow-up.ts):
 * до 3 изречения след поздрава · лек въпрос накрая · линкът гол, на отделен ред · „🌐 promarketing.pw“
 * отдолу · без цени, без обещания за доход, без натиск. „Ти“ по подразбиране, „Вие“ с главна буква.
 */
import { followUpText } from "./follow-up";
import { pravoNa, type Kto } from "./prava";

export const ZATOPLYANE_KATEGORII = ["otzivi", "kakvo-pravim", "dokazatelstva", "firmi", "pdf"] as const;
export type ZatoplyaneKategoriya = (typeof ZATOPLYANE_KATEGORII)[number];
/** Линк с непозната категория (записан на ръка в базата) — излиза най-отдолу, в „Други“. */
export type ZatoplyaneGrupa = ZatoplyaneKategoriya | "drugo";

export const ZATOPLYANE_KATEGORIYA_LABEL: Record<ZatoplyaneGrupa, string> = {
  otzivi: "⭐ Отзиви",
  "kakvo-pravim": "🎬 Какво правим",
  dokazatelstva: "📊 Доказателства",
  firmi: "🏢 За фирми",
  pdf: "📄 PDF след разговор",
  drugo: "📎 Други",
};

export function isZatoplyaneKategoriya(v: unknown): v is ZatoplyaneKategoriya {
  return typeof v === "string" && (ZATOPLYANE_KATEGORII as readonly string[]).includes(v);
}

/** Един ред от списъка — каквото вижда екипът (без active и дати). */
export interface ZatoplyashtLink {
  id: string;
  ime: string;
  url: string;
  /** кога да го пратиш — един ред (колоната opisanie) */
  koga: string | null;
  kategoriya: string | null;
  red: number;
  /** кой от екипа го е добавил; null = засято от Ивайло */
  dobavil: string | null;
}

/**
 * Кой вижда затоплящите материали: който може и да ги праща — сетърът, клоузърът, мениджърът,
 * Ивайло и профил с включена опашка / лийдове / продажби. Консултантът (само гледа) и
 * „Напомняния“ — не. Същото правило като добавянето на линк (prava.ts, „zatoplyane“).
 */
export function vizhdaZatoplyane(kto: Kto | null | undefined): boolean {
  return !!kto && pravoNa(kto, "zatoplyane") === null;
}

/** Линковете по категории, в реда на ZATOPLYANE_KATEGORII; непознатата категория отива в „Други“. */
export function poKategorii<T extends { kategoriya: string | null }>(linkove: T[]): Array<{ grupa: ZatoplyaneGrupa; label: string; linkove: T[] }> {
  const grupi: ZatoplyaneGrupa[] = [...ZATOPLYANE_KATEGORII, "drugo"];
  return grupi.map((grupa) => ({
    grupa,
    label: ZATOPLYANE_KATEGORIYA_LABEL[grupa],
    linkove: linkove.filter((l) => (isZatoplyaneKategoriya(l.kategoriya) ? l.kategoriya : "drugo") === grupa),
  }));
}

// ——— проверката на нов линк (сървърът я прави наново, каквото и да прати формата) ———

export type Proverka<T> = { ok: true; value: T } | { ok: false; error: string };

/** Само http/https, без интервали, без потребител и парола, без пренасочване на Google. Линкът се пази точно както е. */
export function proveriUrl(raw: unknown): Proverka<string> {
  const s = String(raw ?? "").trim();
  if (!s) return { ok: false, error: "Сложи линка." };
  if (s.length > 500) return { ok: false, error: "Линкът е твърде дълъг (до 500 знака)." };
  if (/\s/.test(s)) return { ok: false, error: "В линка има интервал. Копирай го наново." };
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return { ok: false, error: "Това не е линк. Трябва да започва с https://" };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, error: "Само линкове с https:// или http://." };
  if (u.username || u.password) return { ok: false, error: "Линкът не може да съдържа потребител и парола." };
  const host = u.hostname.toLowerCase();
  if (!host.includes(".")) return { ok: false, error: "Липсва домейнът (напр. promarketing.pw)." };
  // Правилото на Ивайло: линкът точно какъвто е, никога през google.com/url?q=…
  if (/(^|\.)google\.[a-z.]+$/.test(host) && u.pathname === "/url") {
    return { ok: false, error: "Това е пренасочване през Google. Сложи истинския линк, без google.com/url?…" };
  }
  return { ok: true, value: s };
}

export interface NovZatoplyasht {
  ime: string;
  url: string;
  kategoriya: ZatoplyaneKategoriya;
  koga: string;
}

const edinRed = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

/** Формата „➕ Добави линк“: заглавие, линк, категория и кога да се праща (един ред). */
export function proveriNovLink(input: { ime?: unknown; url?: unknown; kategoriya?: unknown; koga?: unknown }): Proverka<NovZatoplyasht> {
  const ime = edinRed(input.ime);
  if (ime.length < 3) return { ok: false, error: "Напиши заглавие — какво е това (поне 3 знака)." };
  if (ime.length > 120) return { ok: false, error: "Заглавието е до 120 знака." };
  const url = proveriUrl(input.url);
  if (!url.ok) return url;
  if (!isZatoplyaneKategoriya(input.kategoriya)) return { ok: false, error: "Избери категория." };
  const koga = edinRed(input.koga);
  if (koga.length < 3) return { ok: false, error: "Напиши с един ред кога да се праща (на кого, след какво)." };
  if (koga.length > 200) return { ok: false, error: "„Кога да го пратиш“ е до 200 знака — един ред." };
  return { ok: true, value: { ime, url: url.value, kategoriya: input.kategoriya, koga } };
}

// ——— малкото име и готовото съобщение ———

/** Титли и думи, които не са име: „д-р Иванова“, „ДУБЛИКАТ Иван Петров“, „Без име“. */
const NE_E_IME = /^(д-р|др|доц|проф|инж|арх|адв|г-н|г-жа|г-ца|dr|mr|mrs|ms|дубликат|тест|без|име|клиент|лийд)\.?$/i;

/** „ИВАН“ и „иван“ → „Иван“; „Анна-мария“ → „Анна-Мария“; написаното с главни и малки остава. */
function glavna(w: string): string {
  if (w !== w.toUpperCase() && w !== w.toLowerCase()) return w;
  return w
    .toLowerCase()
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("-");
}

/**
 * Малкото име от картона: първата дума, която е име („Иван Петров“ → „Иван“). Без титлите
 * отпред и без емоджита и знаци по краищата. Телефон, имейл или нещо странно → "" и
 * съобщението започва само със „Здравей!“. Полето се поправя на ръка (галеното име: „Жоро“).
 */
export function malkoIme(full: string | null | undefined): string {
  const dumi = String(full ?? "").normalize("NFC").trim().split(/\s+/).filter(Boolean);
  for (const d of dumi) {
    const w = d.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
    if (!w || NE_E_IME.test(w) || NE_E_IME.test(d)) continue;
    if (!/^\p{L}+(?:-\p{L}+)*$/u.test(w) || w.length < 2 || w.length > 20) return "";
    return glavna(w);
  }
  return "";
}

export type ZatopliForma = "ti" | "vie";

/**
 * Шаблоните по категория — кратки, на „ти“ и „Вие“; {ime} е малкото име. Всеки започва
 * различно, за да не звучат като от машина, когато човекът получи два подред.
 */
const SHABLONI: Record<ZatoplyaneGrupa, Record<ZatopliForma, string>> = {
  otzivi: {
    ti: "Здравей, {ime}! Сетих се за теб, като видях какво разказва наш клиент със свои думи. Отнема около 2 минути. Какво ще кажеш, като го видиш?",
    vie: "Здравейте, {ime}! Сетих се за Вас, като видях какво разказва наш клиент със свои думи. Отнема около 2 минути. Какво ще кажете, като го видите?",
  },
  "kakvo-pravim": {
    ti: "Здравей, {ime}! Това е най-краткият начин да видиш как работим отвътре. Разгледай го, когато имаш 10 спокойни минути. Кое ти стана най-интересно?",
    vie: "Здравейте, {ime}! Това е най-краткият начин да видите как работим отвътре. Разгледайте го, когато имате 10 спокойни минути. Кое Ви стана най-интересно?",
  },
  dokazatelstva: {
    ti: "Здравей, {ime}! Пращам ти доказателствата на едно място: истинските числа и думите на клиентите ни. Можеш да провериш всичко сам. Кое ти е най-важно да видиш?",
    vie: "Здравейте, {ime}! Пращам Ви доказателствата на едно място: истинските числа и думите на клиентите ни. Можете да проверите всичко сами. Кое Ви е най-важно да видите?",
  },
  firmi: {
    ti: "Здравей, {ime}! Виж какво сме правили за други фирми, с истински примери от работата им. Отнема около 5 минути. Коя част от работата при теб отнема най-много време сега?",
    vie: "Здравейте, {ime}! Вижте какво сме правили за други фирми, с истински примери от работата им. Отнема около 5 минути. Коя част от работата при Вас отнема най-много време сега?",
  },
  pdf: {
    ti: "Здравей, {ime}! Ето файла, за който стана дума. Чете се за около 5 минути от телефона. Кое от него ти е най-полезно?",
    vie: "Здравейте, {ime}! Ето файла, за който стана дума. Чете се за около 5 минути от телефона. Кое от него Ви е най-полезно?",
  },
  drugo: {
    ti: "Здравей, {ime}! Пращам ти нещо кратко, което мисля, че ще ти е полезно. Какво мислиш, като го разгледаш?",
    vie: "Здравейте, {ime}! Пращам Ви нещо кратко, което мисля, че ще Ви е полезно. Какво мислите, като го разгледате?",
  },
};

export function zatopliShablon(kategoriya: string | null | undefined): Record<ZatopliForma, string> {
  return SHABLONI[isZatoplyaneKategoriya(kategoriya) ? kategoriya : "drugo"];
}

/** Готовото съобщение за Viber/WhatsApp: поздрав с името, текстът, линкът на отделен ред, подписът. */
export function zatopliSaobshtenie(link: Pick<ZatoplyashtLink, "url" | "kategoriya">, ime: string, forma: ZatopliForma = "ti"): string {
  return followUpText(zatopliShablon(link.kategoriya)[forma], ime, link.url);
}
