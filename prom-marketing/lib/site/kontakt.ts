/**
 * Телефонът за посетителите на сайта: номерът на Ивайло (22.12.2026, Ивайло: „сложи моя телефон,
 * а не на Сезер“). От 20.12 до 22.12.2026 тук беше номерът на сетъра.
 *
 * Тук е видимото за посетителя (навигация, футър, бутоните, Viber, чатботът на сайта).
 * Смяна на номера = само константите долу + теста.
 * ⛔ Партньорските страници (/t, /partnyor) никога не ползват този файл.
 */

/** За href="tel:…" */
export const SAIT_TEL = "+359877399963";
/** Как се показва на екрана: „0877 399 963“ */
export const SAIT_TEL_DISPLAY = "0877 399 963";
/** Международният изглед: „+359 877 399 963“ */
export const SAIT_TEL_INTL = "+359 877 399 963";
/** Готовият линк за обаждане */
export const SAIT_TEL_HREF = `tel:${SAIT_TEL}`;
/** Чат във Viber със същия номер */
export const SAIT_VIBER = "viber://chat?number=%2B359877399963";

/** Телефонът в общата навигация и футъра (NavbarV2/FooterV2). */
export interface TelKontakt {
  href: string;
  display: string;
  intl: string;
}

/** По подразбиране на целия сайт. */
export const SAIT_KONTAKT: TelKontakt = { href: SAIT_TEL_HREF, display: SAIT_TEL_DISPLAY, intl: SAIT_TEL_INTL };

/**
 * Винаги Ивайло, дори номерът на сайта да се смени пак: /targovci (кандидатите търговци не бива
 * да стигат до Sales екипа), /en (чужденци) и /ivailo-petev (личната му страница).
 */
export const IVAILO_KONTAKT: TelKontakt = { href: "tel:+359877399963", display: "0877 399 963", intl: "+359 877 399 963" };
