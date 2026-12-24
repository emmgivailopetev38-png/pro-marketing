/**
 * 📝 Договорите (24.12.2026): типовете на образците, на сглобения договор и на реда от базата.
 * Без "server-only": ползват ги и формата в /ekip, и страницата на клиента, и PDF-ът.
 */

export const DOGOVOR_VIDOVE = ["ai_instalacia", "sistema", "mesechni", "akademia_fl", "obuchenie_firma"] as const;
export type DogovorVid = (typeof DOGOVOR_VIDOVE)[number];

export const KLIENT_VIDOVE = [
  "targovec",
  "et",
  "svobodna_profesia",
  "fizichesko_lice",
  "firma_es",
  "npo",
  "byudzhetna",
  "firma_izvan_es",
] as const;
export type KlientVid = (typeof KLIENT_VIDOVE)[number];

export const KLIENT_ETIKET: Record<KlientVid, string> = {
  targovec: "Фирма (ЕООД, ООД, АД, кооперация)",
  et: "Едноличен търговец (ЕТ)",
  svobodna_profesia: "Свободна професия или друго лице с БУЛСТАТ",
  fizichesko_lice: "Физическо лице (потребител)",
  firma_es: "Фирма от Европейския съюз",
  npo: "Сдружение, фондация, читалище",
  byudzhetna: "Бюджетна организация или община",
  firma_izvan_es: "Фирма извън Европейския съюз",
};

/** Всички освен потребителя. Бюджетната и фирмата извън ЕС са вътре, но ги изпраща само собственикът (granici-rules). */
export const KLIENTI_BIZNES = ["targovec", "et", "svobodna_profesia", "npo", "firma_es", "byudzhetna", "firma_izvan_es"] as const satisfies readonly KlientVid[];
/** Клиентите, които подписват чрез представител (имат длъжност и отметка „имам право да представлявам“). */
export const KLIENTI_ORGANIZACIA = ["targovec", "npo", "firma_es", "byudzhetna", "firma_izvan_es"] as const satisfies readonly KlientVid[];

/** Стойностите от формата. Форматирането (дати, пари, думи) е в podgotovka-rules. */
export type Stoinost = string | number | boolean | null;
export type Danni = Record<string, Stoinost>;

// ── Условия ──────────────────────────────────────────────────────────────────

/** Условие за блок. Чисти данни, не функция: влиза в хеша на образеца и се проверява от тест. */
export type Uslovie =
  | { pole: string; e: Stoinost }
  | { pole: string; ne: Stoinost }
  | { pole: string; edno_ot: readonly Stoinost[] }
  | { pole: string; popalneno: boolean }
  | { i: readonly Uslovie[] }
  | { ili: readonly Uslovie[] };

type SUslovie = { ako?: Uslovie };

// ── Блоковете на образеца ────────────────────────────────────────────────────

export type Red = SUslovie & { tekst: string };
export type Kolona = { tekst: string; dyal: number; dyasno?: boolean };

export type BlokZaglavie = SUslovie & { vid: "zaglavie"; tekst: string; nivo?: 1 | 2 };
/** Обикновен абзац без номер (преамбюл, „Днес, … се сключи…“). */
export type BlokAbzac = SUslovie & { vid: "abzac"; tekst: string; debel?: boolean };
/** `id` е нужен само ако към алинеята се сочи с {{al:<член>:<id>}}. */
export type BlokAlineya = SUslovie & { vid: "alineya"; id?: string; tekst: string; tochki?: Red[] };
export type BlokSpisak = SUslovie & { vid: "spisak"; nomeriran?: boolean; redove: Red[] };
export type BlokTablica = SUslovie & {
  vid: "tablica";
  koloni: readonly Kolona[];
  /** постоянни редове */
  redove?: string[][];
  /** или редове от данните (виж spisaci.ts) */
  ot_spisak?: SpisakKlyuch;
};
/** `id` е постоянен ключ: към члена се сочи с {{chl:id}}, никога с написан номер. */
export type BlokChlen = SUslovie & { vid: "chlen"; id: string; zaglavie: string; blokove: (BlokAlineya | BlokSpisak | BlokTablica | BlokAbzac)[] };
/** Приложение: започва на нова страница и само получава номер. Сочи се с {{pril:id}} → „Приложение № 2“. */
export type BlokPrilozhenie = SUslovie & { vid: "prilozhenie"; id: string; zaglavie: string };
export type BlokStranica = SUslovie & { vid: "nova_stranica" };
export type BlokPodpisi = SUslovie & { vid: "podpisi" };

