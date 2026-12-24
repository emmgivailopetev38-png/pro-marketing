/**
 * Търговските стойности по подразбиране в договорите — ВСИЧКИ на едно място (24.12.2026).
 * Ивайло ги одобрява с бутона „Одобрявам образците“. Тук се сменя числото, текстът на
 * договора го взима сам като {{st_…}}; хешът на образеца включва и тези стойности, затова
 * смяна тук иска ново одобрение (hesh.ts).
 */
import type { DogovorVid } from "./tipove";

export const STOINOSTI = {
  dds_procent: 20,

  // плащане и забава
  srok_plashtane_rab_dni: 5,
  /** разлика от закръгляне на ДДС по вноските, която не е отклонение от цената */
  zakraglyane_evro: 0.01,
  neustoika_den_procent: 0.1,
  neustoika_max_procent: 10,
  napomnyane_spirane_rab_dni: 5,

  // изпълнение
  nachalo_rab_dni: 5,
  sadeistvie_rab_dni: 5,
  pauza_dni: 30,
  priemane_rab_dni: 7,
  garancia_defekti_meseci: 3,
  popravka_rab_dni: 10,
  predavane_kod_rab_dni: 5,

  // край на договора
  predizvestie_proekt_dni: 14,
  predizvestie_mesechni_dni: 30,
  indeksacia_max_procent: 10,
  indeksacia_predizvestie_dni: 30,
  iznos_danni_dni: 30,
  srok_izpalnenie_dni: 14,
  urezhdane_dni: 14,

  // отговорност, тайна, данни
  tavan_mesechni_meseci: 12,
  poveritelnost_godini: 5,
  zapisi_sreshti_meseci: 12,
  narushenie_uvedomyavane_chasa: 48,
  nov_obrabotvasht_dni: 14,
  proverka_danni_dni: 14,
  arhivi_dni: 90,

  // потребители
  otkaz_dni: 14,
  vrashtane_dni: 14,

  // гаранцията „Първи платен клиент“ (предложение, чака одобрение от Ивайло)
  garancia_prisastvie_procent: 80,
  garancia_kontakti: 100,
  garancia_pokazvania: 10,
  garancia_iskane_dni: 14,
} as const;

/** Границите, в които търговецът изпраща сам. Цените за бизнес са без ДДС. Извън тях — само собственикът. */
export const GRANICI: Record<Exclude<DogovorVid, "akademia_fl" | "mesechni">, { min: number; max: number }> = {
  ai_instalacia: { min: 2500, max: 3900 },
  sistema: { min: 2500, max: 10000 },
  obuchenie_firma: { min: 2500, max: 9900 },
};
/** Месечните услуги поотделно, без ДДС на месец (маркетингът: минимум 1 800 €, Ивайло 24.12.2026). */
export const GRANICI_MESECHNO = { agent: { min: 200, max: 2000 }, marketing: { min: 1800, max: 2000 } } as const;
/** Еднократното внедряване към месечен договор, без ДДС. */
export const GRANICI_VNEDRYAVANE = { min: 2500, max: 3900 } as const;
/** Запис на разговори: докъде търговецът избира срока сам, в дни. */
export const GRANICI_ZAPIS_DNI = { zapis: 30, transkript: 90 } as const;
/** Хостинг при нас, без ДДС на месец. Изпраща го само собственикът. */
export const GRANICI_HOSTING = { po_podrazbirane: 50, min: 50, max: 500 } as const;
/** Поддръжката има само тези две цени: без и с киберсигурност. */
export const PODDRAZHKA_CENI = { osnovna: 200, s_kibersigurnost: 300 } as const;
export const MINIMALEN_SROK_IZBOR = [1, 3, 6, 12] as const;
export const MINIMALEN_SROK_PO_PODRAZBIRANE = 3;
/** Колко дни е отворен линкът за подпис, ако търговецът не избере друго. */
export const LINK_VALIDEN_DNI = 14;

export interface AkademiaPrograma {
  ime: string;
  /** крайна цена с ДДС, в евро */
  cena: number;
  meseci: number;
  grupovi: number;
  lichni: number;
  /** какво още влиза, по каталога в components/admin/skript/pricing-data.ts */
  oshte: { kakvo: string; opisanie: string }[];
  /** може ли с гаранцията „Първи платен клиент“ */
  garancia: boolean;
}

const SOFTUER = (m: string) => ({ kakvo: "Софтуер Petev.ai", opisanie: `Включен в цената за ${m}. След това се ползва само по отделен договор или план, без автоматично подновяване` });

