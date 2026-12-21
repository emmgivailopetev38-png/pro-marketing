/**
 * Версията на демото за външен търговец: /t/<slug>/demo/<бранш>.
 * Бутоните звънят на търговеца, а линковете водят само към неговите страници
 * (другите му демота и видео отзивите), никога към /booking или /model на екипа.
 * ⛔ Без импорти от @/lib/partnyor: данните идват готови от app/t.
 */
export interface DemoKontakt {
  /** Първото име, за „Обадете се на …“. */
  ime: string;
  /** Телефонът, както се показва. */
  telefon: string;
  /** За tel: (E.164). */
  tel: string;
  /** viber://chat?number=… или null. */
  viber: string | null;
  /** Слъгът на търговеца: /t/<slug>. */
  slug: string;
}

export const demoNaKontakt = (k: DemoKontakt, bransh: string) => `/t/${k.slug}/demo/${bransh}`;
export const vitrinaNaKontakt = (k: DemoKontakt) => `/t/${k.slug}`;
