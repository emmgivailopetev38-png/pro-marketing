/* ---------------------------------------------------------------------------
   Поредицата „След уебинара“ (Ивайло, 30.11.2026, гласово): след обучението
   имейлите водят към безплатния разговор на ivailopetev.com/razgovor, докато
   календарът е отворен (до третия ден вечерта: сряда при уебинар в неделя, неделя при уебинар в четвъртък).

     П1 · ден +1, 10:30 — до всички записани без час; три пътеки: гледал /
          пропуснал / не знаем (ако Notifier няма данни за човека).
     П2 · ден +2, 19:00 — „утре в 22:00 затварям записването“ + Кати (менторската).
     П3 · ден +3, 12:30 — последният ден + условието „до първия плащащ клиент“;
          P.S. „след днес звъним само на записаните“.
   04.12.2026 (Ивайло: „имейл кампания… да си върви заедно с календара“ и „не им
   казвай, че може да не е за тях“): П2/П3 без „дали е за теб“ и без деня на
   уебинара, защото тръгват и до записаните само за предишното издание (29.11).
   Всеки линк носи ?v=e<n> — записването пази адреса, виждаме кое писмо е довело часа.
   В П2 и П3 човек, когото екипът не е чул, получава едно изречение отгоре:
   „звъняхме, разминахме се“ (има опит) или „не успяхме да се чуем“ (няма опит).

   Часовете са спрямо NA_ZHIVO.dateISO (българско време), не хардкоднати дати —
   следващото издание тръгва само със смяната на датата.

   Чист файл: без база и без мрежа — правилата и текстовете, за да се тестват.
   Изпращането е в ./sled-izprashtane.ts, вика го кронът /api/cron/uebinar.
   Подаръците след уебинара са страница (/podaraci), не писмо — П1 не дублира нищо.
--------------------------------------------------------------------------- */
import { NA_ZHIVO } from "./na-zhivo";
import { splitName } from "./capi";
import { TALKED_OUTCOMES, DQ_OUTCOME } from "@/lib/team/napredak-rules";

export type SledN = 1 | 2 | 3;
export type Pateka = "gledal" | "propusnal" | "neyasno";
export type Variant = "zvanyahme" | "nechuti" | null;

export const SLED = {
  /** Изключено = кронът не праща нищо от поредицата. */
  vklyucheni: true,
  /** [№, ден след уебинара, от колко часа, до колко часа] — българско време. */
  pisma: [
    [1, 1, "10:30", "21:00"],
    [2, 2, "19:00", "22:00"],
    [3, 3, "12:30", "20:00"],
  ] as ReadonlyArray<readonly [SledN, number, string, string]>,
  link: "ivailopetev.com/razgovor",
} as const;

export const EV_SLED = "uebinar_sled_imeil";
export const SLED_CREATED_BY = "uebinar_sled";

/* ------------------------------------------------------------ ВРЕМЕТО */

const TZ = "Europe/Sofia";

/** С колко ms българското време е пред UTC в този момент (+2 ч. зимата, +3 ч. лятото). */
function offsetMs(utcMs: number): number {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(utcMs / 1000) * 1000;
}

/** „YYYY-MM-DD“ в българско време. */
export function sofiaDen(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(ms));
}

/** Моментът (ms) „ден + plusDni, час hh:mm“ българско време спрямо деня на baseIso. */
export function sofiaChas(baseIso: string, plusDni: number, hhmm: string): number {
  const [y, m, d] = sofiaDen(Date.parse(baseIso)).split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d + plusDni, h, mi);
  return guess - offsetMs(guess);
}

/** Полунощ (ms) на българския ден, в който е `ms`. */
export function sofiaPolunosht(ms: number): number {
  const [y, m, d] = sofiaDen(ms).split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  return guess - offsetMs(guess);
}

/** Денят от седмицата на български, малки букви („неделя“, „сряда“). */
export function denIme(ms: number): string {
  return new Intl.DateTimeFormat("bg-BG", { timeZone: TZ, weekday: "long" }).format(new Date(ms)).toLowerCase();
}

/** Прозорецът на писмо №n: [от, до). */
export function prozorec(n: SledN, startIso: string = NA_ZHIVO.dateISO): { ot: number; do: number } {
  const p = SLED.pisma.find(([x]) => x === n)!;
  return { ot: sofiaChas(startIso, p[1], p[2]), do: sofiaChas(startIso, p[1], p[3]) };
}

/** Кое писмо от поредицата е дължимо СЕГА (най-много едно); null — нищо. */
export function dalzhimoSled(now: number, prateno: ReadonlySet<number>, startIso: string = NA_ZHIVO.dateISO): SledN | null {
  for (const [n] of SLED.pisma) {
    const w = prozorec(n, startIso);
    if (now >= w.ot && now < w.do && !prateno.has(n)) return n;
  }
  return null;
}