/** Програмите на Академията. Цените, груповите и личните срещи се сверяват с каталога от теста (stoinosti.test.ts). */
export const AKADEMIA_PROGRAMI = {
  pari_s_ai: {
    ime: "Пари с AI",
    cena: 3900,
    meseci: 4,
    grupovi: 16,
    lichni: 4,
    oshte: [
      { kakvo: "Уроци в Академията", opisanie: "Записани уроци, достъпни по всяко време" },
      { kakvo: "Групов чат", opisanie: "Въпроси и отговори между срещите" },
      SOFTUER("4 месеца"),
      { kakvo: "Готови материали", opisanie: "Образци на съобщения, сценарий за представяне, образец на оферта и на договор" },
    ],
    garancia: true,
  },
  samoobuchenie: {
    ime: "Самообучение",
    cena: 2500,
    meseci: 12,
    grupovi: 24,
    lichni: 0,
    oshte: [{ kakvo: "Уроци в Академията", opisanie: "Записани уроци, достъпни по всяко време" }, SOFTUER("12 месеца")],
    garancia: false,
  },
  nivo_1: {
    ime: "AI автоматизация на бизнеса",
    cena: 3900,
    meseci: 4,
    grupovi: 32,
    lichni: 4,
    oshte: [{ kakvo: "Уроци в Академията", opisanie: "Записани уроци, достъпни по всяко време" }, SOFTUER("4 месеца")],
    garancia: false,
  },
  nivo_2: {
    ime: "Пари с AI, ниво II",
    cena: 6900,
    meseci: 4,
    grupovi: 32,
    lichni: 8,
    oshte: [{ kakvo: "Уроци в Академията", opisanie: "Записани уроци, включително маркетинг, продажби и SEO с AI" }, SOFTUER("4 месеца")],
    garancia: false,
  },
  nivo_3: {
    ime: "Едно на едно с Ивайло",
    cena: 9900,
    meseci: 4,
    grupovi: 32,
    lichni: 16,
    oshte: [
      { kakvo: "Уроци в Академията", opisanie: "Записани уроци, включително маркетинг, продажби и SEO с AI" },
      { kakvo: "Пряка връзка", opisanie: "Въпроси във Viber между срещите" },
      SOFTUER("4 месеца"),
    ],
    garancia: false,
  },
} as const satisfies Record<string, AkademiaPrograma>;
export type AkademiaProgramaKlyuch = keyof typeof AKADEMIA_PROGRAMI;

export function akademiaPrograma(k: unknown): AkademiaPrograma | null {
  return typeof k === "string" && Object.hasOwn(AKADEMIA_PROGRAMI, k) ? AKADEMIA_PROGRAMI[k as AkademiaProgramaKlyuch] : null;
}

// ── Текстът на стойностите ───────────────────────────────────────────────────

/** 1 → „1 месец“, 3 → „3 месеца“. */
export function broi(n: number, edno: string, mnogo: string): string {
  return `${String(n).replace(".", ",")} ${n === 1 ? edno : mnogo}`;
}
const dni = (n: number) => broi(n, "ден", "дни");
const rabDni = (n: number) => broi(n, "работен ден", "работни дни");
const meseci = (n: number) => broi(n, "месец", "месеца");
const procent = (n: number) => `${String(n).replace(".", ",")} %`;

const S = STOINOSTI;
/** Готовите фрази за текста: {{st_srok_plashtane}} → „5 работни дни“. */
export const STOINOSTI_TEKST: Record<`st_${string}`, string> = {
  st_dds: procent(S.dds_procent),
  st_srok_plashtane: rabDni(S.srok_plashtane_rab_dni),
  st_zakraglyane: `${String(S.zakraglyane_evro).replace(".", ",")} €`,
  st_neustoika_den: procent(S.neustoika_den_procent),
  st_neustoika_max: procent(S.neustoika_max_procent),
  st_napomnyane_spirane: rabDni(S.napomnyane_spirane_rab_dni),
  st_priemane: rabDni(S.priemane_rab_dni),
  st_garancia_defekti: meseci(S.garancia_defekti_meseci),
  st_predizvestie_proekt: dni(S.predizvestie_proekt_dni),
  st_predizvestie_mesechni: dni(S.predizvestie_mesechni_dni),
  st_indeksacia_max: procent(S.indeksacia_max_procent),
  st_indeksacia_predizvestie: dni(S.indeksacia_predizvestie_dni),
  st_iznos_danni: dni(S.iznos_danni_dni),
  st_tavan_mesechni: meseci(S.tavan_mesechni_meseci),
  st_poveritelnost: broi(S.poveritelnost_godini, "година", "години"),
  st_zapisi_sreshti: meseci(S.zapisi_sreshti_meseci),
  st_narushenie: broi(S.narushenie_uvedomyavane_chasa, "час", "часа"),
  st_nachalo: rabDni(S.nachalo_rab_dni),
  st_sadeistvie: rabDni(S.sadeistvie_rab_dni),
  st_pauza: dni(S.pauza_dni),
  st_popravka: rabDni(S.popravka_rab_dni),
  st_predavane_kod: rabDni(S.predavane_kod_rab_dni),
  st_srok_izpalnenie: dni(S.srok_izpalnenie_dni),
  st_urezhdane: dni(S.urezhdane_dni),
  st_nov_obrabotvasht: dni(S.nov_obrabotvasht_dni),
  st_proverka_danni: dni(S.proverka_danni_dni),
  st_arhivi: dni(S.arhivi_dni),
  st_otkaz: dni(S.otkaz_dni),
  st_vrashtane: dni(S.vrashtane_dni),
  st_garancia_prisastvie: procent(S.garancia_prisastvie_procent),
  st_garancia_kontakti: String(S.garancia_kontakti),
  st_garancia_pokazvania: String(S.garancia_pokazvania),
  st_garancia_iskane: dni(S.garancia_iskane_dni),
};

