/* Форми на сайта, в които пише „ще ти звъннем“, без съгласие за AI обаждане и запис
   (EU AI Act чл. 50, ЗЕС). Съобщението им започва с един от тези низове; Ели прескача
   такъв лийд в decide() (lib/voice/auto-call-rules.ts), дори автоматичното звънене да е пуснато. */
export const IZHOD_LIID = "Exit-intent лийд";
export const BOOKING_BEZ_CHASOVE = "/booking без свободни часове";
export const BOOKING_BEZ_KALENDAR = "/booking, календарът не се зареди";
/** „Остави телефон“ в чата: съгласието там е за обаждане от човек. */
export const CHAT_LIID = "Чат на сайта";
/** /prezentacia (линкът на партньорите, 27.12.2026): „Звъним ти в работен ден между 12 и 18 ч.“ */
export const PREZENTACIA_LIID = "Презентация";

/** Въпросникът на страницата на кампанията (02.01.2027, lib/leads/kampania-liid.ts): „На кой телефон да ти се
 *  обадим?“, без дума за AI обаждане. Звъни екипът. */
export const KAMPANIA_LIID = "Въпросникът на кампанията";

const NACHALA = [IZHOD_LIID, BOOKING_BEZ_CHASOVE, BOOKING_BEZ_KALENDAR, CHAT_LIID, PREZENTACIA_LIID, KAMPANIA_LIID];

export function zvaniSamoChovek(saobshtenie: unknown): boolean {
  return typeof saobshtenie === "string" && NACHALA.some((n) => saobshtenie.startsWith(n));
}
