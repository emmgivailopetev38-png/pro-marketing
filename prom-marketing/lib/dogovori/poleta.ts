/**
 * Общите полета на формата (24.12.2026). Авторът на образец ги слага с „...“ и добавя своите.
 * Ключовете тук са договорени: по тях podgotovka-rules смята цените, вноските и страните.
 */
import { SHEMI } from "./pari-rules";
import { AKADEMIA_PROGRAMI, MINIMALEN_SROK_IZBOR, MINIMALEN_SROK_PO_PODRAZBIRANE, PODDRAZHKA_CENI, broi } from "./stoinosti";
import { KLIENTI_ORGANIZACIA, KLIENT_ETIKET, type KlientVid, type Pole, type Uslovie } from "./tipove";

const vidE = (...v: KlientVid[]): Uslovie => ({ pole: "klient_vid", edno_ot: v });
const S_BG_REGISTAR = vidE("targovec", "et", "svobodna_profesia", "npo", "byudzhetna");
const CHUZHDA = vidE("firma_es", "firma_izvan_es");
const ORGANIZACIA: Uslovie = { pole: "klient_vid", edno_ot: KLIENTI_ORGANIZACIA };
const NE_POTREBITEL: Uslovie = { pole: "klient_vid", ne: "fizichesko_lice" };

/** Данните на клиента според видовете, които образецът допуска. */
export function poletaKlient(klienti: readonly KlientVid[]): Pole[] {
  const g = { grupa: "klient" } as const;
  const vsichki: Pole[] = [
    { ...g, klyuch: "klient_vid", etiket: "Какъв е клиентът", tip: "izbor", zadalzhitelno: true, izbor: klienti.map((v) => ({ v, etiket: KLIENT_ETIKET[v] })), po_podrazbirane: klienti[0], ...(klienti.includes("fizichesko_lice") ? {} : { podskazka: "За физическо лице без ЕИК или БУЛСТАТ няма типов договор за тази услуга. Договорът се подготвя отделно от Ивайло." }) },
    { ...g, klyuch: "klient_ime", etiket: "Име", tip: "tekst", zadalzhitelno: true, max: 160, podskazka: "Фирма: точно както е в Търговския регистър, с правната форма. Човек: трите имена" },
    { ...g, klyuch: "klient_eik", etiket: "ЕИК или БУЛСТАТ", tip: "eik", zadalzhitelno: true, ako: S_BG_REGISTAR, podskazka: "9 или 13 цифри. ЕГН не се вписва" },
    { ...g, klyuch: "klient_profesia", etiket: "Професия или дейност", tip: "tekst", zadalzhitelno: true, max: 80, ako: vidE("svobodna_profesia"), podskazka: "Например: адвокат, лекар, земеделски стопанин" },
    { ...g, klyuch: "klient_darzhava", etiket: "Държава", tip: "tekst", zadalzhitelno: true, max: 60, ako: CHUZHDA },
    { ...g, klyuch: "klient_reg_nomer", etiket: "Регистрационен номер", tip: "tekst", zadalzhitelno: true, max: 40, ako: CHUZHDA },
    { ...g, klyuch: "klient_dds_nomer", etiket: "ДДС номер", tip: "dds_nomer", ako: NE_POTREBITEL, podskazka: "Ако има. Например BG и 9 цифри; фирма от ЕС: с кода на държавата" },
    { ...g, klyuch: "vies_proveren", etiket: "Проверих номера във VIES и е валиден", tip: "da_ne", ako: { i: [vidE("firma_es"), { pole: "klient_dds_nomer", popalneno: true }] }, podskazka: "Без проверка се начислява български ДДС" },
    { ...g, klyuch: "vies_data", etiket: "Дата на проверката във VIES", tip: "data", zadalzhitelno: true, ako: { i: [vidE("firma_es"), { pole: "vies_proveren", e: true }] } },
    { ...g, klyuch: "klient_adres", etiket: "Адрес", tip: "tekst", zadalzhitelno: true, max: 200, podskazka: "Фирма: седалище и адрес на управление" },
    { ...g, klyuch: "klient_predstavlyavasht", etiket: "Кой представлява клиента", tip: "tekst", zadalzhitelno: true, max: 300, ako: ORGANIZACIA, podskazka: "Три имена, както е в регистъра. Ако управителите представляват само заедно, впиши имената на всички, разделени със запетая. Договорът се подписва на хартия и го изпраща Ивайло." },
    { ...g, klyuch: "klient_dlazhnost", etiket: "В качеството на", tip: "tekst", zadalzhitelno: true, max: 120, ako: ORGANIZACIA, po_podrazbirane: "управител", podskazka: "Управител, председател, пълномощник с пълномощно от дата" },
    { ...g, klyuch: "klient_imeil", etiket: "Имейл", tip: "imeil", zadalzhitelno: true, max: 160, podskazka: "Тук идва кодът за подпис" },
    { ...g, klyuch: "klient_telefon", etiket: "Телефон", tip: "telefon", zadalzhitelno: true, max: 30 },
    { ...g, klyuch: "evropeisko_finansirane", etiket: "Плаща се с европейско или друго публично финансиране (програма, проект, грант, ваучер, субсидия)", tip: "da_ne", ako: NE_POTREBITEL, podskazka: "Ако организацията се издържа главно с публични средства, избери „бюджетна организация“." },
    { ...g, klyuch: "zhivee_v_chuzhbina", etiket: "Живее извън България", tip: "da_ne", ako: vidE("fizichesko_lice") },
  ];
  // поле, което никой от допуснатите клиенти не вижда, не се показва изобщо
  return vsichki.filter((p) => klienti.some((v) => mozheZaKlient(p.ako, v)));
}
function mozheZaKlient(u: Uslovie | undefined, v: KlientVid): boolean {
  if (!u) return true;
  if ("i" in u) return u.i.every((x) => mozheZaKlient(x, v));
  if ("ili" in u) return u.ili.some((x) => mozheZaKlient(x, v));
  if (u.pole !== "klient_vid") return true;
  if ("edno_ot" in u) return u.edno_ot.includes(v);
  if ("ne" in u) return u.ne !== v;
  return "e" in u ? u.e === v : true;
}

