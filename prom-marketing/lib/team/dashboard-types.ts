/**
 * „Табло“ (/ekip/dashboard) — формата на данните (10.12.2026, оперативката с екипа).
 *
 * Рей: „трябва да може тая статистика направо в CRM-а да излиза“ — колко лийда влизат
 * на ден, колко вдигат, колко срещи се записват, колко идват (show-up), и дневен отчет
 * (EOD) на сетърите и клоузърите, по дни / седмици / месеци, сравнен с предходния период.
 * Сезер: бутоните в картата (вдигна / не вдигна / говорихме / среща) да пълнят отчета сами.
 *
 * Нищо не се въвежда на ръка: всичко се смята от това, което екипът вече натиска.
 * Правилата са в dashboard-rules.ts (чисти, тествани), четенето — в dashboard.ts.
 * Тук са само типовете: страницата и компонентите зависят единствено от този файл.
 */
import type { Produkt } from "@/lib/leads/produkt";
import type { TeamRole } from "./types";

// ── Период ──────────────────────────────────────────────────────────────────

/** ?p= — готовите периоди; „izbor“ = свой период с ?ot=&do= (дни по София, YYYY-MM-DD). */
export const DASH_PERIODI = ["dnes", "vchera", "7d", "30d", "mesec", "minal", "90d", "vsichko"] as const;
export type DashPeriodKey = (typeof DASH_PERIODI)[number] | "izbor";

export const DASH_PERIOD_LABEL: Record<DashPeriodKey, string> = {
  dnes: "Днес",
  vchera: "Вчера",
  "7d": "7 дни",
  "30d": "30 дни",
  mesec: "Този месец",
  minal: "Минал месец",
  "90d": "90 дни",
  /** от първия запис в базата (15.12.2026: „поне 3 месеца назад и дори от началото на бизнеса“) */
  vsichko: "От началото",
  izbor: "Свой период",
};

/** Период по подразбиране, когато адресът не казва друго. */
export const DASH_PERIOD_DEFAULT: DashPeriodKey = "7d";

/**
 * Един прозорец от цели дни по София.
 *  from  — 00:00 на първия ден;
 *  to    — краят за СВЪРШЕНАТА работа (обаждания, записвания, нови лийдове): „сега“, ако
 *          последният ден е днес, иначе краят на последния ден;
 *  toEnd — краят на последния ден: за срещите ПО ЧАС (днешните по-късни са „предстоят“).
 */
export interface DashProzorec {
  from: string;
  to: string;
  toEnd: string;
  /** първият и последният ден, YYYY-MM-DD по София (включително) */
  otDen: string;
  doDen: string;
  dni: number;
}

export interface DashPeriod {
  key: DashPeriodKey;
  label: string;
  /** „4 – 10 дек“ */
  opisanie: string;
  /** „27 ное – 3 дек“ — с какво се сравнява */
  opisaniePredi: string;
  sega: DashProzorec;
  predi: DashProzorec;
}

/** По какво са групирани редовете в „По дни“: ?gr= (иначе: до 31 дни — по ден, до 120 — по седмица, нагоре — по месец). */
export const DASH_GRUPIRANE = ["den", "sedmica", "mesec"] as const;
export type DashGrupirane = (typeof DASH_GRUPIRANE)[number];

// ── Хората ──────────────────────────────────────────────────────────────────

export interface DashChovek {
  /** slug-ът на човека; собственикът е „ivailo“ — същият ключ като в „Напредък“ и във филтъра „Букнал“ */
  key: string;
  name: string;
  role: TeamRole;
  memberId: string | null;
  active: boolean;
}

// ── Откъде идва човекът ─────────────────────────────────────────────────────

/** Произходът на лийда — по contacts.source (виж proizhodOtIzvor в правилата). */
export const DASH_PROIZHODI = ["reklama", "uebinar", "sait", "eli", "ruchno", "drugo"] as const;
export type DashProizhod = (typeof DASH_PROIZHODI)[number];

export const DASH_PROIZHOD_LABEL: Record<DashProizhod, string> = {
  reklama: "Реклама · Meta форма",
  uebinar: "Уебинар",
  sait: "Сайт и лендинги",
  eli: "Ели · гласов агент",
  /** „➕ Нов лийд“ на ръка от екипа (11.12.2026): препоръка, лична мрежа, събитие… */
  ruchno: "Ръчно · от екипа",
  drugo: "Друго",
};

// ── Числата ─────────────────────────────────────────────────────────────────

/**
 * Едно число в горния ред.
 *  vid „broi“ → value е брой, delta е промяната в % спрямо предишния период (null, ако преди е 0);
 *  vid „procent“ → value е процент 0–100 (null = няма върху какво да се смята), delta е разликата в процентни пунктове.
 */
export interface DashKpi {
  key: "liidove" | "nabirania" | "vdignali" | "zapisani" | "showup" | "sdelki";
  label: string;
  vid: "broi" | "procent";
  value: number | null;
  predi: number | null;
  delta: number | null;
  /** дребният ред под числото: „157 от 412 набирания“ */
  poyasnenie: string;
  /** true → растежът е добра новина (зелено нагоре); при всички тук е true */
  nagoreEDobre: boolean;
}

