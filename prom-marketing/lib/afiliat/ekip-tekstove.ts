import { linkUrl } from "./link";
import { REDAT_ZA_PARITE } from "./rules";
import { procentTekst } from "./ekip-rules";
import { PODPIS } from "./tekstove";

/* Текстовете на „Моят екип“ (30.12.2026). ⛔ Ивайло не е казал процент за екипа: докато
   procent_ekip е празен, никъде не се обещава число. */

/** Само първото изречение: процентите и кога се плаща. */
export const KOMISIONA_IZRECHENIE = `${REDAT_ZA_PARITE.split(". ")[0]}.`;

const POKANA = `Работя като партньор на Pro Marketing и те каня в екипа си. Те правят AI системи и маркетинг за малки и средни фирми, а ти им препоръчваш хора, на които това ще е полезно. ${KOMISIONA_IZRECHENIE} Профилът е безплатен и се прави за минута.

Направи си го оттук:
{LINK}

${PODPIS}`;

/** Готовото съобщение; с име започва с поздрав към точно този човек. */
export function pokanaTekst(kod: string, ime?: string | null): string {
  const parvo = (ime ?? "").trim().split(/\s+/)[0];
  return `Здравей${parvo ? `, ${parvo}` : ""}! ${POKANA}`.replace("{LINK}", linkUrl(kod));
}

export const PROCENT_NEYASEN = "Процента от сделките на екипа ти уточнява Ивайло лично с теб.";

export function ekipPari(procent: number | null): string {
  return procent && procent > 0 ? `Получаваш ${procentTekst(procent)} % от сумата без ДДС на всяка затворена сделка на хората в екипа ти.` : PROCENT_NEYASEN;
}

export const PRAZEN_EKIP: { zaglavie: string; tekst: string }[] = [
  { zaglavie: "Прати поканата", tekst: "Копирай готовото съобщение и го прати на човек, който познава много хора с бизнес." },
  { zaglavie: "Човекът си прави профил", tekst: "Щом се регистрира през линка ти, влиза в екипа ти сам. Ако си вписал телефона му тук, влиза и без линка." },
  { zaglavie: "Следиш как върви", tekst: "Тук виждаш колко клиенти е записал и докъде са стигнали." },
];

export const DOBAVI_TEKST = {
  sam: "Това е твоят телефон. Напиши телефона на човека, когото каниш.",
  v_ekipa: "Вече е в екипа ти.",
  drug_ekip: "Този човек вече е в друг екип.",
  nad_men: "Този човек е над теб в екипа и не може да е под теб.",
  ima_profil: "Този човек вече има профил. Ивайло ще прегледа и ще го сложи при теб.",
  otkazana: "Ивайло вече прегледа тази молба. Ако има нещо ново, пиши му във Viber.",
  chaka: "Добавен е. Прати му съобщението отдолу. Щом си направи профил с този телефон, влиза в екипа ти.",
} as const;