/** Работи ли поредицата изобщо сега (от П1 до края на П3) — за да не товарим крона извън нея. */
export function vPoredicata(now: number, startIso: string = NA_ZHIVO.dateISO): boolean {
  return now >= prozorec(1, startIso).ot && now < prozorec(3, startIso).do;
}

/* ------------------------------------------------------ КОЙ ПОЛУЧАВА */

export const BEZ_STAGE = new Set(["won", "offer_sent", "negotiating", "lost"]);

export interface Opit {
  activity_type: string;
  outcome: string | null;
}

export interface Sastoyanie {
  email: string | null;
  full_name: string | null;
  stage: string | null;
  followup_status: string | null;
  /** има жив запис в bookings (по имейл или телефон) */
  zapisalChas: boolean;
  otpisan: boolean;
  akademia: boolean;
  /** имейлът е на човек от екипа */
  ekip: boolean;
  /** обажданията/срещите на екипа след началото на уебинара */
  opiti: readonly Opit[];
  /** вече е получил писмо за уебинара днес */
  dnesImaPismo: boolean;
}

const TEST = /(^|[^a-z])test|тест|example\.(com|org)|@(promarketing\.pw|ivailopetev\.com)$/i;

export function eTest(email: string | null, ime: string | null): boolean {
  return TEST.test((email ?? "").trim()) || /(^|\s)(test|тест)/i.test(ime ?? "");
}

/** Защо човекът НЕ получава писмо сега (null — получава). */
export function zashtoNe(s: Sastoyanie): string | null {
  if (!(s.email ?? "").trim()) return "без имейл";
  if (s.otpisan) return "отписан";
  if (s.ekip || eTest(s.email, s.full_name)) return "екип/тест";
  if (BEZ_STAGE.has(s.stage ?? "")) return `етап ${s.stage}`;
  if (s.followup_status === "not_interested") return "незаинтересован";
  if (s.opiti.some((o) => o.activity_type === "call" && (o.outcome === "not_interested" || o.outcome === DQ_OUTCOME))) return "отказ по телефона";
  if (s.akademia) return "Академията";
  if (s.zapisalChas) return "записал час";
  if (s.dnesImaPismo) return "днес вече има писмо";
  return null;
}

/**
 * „Не сме го чули“: чули сме се (разговор, среща) → null; имало е опит
 * (обаждане, Ели) → „звъняхме“; нито един опит → „не успяхме да се чуем“.
 */
export function variantZa(opiti: readonly Opit[]): Variant {
  const chuli = opiti.some(
    (o) =>
      o.activity_type === "meeting" ||
      (o.activity_type === "call" && !!o.outcome && (TALKED_OUTCOMES.has(o.outcome) || o.outcome.startsWith("answered")))
  );
  if (chuli) return null;
  if (opiti.some((o) => o.activity_type === "call" || o.activity_type === "voice_outbound")) return "zvanyahme";
  return "nechuti";
}

/* ------------------------------------------------------------ ТЕКСТОВЕТЕ */

const PODPIS = "Ивайло Петев\n🌐 ivailopetev.com";

/** {име}, {денят} (денят на уебинара), {краен} (денят, в който календарът затваря). */
export const SLED_TEKSTOVE = {
  1: {
    gledal: {
      tema: "Снощи и следващата стъпка",
      tekst:
        "Здравей, {име},\n\nБлагодаря ти, че снощи беше с нас. Видя как AI намира в Google Maps фирмите без сайт и как Търсачът прави на всяка примерен сайт.\n\nСледващата стъпка е безплатен разговор с човек от екипа ми. Гледаме къде си сега и кой от плановете ти пасва, ако изобщо някой ти пасва.\n\nКалендарът е отворен до {краен} вечер: {линк}",
    },
    propusnal: {
      tema: "Какво пропусна в {денят}",
      tekst:
        "Здравей, {име},\n\nСнощи не те видях на обучението. Сигурно нещо те е задържало, {денят} вечер е все пак.\n\nПоказах на живо как AI намира в Google Maps фирмите без сайт в един град и как Търсачът прави на всяка примерен сайт. Запис няма, затова отворих безплатни разговори с екипа ми: показваме ти метода накратко и гледаме дали е за теб.\n\nКалендарът е отворен до {краен} вечер: {линк}",
    },
    neyasno: {
      tema: "След {денят} вечер",
      tekst:
        "Здравей, {име},\n\nБлагодаря ти, че се записа за обучението снощи. Ако беше с нас, видя как AI намира в Google Maps фирмите без сайт и как Търсачът прави на всяка примерен сайт. Ако не успя да влезеш, запис няма, затова отворих безплатни разговори с екипа ми.\n\nНа разговора гледаме къде си сега и дали този начин за допълнителен доход е за теб.\n\nКалендарът е отворен до {краен} вечер: {линк}",
    },
  },
  2: {
    tema: "Утре в 22:00 затварям записването",
    tekst:
      "Здравей, {име},\n\n{ред}Утре в 22:00 затварям записването за разговорите след обучението. После екипът ми звъни само на хората, които са си записали час.\n\nКати, психолог от Пловдив, мина менторската ми програма. Научи се да прави видеата си сама с AI и стигна близо 300 000 гледания на един клип, без пари за реклама. Под календара съм сложил нейния отзив и още три.\n\nИзбери си час, отнема 40 секунди: {линк}",
    redove: {
      zvanyahme: "Екипът ми ти звъня след обучението и се разминахме, затова ти пиша тук.",
      nechuti: "Още не успяхме да се чуем по телефона след обучението, затова ти пиша тук.",
    },
  },
  3: {
    tema: "Днес в 22:00 затварям записването",
    tekst:
      "Здравей, {име},\n\n{ред}Днес е последният ден. На обучението показах пътя от фирма без сайт в Google Maps до готово предложение за собственика, а на разговора с екипа ми гледаме как да го минеш в твоя град.\n\nАко в програмата изпълниш всичко и идваш на срещите, а резултат няма, работим с теб безплатно до първия ти плащащ клиент.\n\nЗаписването се затваря в 22:00: {линк}",
    ps: "P.S. След днес звъним само на записаните.",
    redove: {
      zvanyahme: "Звъняхме ти тези дни, но все не уцелвахме удобен момент.",
      nechuti: "По телефона така и не се чухме, така че те търся тук.",
    },
  },
} as const;