export type Blok =
  | BlokZaglavie
  | BlokAbzac
  | BlokAlineya
  | BlokSpisak
  | BlokTablica
  | BlokChlen
  | BlokPrilozhenie
  | BlokStranica
  | BlokPodpisi;

// ── Полетата и списъците на формата ──────────────────────────────────────────

export type PoleTip = "tekst" | "dalag_tekst" | "chislo" | "pari" | "data" | "imeil" | "telefon" | "eik" | "dds_nomer" | "izbor" | "da_ne";
export type PoleGrupa = "klient" | "obhvat" | "cena" | "srok" | "drugi";

export interface Pole {
  klyuch: string;
  etiket: string;
  tip: PoleTip;
  zadalzhitelno?: boolean | Uslovie;
  /** кога полето се показва и се иска */
  ako?: Uslovie;
  izbor?: { v: string; etiket: string }[];
  podskazka?: string;
  /** за текст: най-много знаци; за число и пари: най-голяма стойност */
  max?: number;
  /** за число и пари: най-малка стойност */
  min?: number;
  po_podrazbirane?: Stoinost;
  grupa: PoleGrupa;
}

/** Списъците, които попълва търговецът. */
export const VAVEDENI_SPISACI = ["obhvat", "kriterii"] as const;
export type VavedenSpisak = (typeof VAVEDENI_SPISACI)[number];
/** Списъците, които системата смята сама от цената, схемата и програмата. */
export const SMETNATI_SPISACI = ["vnoski", "vnoski_kraina", "mesechni", "programa"] as const;
export type SpisakKlyuch = VavedenSpisak | (typeof SMETNATI_SPISACI)[number];

/** Ред от обхвата: какво и описание с количество. За критериите описанието е празно. */
export interface SpisakRed {
  kakvo: string;
  opisanie: string;
}
export type Spisaci = Partial<Record<VavedenSpisak, SpisakRed[]>>;

export interface SpisakPole extends SUslovie {
  klyuch: VavedenSpisak;
  etiket: string;
  podskazka?: string;
  min: number;
  max: number;
  /** редовете, с които се отваря формата */
  nachalni?: SpisakRed[];
}

/** Това стои в dogovori.danni (jsonb). */
export interface DogovorDanni {
  poleta: Danni;
  spisaci: Spisaci;
}

/** Отметка, която клиентът слага сам, преди да подпише. Никога не е отметната предварително. */
export interface Saglasie extends SUslovie {
  klyuch: string;
  tekst: string;
  zadalzhitelno: boolean;
}

export interface Obrazec {
  vid: DogovorVid;
  /** „2026-12-24.1“ — сменя се при ВСЯКА промяна на текста */
  versia: string;
  ime: string;
  za_kogo: string;
  klienti: readonly KlientVid[];
  poleta: Pole[];
  spisaci: SpisakPole[];
  blokove: Blok[];
  saglasia: Saglasie[];
}

// ── Сглобеният договор ───────────────────────────────────────────────────────

/** Без условия и без {{…}}. Това се замразява при изпращане и се рисува в HTML и PDF. */
export type GotovBlok =
  | { vid: "zaglavie"; tekst: string; nivo: 1 | 2 }
  | { vid: "abzac"; tekst: string; debel?: boolean }
  | { vid: "chlen"; nomer: number; zaglavie: string }
  | { vid: "alineya"; nomer: string; tekst: string }
  | { vid: "tochka"; nomer: string; tekst: string }
  | { vid: "tablica"; koloni: Kolona[]; redove: string[][] }
  | { vid: "nova_stranica" }
  | { vid: "podpisi" };

