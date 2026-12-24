/**
 * Офертите и цените за фирми (B2B) — ВЕРСИЯ 2 от 02.12.2026. ПРЕДЛОЖЕНИЕ:
 * обсъжда се с екипа и Рей преди финализиране.
 *
 * Едно място за цените: от тук четат „💶 Оферти и цени“ (/ekip/ceni →
 * components/ekip/B2bOffers.tsx), документът /ekip/dok/b2b-proces и
 * асистентът в /ekip. Източник: файл 09 (предложени B2B цени, версия 2) в папката
 * „B2B процес · 2026-12-02“ при Ивайло.
 *
 * Пазим цената БЕЗ ДДС; с ДДС се смята (× 1,2) — тестът сверява всяко число
 * с таблицата. Тук влизат САМО офертите и цените — нищо за вътрешните пари.
 *
 * 24.12.2026: новите минимуми на Ивайло. Нищо еднократно под 2 500 € без ДДС
 * (K, R, A3, W, пилотът и малките обучения се вдигнаха); маркетингът, който
 * правим ние, е 2 500 € инсталация и 1 800 € на месец. Отпаднаха даунселите
 * Kd1, Kd2, Rd1, Rd2 и Sd2, защото бяха под минимума.
 */
import { MIN_CENA, TAKSA_MARKETING, evro } from "@/lib/site/targovci";

export const B2B_STATUS = "Предложение · обсъждаме го с екипа преди финализиране · 02.12.2026 · минимумите от 24.12.2026";

/** ДДС (× 1,2) — цените в източника са кръгли и с ДДС, без стотинки. */
export const sDds = (bezDds: number): number => Math.round(bezDds * 1.2 * 100) / 100;

/** 1990 → „1 990“ (bg-BG не слага интервал при 4 цифри, а таблиците го искат). */
export function chislo(n: number): string {
  const [int, dec] = String(n).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return dec ? `${grouped},${dec.padEnd(2, "0")}` : grouped;
}

/** „1 990 € (2 388 с ДДС)“ */
export const cenaText = (bezDds: number): string => `${chislo(bezDds)} € (${chislo(sDds(bezDds))} с ДДС)`;

export interface B2bDownsell {
  kod: string;
  title: string;
  /** еднократно без ДДС; null = няма („—“), 0 = без изработка */
  once: number | null;
  /** месечно без ДДС; null = няма */
  monthly: number | null;
  /** минимален срок */
  term: string | null;
}

export interface B2bPaket {
  kod: string;
  emoji: string;
  title: string;
  /** болката, която решава */
  pain: string;
  /** колко от 53-те фирми я имат — за баджа */
  count: string;
  what: string[];
  /** еднократно без ДДС */
  once: number;
  /** ред под цената, напр. „вместо 8 900 € поотделно“ */
  onceNote?: string;
  /** месечно без ДДС — едно число или избор („150 или 390“) */
  monthly: number[];
  monthlyBefore?: string;
  monthlyAfter?: string;
  pay: string;
  biggest?: boolean;
  downsells: B2bDownsell[];
}

