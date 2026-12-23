import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import type { Targovec } from "./tipove";

/* Помощниците за контакта. Нарочно са отделно от targovci.ts: партньорско демо (Камелия е изолирана)
   и Krai.tsx ги внасят оттук и телефоните на екипа не влизат в неговия код. */

/** Търговецът на партньорско демо идва от страницата: otKontakt(kontakt). */
export const otKontakt = (k: DemoKontakt): Targovec => ({ ime: k.ime, celoIme: k.ime, telefon: k.telefon, tel: k.tel, viber: k.viber });

/** „viber://forward“ с готов текст и линка накрая. */
export const viberPreprati = (tekst: string, url: string) => `viber://forward?text=${encodeURIComponent(`${tekst} ${url}`)}`;