/** Еднократна цена без ДДС и схема на плащане: ai_instalacia, sistema, obuchenie_firma. */
export const POLETA_CENA_PROEKT: Pole[] = [
  { grupa: "cena", klyuch: "cena_neto", etiket: "Цена без ДДС, €", tip: "pari", zadalzhitelno: true, min: 1, max: 1_000_000 },
  { grupa: "cena", klyuch: "shema_plashtane", etiket: "Как се плаща", tip: "izbor", zadalzhitelno: true, izbor: Object.entries(SHEMI).map(([v, s]) => ({ v, etiket: s.etiket })), po_podrazbirane: "avans_50_50", podskazka: "Извън ЕС: само предплащане" },
  { grupa: "cena", klyuch: "sreden_etap", etiket: "Кое е средният етап", tip: "tekst", zadalzhitelno: true, max: 160, ako: { pole: "shema_plashtane", e: "tri_vnoski" }, podskazka: "Например: предаване на работна версия" },
];

/** Срокът на проекта в месеци. */
export const POLE_SROK_PROEKT: Pole = { grupa: "srok", klyuch: "srok_meseci", etiket: "Срок за изпълнение, месеци", tip: "chislo", zadalzhitelno: true, min: 1, max: 24, po_podrazbirane: 2 };

const IZBOR_PODDRAZHKA = [
  { v: String(PODDRAZHKA_CENI.osnovna), etiket: `${PODDRAZHKA_CENI.osnovna} € на месец: поддръжка` },
  { v: String(PODDRAZHKA_CENI.s_kibersigurnost), etiket: `${PODDRAZHKA_CENI.s_kibersigurnost} € на месец: поддръжка и киберсигурност` },
];
/** Поддръжка след проекта, по избор. */
export const POLETA_PODDRAZHKA: Pole[] = [
  { grupa: "cena", klyuch: "poddrazhka", etiket: "Поддръжка след приемането", tip: "da_ne", po_podrazbirane: false },
  { grupa: "cena", klyuch: "cena_poddrazhka", etiket: "Поддръжка, без ДДС", tip: "izbor", zadalzhitelno: true, ako: { pole: "poddrazhka", e: true }, izbor: IZBOR_PODDRAZHKA, po_podrazbirane: IZBOR_PODDRAZHKA[0].v },
];