/** Основните пакети — клоузърът казва ЕДИН, според болката. */
export const B2B_PAKETI: B2bPaket[] = [
  {
    kod: "B2B-K",
    emoji: "📣",
    title: "Клиенти · маркетингът го правим ние",
    pain: "рекламата не носи клиенти",
    count: "27 от 53 фирми",
    what: [
      "Видеа за мрежите всеки месец",
      "Meta реклама за запитвания",
      "Лийд форма с въпроси и страница за кампанията",
      "Лийдовете влизат в CRM, отчет всяка седмица",
      "Рекламният бюджет е отделно, на клиента (≥ 10 €/ден)",
    ],
    once: MIN_CENA,
    monthly: [TAKSA_MARKETING],
    monthlyBefore: "такса",
    pay: "инсталацията наведнъж или 2 × 1 250 €",
    downsells: [],
  },
  {
    kod: "B2B-R",
    emoji: "🎙",
    title: "AI рецепция",
    pain: "пропуснати и бавни отговори (12), сезонни пикове (7)",
    count: "12 от 53 фирми",
    what: [
      "Гласов агент на неговия номер 24/7",
      "Автоматични отговори във Viber, Messenger и на сайта",
      "Записва час или поръчка в календара или CRM",
      "300 мин/мес включени, над тях 0,40 €/мин",
    ],
    once: MIN_CENA,
    monthly: [290],
    monthlyAfter: "минимум 6 мес.",
    pay: "половината при старт, другата половина след 14 дни с истински обаждания",
    downsells: [],
  },
  {
    kod: "B2B-S",
    emoji: "🧩",
    title: "Система",
    pain: "ръчна работа (22), всичко виси на собственика (15), хаос без CRM (10)",
    count: "22 от 53 фирми",
    what: [
      "CRM за заявките и клиентите",
      "Автоматизация на 1–2 процеса (заявки, оферти, отчети, документи)",
      "Лийдовете влизат сами",
      "Обучение на екипа как се ползва",
    ],
    once: 3900,
    monthly: [150, 390],
    monthlyBefore: "поддръжка",
    monthlyAfter: "минимум 6 мес.",
    pay: "3 части: старт, демо, предаване",
    downsells: [
      { kod: "B2B-Sd1", title: "AI пилот · 1 процес за 10 работни дни", once: MIN_CENA, monthly: null, term: null },
    ],
  },
  {
    kod: "B2B-V",
    emoji: "🏆",
    title: "Всичко заедно",
    pain: "фирма с 2–10 души, която иска и клиенти, и ред",
    count: "най-големият пакет",
    what: ["Клиенти · маркетингът го правим ние", "AI рецепция", "Система"],
    once: 5900,
    onceNote: "вместо 8 900 € поотделно",
    monthly: [2240],
    monthlyAfter: "маркетинг 1 800 + рецепция 290 + поддръжка 150",
    pay: "3 части",
    biggest: true,
    downsells: [],
  },
];

export interface B2bDop {
  kod: string;
  title: string;
  once: number | null;
  /** „от 4 900“ */
  onceFrom?: boolean;
  monthly: number;
  term?: string;
}

/** Допълнителни — само ако клиентът сам ги поиска. */
export const B2B_DOPALNITELNI: B2bDop[] = [
  { kod: "B2B-A1", title: "Вътрешна система / приложение по мярка", once: 4900, onceFrom: true, monthly: 190, term: "12 мес." },
  { kod: "B2B-A2", title: "Мобилен ап iOS + Android", once: 7900, onceFrom: true, monthly: 290, term: "12 мес." },
  { kod: "B2B-A3", title: "Ап като услуга", once: MIN_CENA, monthly: 490, term: "12 мес." },
  { kod: "B2B-W", title: "Сайт", once: MIN_CENA, monthly: 30 },
  { kod: "B2B-P1", title: "Поддръжка „Спокойствие“ (хостинг, поправки, 1 ч)", once: null, monthly: 150 },
  { kod: "B2B-P2", title: "Поддръжка „Развитие“ (4 ч нови неща/мес)", once: null, monthly: 390 },
];

export interface B2bObuchenieRed {
  format: string;
  /** за 5 / 10 / 15 / 20 души, без ДДС */
  ceni: [number, number, number, number];
  /** над 20 души — на човек, без ДДС */
  naChovek: number;
}

export const B2B_OBUCHENIE_HORA = [5, 10, 15, 20] as const;

/** Фирмено AI обучение — включено удостоверение за AI грамотност (чл. 4 от AI Act). */
export const B2B_OBUCHENIE: B2bObuchenieRed[] = [
  { format: "½ ден (3–4 ч)", ceni: [MIN_CENA, MIN_CENA, MIN_CENA, MIN_CENA], naChovek: 80 },
  { format: "1 ден (6–7 ч)", ceni: [MIN_CENA, MIN_CENA, 2790, 3390], naChovek: 120 },
  { format: "Програма 4–6 седм. (обучение + първа автоматизация)", ceni: [4900, 6900, 8900, 10150], naChovek: 250 },
];

/** Правилата за цената на разговор 2. */
export const B2B_PRAVILA_CENA: string[] = [
  "Един пакет, едно число — основният според болката. Числото в евро от разговор 1 се казва преди цената.",
  "След цената се мълчи. После „Започваме ли?“.",
  "Даунсел само след истинско „не“; първо разсрочване (части), после по-малък обхват. Цената на същия обхват не се сваля.",
  `Под ${evro(MIN_CENA)} без ДДС еднократно не се продава. Маркетингът, който правим ние, е ${evro(MIN_CENA)} инсталация и ${evro(TAKSA_MARKETING)} на месец (Ивайло, 24.12.2026).`,
  "Цена извън тази таблица дава само Ивайло.",
];

