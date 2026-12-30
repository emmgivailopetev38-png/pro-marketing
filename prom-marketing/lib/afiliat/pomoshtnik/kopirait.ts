/* Проверката на първото съобщение до фирма (Ивайло, 30.12.2026: „обучи чата на асистентите да помага
   в това отношение копирайтинг“). Партньорът поставя черновата си и помощникът казва какво да поправи.
   Чиста функция, без AI: гледа само думите и знаците. Правилата са от PRAVILA_YASNO (lib/afiliat/biznesi.ts). */

import { PARVO_NAI_DALAG } from "@/lib/afiliat/tekstove";

export const NAI_MNOGO_IZRECHENIA = 5;

export type VidZabelezhka =
  | "dalgo"
  | "izrecheniya"
  | "koi-ste"
  | "za-kakvo"
  | "bez-vapros"
  | "vapros-ne-e-nakraya"
  | "mnogo-vaprosi"
  | "link"
  | "maglivo"
  | "obeshtanie"
  | "telefon"
  | "golyamo-vie"
  | "tire"
  | "emodzhi";

export interface Zabelezhka {
  vid: VidZabelezhka;
  /** Какво да направи партньорът, на „ти“. */
  kakvo: string;
}

export interface Proverka {
  dobre: string[];
  popravi: Zabelezhka[];
}

/** Дума, започваща с този корен. Границите са по букви: `\b` не познава кирилица. */
const sKoren = (koreni: string, znatsi = "giu"): RegExp => new RegExp(`(?<!\\p{L})(?:${koreni})(?!\\p{L})`, znatsi);
const namereni = (tekst: string, re: RegExp): string[] => [...new Set((tekst.match(re) ?? []).map((x) => x.trim().toLowerCase()))];
const vKavichki = (dumi: string[]): string => dumi.map((x) => `„${x}“`).join(", ");

const KOI = /(?:pro|про)[\s-]*(?:marketing|маркетинг)/iu;
const ZA_KAKVO = /(?<!\p{L})(?:ai|аи|ии)(?!\p{L})|автоматиз|изкуствен\p{L}* интелект|avtomatiz|izkustven/iu;
const LINK = /https?:\/\/|www\.|promarketing\s*[.․]\s*pw|petevai\.com|\/r\/|(?<![\p{L}\d@.])[a-z\d-]+\.(?:bg|com|pw|net|eu|org)(?!\p{L})/iu;
const LINKOVE = /(?:https?:\/\/|www\.)\S+|\S*(?:promarketing\s*[.․]\s*pw|petevai\.com)\S*|\S*\/r\/\S*/giu;
const MAGLIVI = sKoren("оптимизир\\p{L}*|оптимизац\\p{L}*|дигитализ\\p{L}*|трансформ\\p{L}*|иновати\\p{L}*|решения(?:та)?|ефективност\\p{L}*|присъстви\\p{L}*|възможност\\p{L}*");
const OBESHTANIA = sKoren("гарант\\p{L}*|сигурно ще|доход\\p{L}*|печалб\\p{L}*");
const SUMI = /\d[\d\s.,]*(?:€|лв\.?(?!\p{L})|лева(?!\p{L})|евро(?!\p{L})|%|процента?(?!\p{L}))|€\s*\d[\d.,]*/giu;
/**
 * Иска телефона на човека. „Телефонът сигурно звъни“ и „AI вдига телефона“ са за работата му и не са молба,
 * затова се гледа глаголът пред думата.
 */
const ISKA_TELEFON =
  /(?<!\p{L})(?:остав(?:ите|иш|и|ете)|дадете|дадеш|дайте|дай|(?:из)?прат(?:ете|ите|иш|и)|напиш(?:ете|еш|и)|сподел(?:ите|иш|ете|и)|каж(?:ете|еш|и))(?!\p{L})[^.!?\n]{0,50}(?<!\p{L})(?:телефон|номер)|(?<!\p{L})телефон(?:ен|ния|ният)\s+номер|(?<!\p{L})на ко[йи] (?:телефон|номер)|(?<!\p{L})(?:ваш(?:ия|ият)?|твоят?) (?:телефон|номер)(?!\p{L})/iu;
/** Нарочно само малките букви: „Вие“ и „Ви“ към един човек се пишат с главна. */
const MALKO_VIE = sKoren("ви|вас|вие|ваш\\p{L}*", "gu");
const EMODZHI = /\p{Extended_Pictographic}/gu;

