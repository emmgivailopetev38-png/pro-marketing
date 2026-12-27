/* Темите на разговора и кое намерение за какъв аспект пита.
   Ключовете са ключове на намерения от BAZA. Страницата е адрес на сайта, а не бутон. */

import type { Aspekt } from "../tipove";

export interface Tema {
  ime: string;
  vid: "usluga" | "bransh" | "stapka";
  stranica?: string;
}

export const ASPEKTI_SPISAK = ["cena", "srok", "kak", "integracii", "primer", "za-kogo", "nuzhno", "poddrazhka", "demo"] as const satisfies readonly Aspekt[];

const usluga = (ime: string, stranica: string): Tema => ({ ime, vid: "usluga", stranica });
const stapka = (ime: string, stranica?: string): Tema => ({ ime, vid: "stapka", ...(stranica ? { stranica } : {}) });
const bransh = (ime: string, stranica: string): Tema => ({ ime, vid: "bransh", stranica });

/** Ключ на намерение → темата му. */
export const TEMI: Record<string, Tema> = {
  "glasov-agent": usluga("Гласов AI агент", "/glasov-ai-agent"),
  "chat-agent": usluga("AI чатбот", "/ai-chatbot"),
  "ai-agenti": usluga("AI агенти", "/ai-agenti"),
  crm: usluga("AI CRM", "/ai-crm"),
  reklami: usluga("Реклами", "/ai-marketing"),
  sadarzhanie: usluga("Видеа и постове", "/#video"),
  avtomatizacii: usluga("Автоматизации", "/ai-avtomatizacia"),
  kibersigurnost: usluga("Киберсигурност", "/kibersigurnost"),
  sait: usluga("Изработка на сайт", "/portfolio"),
  kameri: usluga("AI на камерите и касата", "/#kameri"),
  softuer: usluga("Софтуер по поръчка", "/ai-avtomatizacia"),

  demo: stapka("Безплатно демо", "/demo"),
  konsultaciya: stapka("Безплатна консултация", "/booking"),
  "testov-period": stapka("Тестов период"),
  poddrazhka: stapka("Поддръжка"),
  obucheniya: stapka("Курс и менторство", "/kurs"),
  seo: stapka("Да те намират в Google", "/rakovodstva/optimizacia-za-ai-tarsachki"),
  "demo-3d": stapka("3D демота", "/#3d-demota"),
  vaucher: stapka("Обучения с ваучер", "/obuchenia-s-vaucher"),

  salon: bransh("Салон", "/rakovodstva/ai-za-salon-i-fitnes"),
  klinika: bransh("Клиника или кабинет", "/rakovodstva/ai-za-klinika-i-kabinet"),
  serviz: bransh("Автосервиз", "/rakovodstva/ai-za-avtoservice"),
  hotel: bransh("Хотел или ресторант", "/rakovodstva/ai-za-hotel-i-restorant"),
  imoti: bransh("Имоти", "/rakovodstva/ai-za-imoten-broker"),
  magazin: bransh("Магазин", "/rakovodstva/ai-za-onlain-magazin"),
  advokati: bransh("Адвокатска кантора", "/rakovodstva/ai-za-advokatska-kantora"),
  schetovodstvo: bransh("Счетоводна кантора", "/rakovodstva/ai-za-schetovodna-kantora"),
  stroitelstvo: bransh("Строителство и ремонти", "/rakovodstva/ai-za-stroitelna-firma"),
  transport: bransh("Транспорт", "/rakovodstva/ai-za-transportna-firma"),
  proizvodstvo: bransh("Производство", "/demo/proizvodstvo"),
  zastrahovane: bransh("Застраховане", "/rakovodstva/ai-za-zastrahovatelen-broker"),
};

/** Ключ на намерение → аспектът, за който пита. „kak-raboti“ и „kakvo-e-nuzhno“ идват с П9 (baza-praktichni.ts). */
export const ASPEKT_OT: Record<string, Aspekt> = {
  ceni: "cena",
  srok: "srok",
  "kak-raboti": "kak",
  integracii: "integracii",
  portfolio: "primer",
  "za-kogo": "za-kogo",
  "kakvo-e-nuzhno": "nuzhno",
  poddrazhka: "poddrazhka",
  demo: "demo",
};