/** Трите месечни услуги, всяка със своя цена: mesechni. */
export const POLETA_MESECHNI: Pole[] = [
  { grupa: "obhvat", klyuch: "usluga_poddrazhka", etiket: "Поддръжка и киберсигурност", tip: "da_ne", po_podrazbirane: false },
  { grupa: "obhvat", klyuch: "usluga_agent", etiket: "Гласов AI агент", tip: "da_ne", po_podrazbirane: false },
  { grupa: "obhvat", klyuch: "usluga_marketing", etiket: "Маркетинг, реклама и съдържание", tip: "da_ne", po_podrazbirane: false },
  { grupa: "cena", klyuch: "cena_poddrazhka", etiket: "Поддръжка, без ДДС", tip: "izbor", zadalzhitelno: true, ako: { pole: "usluga_poddrazhka", e: true }, izbor: IZBOR_PODDRAZHKA, po_podrazbirane: IZBOR_PODDRAZHKA[0].v },
  { grupa: "cena", klyuch: "cena_agent", etiket: "Гласов агент, € на месец без ДДС", tip: "pari", zadalzhitelno: true, min: 1, max: 100_000, ako: { pole: "usluga_agent", e: true } },
  { grupa: "cena", klyuch: "cena_marketing", etiket: "Маркетинг, € на месец без ДДС", tip: "pari", zadalzhitelno: true, min: 1, max: 100_000, ako: { pole: "usluga_marketing", e: true } },
  { grupa: "cena", klyuch: "cena_vnedryavane", etiket: "Еднократно внедряване, € без ДДС", tip: "pari", min: 1, max: 100_000, podskazka: "По желание. Гласов агент или маркетинг без внедряване минава през Ивайло" },
  { grupa: "srok", klyuch: "nachalo", etiket: "Начало на услугите", tip: "data", zadalzhitelno: true },
  { grupa: "srok", klyuch: "minimalen_srok", etiket: "Минимален срок", tip: "izbor", zadalzhitelno: true, izbor: MINIMALEN_SROK_IZBOR.map((n) => ({ v: String(n), etiket: broi(n, "месец", "месеца") })), po_podrazbirane: String(MINIMALEN_SROK_PO_PODRAZBIRANE) },
];

/** Програма, плащане, депозит и гаранция: akademia_fl. Цената не се въвежда, идва от каталога. */
export const POLETA_AKADEMIA: Pole[] = [
  { grupa: "obhvat", klyuch: "programa", etiket: "Програма", tip: "izbor", zadalzhitelno: true, izbor: Object.entries(AKADEMIA_PROGRAMI).map(([v, p]) => ({ v, etiket: `${p.ime}, ${broi(p.meseci, "месец", "месеца")}, ${p.cena} € с ДДС` })), po_podrazbirane: "pari_s_ai" },
  { grupa: "srok", klyuch: "nachalo", etiket: "Начало на програмата", tip: "data", zadalzhitelno: true },
  {
    grupa: "cena",
    klyuch: "nachin_plashtane",
    etiket: "Как се плаща",
    tip: "izbor",
    zadalzhitelno: true,
    izbor: [
      { v: "ednokratno", etiket: "Еднократно" },
      { v: "vnoski", etiket: "На вноски към нас, без оскъпяване" },
      { v: "kredit", etiket: "С потребителски кредит от банка" },
    ],
    po_podrazbirane: "ednokratno",
  },
  { grupa: "cena", klyuch: "broi_vnoski", etiket: "Брой месечни вноски", tip: "chislo", zadalzhitelno: true, min: 2, max: 12, po_podrazbirane: 2, ako: { pole: "nachin_plashtane", e: "vnoski" }, podskazka: "Не повече от месеците на програмата" },
  { grupa: "cena", klyuch: "kredit_banka", etiket: "Банка", tip: "tekst", zadalzhitelno: true, max: 80, po_podrazbirane: "TBI Bank", ako: { pole: "nachin_plashtane", e: "kredit" } },
  { grupa: "cena", klyuch: "depozit", etiket: "Депозит, €", tip: "pari", min: 1, max: 100_000, podskazka: "Само ако има. Приспада се от цената" },
  {
    grupa: "drugi",
    klyuch: "garancia",
    etiket: "Гаранция",
    tip: "izbor",
    zadalzhitelno: true,
    izbor: [
      { v: "nyama", etiket: "Няма допълнителна търговска гаранция" },
      { v: "parvi_klient", etiket: "Гаранция „Първи платен клиент“ (само за „Пари с AI“)" },
    ],
  },
];

/** Обещаното на срещата, което го няма другаде в договора. */
export const POLE_DOP_UGOVORKI: Pole = { grupa: "drugi", klyuch: "dop_ugovorki", etiket: "Допълнителни уговорки", tip: "dalag_tekst", max: 1500, podskazka: "Впиши всичко, което си обещал и го няма в договора. С уговорка договорът се изпраща от Ивайло. Не я махай, за да изпратиш сам: обещаното трябва да е вписано." };