/** Стъпка от фунията на периода. otPredishnata — % от горната стъпка (null за първата или при 0). */
export interface DashStapka {
  key: "nabirania" | "vdignali" | "razgovori" | "zapisani" | "provedeni" | "oferti" | "sdelki";
  label: string;
  value: number;
  otPredishnata: number | null;
}

/**
 * Срещите с час в периода (преместените се броят веднъж — с новия час; старият ред е „premesteni“).
 *  provedeni — затворена · оферта · DQ на срещата · проведена;
 *  bezIzhod  — часът е минал, а никой не е отбелязал как е минала;
 *  showRate  — provedeni / (provedeni + neDoshli), 0–100; отменените и неотбелязаните не влизат.
 */
export interface DashSreshti {
  poGrafik: number;
  provedeni: number;
  neDoshli: number;
  otmeneni: number;
  premesteni: number;
  bezIzhod: number;
  predstoyat: number;
  showRate: number | null;
  /** същото за предишния период — за сравнението под числото */
  showRatePredi: number | null;
}

/** Ред от „Идват ли на срещите“ — по произход, по това кой е записал, по продукт. */
export interface DashShowRed {
  key: string;
  label: string;
  /** срещи с час в периода, без отменените */
  sreshti: number;
  provedeni: number;
  neDoshli: number;
  bezIzhod: number;
  predstoyat: number;
  showRate: number | null;
}

/** Ред от „По дни“ (ден, седмица или месец — според групирането). Най-новият е първи. */
export interface DashDenRed {
  /** ключ: денят (YYYY-MM-DD), понеделникът на седмицата или YYYY-MM */
  key: string;
  /** „ср 10.12“, „8 – 14 дек“, „декември“ */
  label: string;
  liidove: number;
  liidoveB2b: number;
  liidovePrograma: number;
  liidoveDrugi: number;
  nabirania: number;
  vdignali: number;
  razgovori: number;
  zapisani: number;
  /** срещи с час в този ден (без отменените и преместените) */
  poGrafik: number;
  provedeni: number;
  neDoshli: number;
  sdelki: number;
}

/**
 * Дневният отчет на човек, който звъни (EOD · сетър).
 *  nabirania — всяко обаждане (+ „Записах среща“, която е станала в разговор);
 *  vdignali  — човекът е вдигнал (говорихме · не се интересува · DQ);
 *  razgovori — истински разговор („Говорихме“, „Ще звънне“, среща, предаден, пратен на уебинара);
 *  followUp  — набиране към човек, когото екипът вече е търсил преди това;
 *  zapisani  — срещи, записани от него в периода (по „Букнал“);
 *  showRate  — от записаните от него срещи с час в периода: дошли / (дошли + не дошли).
 */
export interface DashSetterRed {
  chovek: DashChovek;
  nabirania: number;
  vdignali: number;
  razgovori: number;
  followUp: number;
  zapisani: number;
  dq: number;
  naUebinar: number;
  vdignaliPct: number | null;
  zapisvanePct: number | null;
  showRate: number | null;
  /** предишният период — за стрелката до набиранията и записаните */
  prediNabirania: number;
  prediZapisani: number;
}

/**
 * Дневният отчет на човек, който води срещи (EOD · клоузър). Срещите са по час в периода.
 *  oferti / sdelki — по датата на офертата / на плащането в периода (не по датата на срещата);
 *  closeRate — sdelki / provedeni, 0–100;
 *  stoinost — сумата на сделките в €; null = гледащият не вижда парите на този човек (тогава „—“).
 */
export interface DashCloserRed {
  chovek: DashChovek;
  poGrafik: number;
  provedeni: number;
  neDoshli: number;
  otmeneni: number;
  bezIzhod: number;
  predstoyat: number;
  dq: number;
  oferti: number;
  sdelki: number;
  showRate: number | null;
  closeRate: number | null;
  stoinost: number | null;
}

export interface Dashboard {
  period: DashPeriod;
  /** избраният човек (?kto=) или null = целият екип; важи за числата горе, фунията, срещите и „По дни“ */
  kto: DashChovek | null;
  /** за падащия списък „Човек“: всички, които имат работа в периода или са активни в продажбите */
  hora: DashChovek[];
  kpi: DashKpi[];
  funia: DashStapka[];
  sreshti: DashSreshti;
  poProizhod: DashShowRed[];
  poZapisvane: DashShowRed[];
  poProdukt: DashShowRed[];
  grupirane: DashGrupirane;
  dni: DashDenRed[];
  /** сборът на редовете в „По дни“ */
  dniObshto: Omit<DashDenRed, "key" | "label">;
  setteri: DashSetterRed[];
  setteriObshto: Omit<DashSetterRed, "chovek"> | null;
  closeri: DashCloserRed[];
  closeriObshto: Omit<DashCloserRed, "chovek"> | null;
  /** true → поне един ред в „клоузъри“ има видима стойност (колоната „€“ се показва) */
  imaPari: boolean;
  /** кога е смятано (ISO) */
  smetnatoV: string;
}

/** За удобство в компонентите: продуктите с етикет (🏢 / 🎓 / друго). */
export type DashProduktKey = Produkt | "drugo";