/** Месечното като текст: „поддръжка 150 € (180) или 390 € (468) · минимум 6 мес.“ */
export function mesechnoText(p: Pick<B2bPaket, "monthly" | "monthlyBefore" | "monthlyAfter">): string {
  const amounts = p.monthly.map((m) => `${chislo(m)} € (${chislo(sDds(m))} с ДДС)`).join(" или ");
  return [p.monthlyBefore, `${amounts}/мес`, p.monthlyAfter ? `· ${p.monthlyAfter}` : ""].filter(Boolean).join(" ");
}

export function downsellText(d: B2bDownsell): string {
  const parts: string[] = [];
  if (d.once === 0) parts.push("без изработка");
  else if (d.once !== null) parts.push(cenaText(d.once));
  if (d.monthly !== null) parts.push(`${chislo(d.monthly)} € (${chislo(sDds(d.monthly))} с ДДС)/мес`);
  if (d.term) parts.push(`мин. ${d.term}`);
  return parts.join(" · ");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Компактната таблица за документа /ekip/dok/b2b-proces (раздел 8). */
export function b2bTablicaHtml(): string {
  const rows = B2B_PAKETI.map((p) => {
    const main = `<tr><td><b>${p.emoji} ${esc(p.title)}</b>${p.biggest ? " ⭐" : ""}<br><span class="small">${esc(p.pain)}</span></td><td><b class="num">${chislo(p.once)}&nbsp;€</b><br><span class="small">${chislo(sDds(p.once))} с ДДС${p.onceNote ? ` · ${esc(p.onceNote)}` : ""}</span></td><td>${esc(mesechnoText(p))}</td><td class="small">${esc(p.pay)}</td></tr>`;
    const ds = p.downsells
      .map((d) => `<tr class="ds"><td colspan="4"><span class="small">↳ Даунсел, само след истинско „не“:</span> <b>${esc(d.title)}</b> · ${esc(downsellText(d))}</td></tr>`)
      .join("");
    return main + ds;
  }).join("");
  return `<div class="box ok"><b>💶 ${esc(B2B_STATUS)}</b><br><span class="small">Казваш ЕДИН основен пакет според болката. Цените са без ДДС, отдолу с ДДС. Цена извън таблицата дава само Ивайло.</span></div>
  <div style="overflow-x:auto"><table>
    <tr><th>Пакет · болка</th><th>Еднократно</th><th>Месечно</th><th>Плащане</th></tr>
    ${rows}
  </table></div>
  <p class="small">Цялата таблица с допълнителните услуги и фирменото обучение: /ekip/ceni → „🏢 Оферти за фирми (B2B)“.</p>`;
}

/** За асистента в /ekip — същите цени, един ред на пакет. */
export function b2bZaAsistenta(): string {
  const pak = B2B_PAKETI.map(
    (p) =>
      `- ${p.title} — ${cenaText(p.once)} еднократно${p.onceNote ? ` (${p.onceNote})` : ""}, после ${mesechnoText(p)}. Плащане: ${p.pay}. Болка: ${p.pain}. Включва: ${p.what.join("; ")}.` +
      (p.downsells.length ? ` Даунсел само след истинско „не“: ${p.downsells.map((d) => `${d.title} (${downsellText(d)})`).join("; ")}.` : ""),
  ).join("\n");
  const dop = B2B_DOPALNITELNI.map(
    (d) => `- ${d.title}: ${d.once !== null ? `${d.onceFrom ? "от " : ""}${cenaText(d.once)}` : "—"} · ${chislo(d.monthly)} €/мес без ДДС${d.term ? `, ${d.term}` : ""}`,
  ).join("\n");
  const ob = B2B_OBUCHENIE.map(
    (r) => `- ${r.format}: ${r.ceni.map((c, i) => `${B2B_OBUCHENIE_HORA[i]} души ${chislo(c)} €`).join(" · ")} · над 20: +${r.naChovek} € на човек (без ДДС)`,
  ).join("\n");
  return [
    `${B2B_STATUS}. Казва се като предложение; цена извън таблицата дава само Ивайло.`,
    pak,
    "Допълнителни (само ако клиентът сам ги поиска):",
    dop,
    "Фирмено AI обучение (с удостоверение за AI грамотност, чл. 4 от AI Act):",
    ob,
    "Правила за цената на разговор 2:",
    B2B_PRAVILA_CENA.map((r, i) => `${i + 1}. ${r}`).join("\n"),
  ].join("\n");
}