const kolko = (n: number, edno: string, mnogo: string): string => `${n} ${n === 1 ? edno : mnogo}`;
const broiIzrecheniya = (tekst: string): number => tekst.split(/[.!?…]+(?=\s|$)|\n+/u).filter((x) => /\p{L}/u.test(x)).length;
/** Краят на съобщението без линка, подписа и емоджито след него. */
const krayat = (tekst: string): string => tekst.replace(/[^\p{L}\p{N}?!.…]+$/u, "");

/**
 * Какво е добре и какво да се поправи в едно първо съобщение до фирма.
 * `ryazan`: полето за писане е прекъснало текста, затова за края му не съдим.
 */
export function proveriTekst(napisano: string, { ryazan = false }: { ryazan?: boolean } = {}): Proverka {
  const tekst = napisano.normalize("NFC").trim();
  const bezLink = tekst.replace(LINKOVE, " ").trim();
  const dobre: string[] = [];
  const popravi: Zabelezhka[] = [];
  const dobavi = (vid: VidZabelezhka, kakvo: string) => void popravi.push({ vid, kakvo });

  const znaka = [...tekst].length;
  if (znaka > PARVO_NAI_DALAG) dobavi("dalgo", `Скъси го. ${ryazan ? "Над" : "Сега е"} ${znaka} знака, а първото съобщение е до ${PARVO_NAI_DALAG}.`);
  else dobre.push(`Дължината е добра, ${kolko(znaka, "знак", "знака")}.`);

  const izrecheniya = broiIzrecheniya(bezLink);
  if (izrecheniya > NAI_MNOGO_IZRECHENIA) dobavi("izrecheniya", `Остави до ${NAI_MNOGO_IZRECHENIA} изречения, сега са ${izrecheniya}.`);

  if (KOI.test(bezLink)) dobre.push("Казва от името на коя фирма пишеш.");
  else dobavi("koi-ste", "Кажи кои са Pro Marketing: българска фирма за AI автоматизации.");

  if (ZA_KAKVO.test(bezLink)) dobre.push("Споменава, че става дума за AI.");
  else dobavi("za-kakvo", "Кажи за какво пишеш. Думите „AI автоматизации“ трябва да ги има.");

  const vaprosi = bezLink.match(/\?+/g)?.length ?? 0;
  if (vaprosi > 1) dobavi("mnogo-vaprosi", `Остави само един въпрос, сега са ${vaprosi}.`);
  else if (!ryazan && vaprosi === 0) dobavi("bez-vapros", "Завърши с един въпрос, на който се отговаря с „да“.");
  else if (!ryazan && !krayat(bezLink).endsWith("?")) dobavi("vapros-ne-e-nakraya", "Премести въпроса най-накрая.");
  else if (vaprosi === 1) dobre.push("Има точно един въпрос.");

  if (LINK.test(tekst)) dobavi("link", "Махни линка. В първото съобщение няма линк, пращаш го след „да“.");

  const maglivi = namereni(tekst, MAGLIVI);
  if (maglivi.length > 0)
    dobavi("maglivo", `${maglivi.length === 1 ? "Смени думата" : "Смени думите"} ${vKavichki(maglivi)}. Напиши какво прави AI при него: вдига телефона и записва часа или подготвя офертата.`);

  const obeshtania = [...namereni(tekst, OBESHTANIA), ...namereni(tekst, SUMI)];
  if (obeshtania.length > 0) dobavi("obeshtanie", `Махни ${vKavichki(obeshtania)}. Резултат не обещаваме, а цената я казва екипът.`);

  if (ISKA_TELEFON.test(tekst)) dobavi("telefon", "Не искай телефона. Пращаш линка за среща и човекът сам си избира ден и час.");

  const malki = namereni(tekst, MALKO_VIE);
  if (malki.length > 0) dobavi("golyamo-vie", `Пиши „Вие“, „Ви“ и „Вашия“ с главна буква. Сега ${malki.length === 1 ? "е" : "са"} с малка: ${vKavichki(malki)}.`);

  if (/[—–]/u.test(tekst)) dobavi("tire", "Смени дългото тире със запетая или точка.");

  const emodzhi = tekst.match(EMODZHI)?.length ?? 0;
  if (emodzhi > 1) dobavi("emodzhi", `Остави най-много едно емоджи, сега са ${emodzhi}.`);

  return { dobre, popravi };
}