export interface SledPismo {
  tema: string;
  tekst: string;
  html: string;
}

/** Само темата и тялото (без футъра) — за прегледа и тестовете. */
export function sledTekst(n: SledN, opts: { pateka?: Pateka; variant?: Variant; fullName?: string | null; startIso?: string }): { tema: string; tyalo: string } {
  const startIso = opts.startIso ?? NA_ZHIVO.dateISO;
  const start = Date.parse(startIso);
  const denyat = denIme(start);
  const kraen = denIme(prozorec(3, startIso).ot);
  let tema: string;
  let tyalo: string;
  if (n === 1) {
    const d = SLED_TEKSTOVE[1][opts.pateka ?? "neyasno"];
    tema = d.tema;
    tyalo = `${d.tekst}\n\n${PODPIS}`;
  } else {
    const d = SLED_TEKSTOVE[n];
    const red = opts.variant ? `${d.redove[opts.variant]} ` : "";
    tema = d.tema;
    tyalo = `${d.tekst.replace("{ред}", red)}\n\n${PODPIS}${n === 3 ? `\n\n${SLED_TEKSTOVE[3].ps}` : ""}`;
  }
  const ime = splitName(opts.fullName ?? "").firstName;
  const zameni = (s: string) => s.replace(/\{денят\}/g, denyat).replace(/\{краен\}/g, kraen).replace(/\{линк\}/g, `${SLED.link}?v=e${n}`);
  tyalo = zameni(tyalo);
  tyalo = ime ? tyalo.replace(/\{име\}/g, ime) : tyalo.replace(/,? ?\{име\},?/g, ",").replace(/^Здравей,,/m, "Здравей,");
  return { tema: zameni(tema), tyalo };
}

/** Писмото, готово за пращане — същият вид и същият футър за отписване като писмата преди уебинара. */
export function sglobiSled(
  n: SledN,
  opts: { pateka?: Pateka; variant?: Variant; fullName?: string | null; otpisvane: string; startIso?: string }
): SledPismo {
  const { tema, tyalo } = sledTekst(n, opts);
  const footer = `Получаваш това писмо, защото се записа за безплатното обучение „${NA_ZHIVO.name}“ на ivailopetev.com. Ако не искаш повече писма за него: ${opts.otpisvane}`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#1c1917;max-width:560px">${tyalo
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${linkove(escapeHtml(p)).replace(/\n/g, "<br/>")}</p>`)
    .join("")}<p style="margin:24px 0 0;font-size:12px;color:#78716c">${escapeHtml(footer).replace(
    escapeHtml(opts.otpisvane),
    `<a href="${escapeHtml(opts.otpisvane)}" style="color:#78716c">отпиши ме</a>`
  )}</p></div>`;
  return { tema, tekst: `${tyalo}\n\n--\n${footer}`, html };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Голите адреси (ivailopetev.com/…, https://…) стават линкове — като в писмата преди уебинара. */
function linkove(s: string): string {
  return s.replace(/(https?:\/\/[^\s<]+|ivailopetev\.com\/[a-z0-9/?=&-]+)/gi, (m) => {
    const href = m.startsWith("http") ? m : `https://${m}`;
    return `<a href="${href}" style="color:#17693a">${m}</a>`;
  });
}