export interface GotovoSaglasie {
  klyuch: string;
  tekst: string;
  zadalzhitelno: boolean;
}

export interface GotovDogovor {
  vid: DogovorVid;
  versia: string;
  zaglavie: string;
  blokove: GotovBlok[];
  saglasia: GotovoSaglasie[];
}

// ── Базата ───────────────────────────────────────────────────────────────────

/** Записаните статуси. „Изтекъл“ не се записва, смята се (status-rules). */
export const DOGOVOR_STATUSI = [
  "chernova",
  "izpraten",
  "otvoren",
  "podpisan",
  "podpisan_harti",
  "otkazan",
  "otkaz_potrebitel",
  "anuliran",
] as const;
export type DogovorStatus = (typeof DOGOVOR_STATUSI)[number];

/** Приетите отметки, както са записани при подписа: ключът и дословният текст. */
export interface PrietoSaglasie {
  klyuch: string;
  tekst: string;
  prieto: boolean;
}

/** Ред от public.dogovori. Числата от numeric идват от Supabase и като низ. */
export interface DogovorRed {
  id: string;
  nomer: number;
  token: string;
  obrazec_vid: DogovorVid;
  obrazec_versia: string;
  klient_vid: KlientVid;
  status: DogovorStatus;

  contact_id: string | null;
  offer_id: string | null;
  owner_id: string | null;
  sazdal: string;
  zamestva_id: string | null;

  klient_ime: string;
  klient_imeil: string;
  danni: DogovorDanni;
  cena_neto: number | string | null;
  dds_procent: number | string;
  cena_kraina: number | string | null;
  cena_mesechno: number | string | null;

  tekst_gotov: GotovDogovor | null;
  tekst_kanonichen: string | null;
  tekst_sha256: string | null;
  valid_until: string | null;
  izpraten_at: string | null;
  otvoren_at: string | null;

  podpisan_at: string | null;
  podpisal_ime: string | null;
  podpisal_dlazhnost: string | null;
  podpis_ip: string | null;
  podpis_ua: string | null;
  saglasia: PrietoSaglasie[] | null;
  odobrenie_id: string | null;

  /** подписан на хартия: датата на хартията и бележката на търговеца */
  harti_data: string | null;
  harti_belezhka: string | null;
  harti_podpisal_klient: string | null;
  harti_podpisal_nie: string | null;
  /** сканът в частното хранилище и отпечатъкът му */
  harti_skan_path: string | null;
  harti_skan_sha256: string | null;
  /** Академията: отбелязано ли е на хартията започване в срока за отказ */
  harti_zapochni_vednaga: boolean | null;
  /** Академията: кога собственикът е потвърдил датата на хартията */
  harti_potvardena_at: string | null;

  /** отказ от страна на клиента, преди да подпише */
  otkazan_at: string | null;
  otkaz_prichina: string | null;
  /** отказ на потребителя от подписан договор в 14-дневния срок (чл. 52а ЗЗП) */
  otkaz_potrebitel_at: string | null;
  otkaz_potrebitel_ime: string | null;
  otkaz_potvarden_at: string | null;
  /** изявление за отказ, което чака решението на собственика */
  otkaz_zayaven_at: string | null;
  otkaz_zayaven_ime: string | null;
  otkaz_zayaven_imeil: string | null;
  /** черновата е предадена на собственика */
  chaka_sobstvenik_at: string | null;

  /** кога са известени Ивайло и търговецът за подписа */
  izvesten_at: string | null;

  pdf_path: string | null;
  pdf_sha256: string | null;
  kopie_klient_at: string | null;
  kopie_nie_at: string | null;
  crm_zapisan_at: string | null;

  created_at: string;
  updated_at: string;
}
