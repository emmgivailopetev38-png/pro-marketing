/* Черновата на „остави телефон“: написаното във формата оцелява презареждане и отиване на друга
   страница. Отделен запис от разговора, в sessionStorage: отива си със затварянето на раздела. */

import { FORMA_KEY } from "./chat-klyuchove";

export interface Pole {
  ime: string;
  telefon: string;
  imeil: string;
}

/** Колкото приемат самите полета (maxLength). */
export const NAI_DALGO: Record<keyof Pole, number> = { ime: 120, telefon: 40, imeil: 200 };

/**
 * Само полетата, които наистина са записани. Празното поле е отговор („изтрих си имейла“) и се
 * връща празно; липсващото или повреденото не се връща и за него важат другите източници.
 */
export function chetiChernova(): Partial<Pole> {
  try {
    const v: unknown = JSON.parse(window.sessionStorage.getItem(FORMA_KEY) ?? "null");
    if (typeof v !== "object" || v === null) return {};
    const zapis = v as Record<string, unknown>;
    const chisto: Partial<Pole> = {};
    for (const k of Object.keys(NAI_DALGO) as (keyof Pole)[]) {
      const s = zapis[k];
      if (typeof s === "string" && s.length <= NAI_DALGO[k]) chisto[k] = s;
    }
    return chisto;
  } catch {
    return {};
  }
}

export function zapaziChernova(p: Pole): void {
  try {
    window.sessionStorage.setItem(FORMA_KEY, JSON.stringify(p));
  } catch {
    /* пълна или забранена памет: написаното остава само на екрана */
  }
}

/** След успешно изпращане: оттам нататък данните ги помни запомненият посетител. */
export function izchistiChernova(): void {
  try {
    window.sessionStorage.removeItem(FORMA_KEY);
  } catch {
    /* нищо */
  }
}