// ── Стойностите само за един образец ─────────────────────────────────────────
// Готови фрази: влизат направо в текста на образеца, значи и в хеша му. Смяна тук = нова versia на образеца.
// Обещанията на фирмата от тях се показват на Ивайло до бутона за одобрение (reshenia-rules.ts).

/** Общо за проектите: за колко време плаща публичен възложител (чл. 303а, ал. 2 от ТЗ). */
const PUBLICHEN_PLASHTANE = dni(30);

export const ST_AKADEMIA = {
  grupova: broi(60, "минута", "минути"),
  lichna: broi(60, "минута", "минути"),
  grafik: dni(3),
  premestvane: broi(24, "час", "часа"),
  otgovor: rabDni(2),
  pauza: dni(60),
  parvo_plashtane: dni(30),
  kredit_dogovor: dni(30),
  /** банката потвърждава кредита; Участникът плаща по друг начин */
  kredit_potvarzhdenie: rabDni(7),
  /** разваляне след неблагоприятна промяна в уроците (чл. 40 и сл. от ЗПЦСЦУПС) */
  promyana_razvalyane: dni(30),
  reklamacia: dni(14),
  garancia_neaktivnost: dni(30),
  garancia_uroci: dni(30),
  pazene: broi(11, "година", "години"),
} as const;

export const ST_MESECHNI = {
  /** падеж на месечната такса */
  padezh: "5-о число",
  /** прекъсване по наша причина, след което таксата се намалява */
  prekasvane: "1 работен ден",
  otchet: "5 работни дни",
  rabotno_vreme: "от 09:00 до 18:00 часа в работни дни, българско време",
  reakcia_kritichna: "1 работен ден",
  reakcia_visoka: "2 работни дни",
  reakcia_obichaina: "5 работни дни",
  proverka_propuski: "веднъж месечно",
  arhiv: "веднъж седмично",
  arhiv_pazene: "30 дни",
  pregled_dostapi: "веднъж на 3 месеца",
  /** при наш хостинг (файл 13, клауза Х1) */
  prehod: "30 дни",
  prehod_motivi: "14 работни дни",
  prehod_max: "7 месеца",
  /** гласов агент */
  prag_minuti: "80 %",
  audio: "30 дни",
  prepis: "90 дни",
  opiti: "3 опита",
  chasove_zvanene: "от 09:00 до 19:00 часа в работни дни",
  dokazatelstvo: "2 работни дни",
  /** маркетинг */
  odobrenie: "2 работни дни",
  korekcii: "2 кръга корекции",
  video: "60 секунди",
  otkazana_reklama: "2 пъти",
  blokirane_predizvestie: "7 дни",
} as const;

export const ST_SISTEMA = {
  /** работна версия след колко седмици, ако не е избрано друго */
  sedmici_rabotna_versia: 4,
  minuti_agent: 300,
  zapis_dni: 30,
  transkript_dni: 90,
  publichen_plashtane: PUBLICHEN_PLASHTANE,
  /** колко преди края на включената в цената поддръжка напомняме, че започва месечната такса */
  napomnyane_poddrazhka: dni(14),
} as const;

export const ST_AI = {
  sreshta: broi(60, "минута", "минути"),
  otlagane: broi(24, "час", "часа"),
  otgovor: broi(2, "работен ден", "работни дни"),
  poddrazhka_reakcia: broi(2, "работен ден", "работни дни"),
  poddrazhka_chasove: broi(2, "час", "часа"),
  publichen_plashtane: PUBLICHEN_PLASHTANE,
} as const;

export const ST_OBUCHENIE = {
  premestvane: "24 часа",
  izchakvane: "15 минути",
  navaksvane: "30 дни",
  protokol: "5 работни дни",
  sertifikat: "80 %",
} as const;
