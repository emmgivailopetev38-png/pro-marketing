/** Всяка страница може да отвори помощника направо на тема, без да го внася. */
export const OTVORI = "pm-pomoshtnik-otvori";

export interface OtvoriDetail {
  /** Ключ на тема. Без него помощникът само се отваря. */
  kam?: string;
}

export const otvoriPomoshtnika = (detail: OtvoriDetail = {}) => window.dispatchEvent(new CustomEvent<OtvoriDetail>(OTVORI, { detail }));
