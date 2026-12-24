/* Ключовете в паметта на браузъра и „отворен ли беше чатът“. Отделен малък файл: ползва го и
   бутонът на първия екран, а той не бива да дърпа двигателя и базата с отговорите. */

export const SESSION_KEY = "pm_chat_session_v1";
export const VISITOR_KEY = "pm_chat_visitor_v1";
export const STATE_KEY = "pm_chat_open_v1";
/** localStorage: откога броим срока на името, телефона и номера на разговора (виж chat-pamet.ts). */
export const OT_KEY = "pm_chat_ot_v1";
/** sessionStorage: самият разговор. Живее, докато е отворен разделът. */
export const RAZGOVOR_KEY = "pm_chat_razgovor_v1";
/** sessionStorage: започнатата, но неизпратена форма (виж chat-chernova.ts). */
export const FORMA_KEY = "pm_chat_forma_v1";

export function zapomniOtvoren(otvoren: boolean): void {
  try {
    window.localStorage.setItem(STATE_KEY, otvoren ? "open" : "closed");
  } catch {
    /* забранена памет: чатът просто няма да се отвори сам след презареждане */
  }
}

/**
 * Да се отвори ли сам след презареждане. На телефон прозорецът покрива почти целия екран,
 * затова там се връща само започнат разговор, а не чат, оставен отворен преди седмица.
 */
export function daSeOtvoriSam(): boolean {
  try {
    if (window.localStorage.getItem(STATE_KEY) !== "open") return false;
    const telefon = window.matchMedia?.("(max-width: 767px)").matches ?? false;
    return !telefon || window.sessionStorage.getItem(RAZGOVOR_KEY) !== null;
  } catch {
    return false;
  }
}
