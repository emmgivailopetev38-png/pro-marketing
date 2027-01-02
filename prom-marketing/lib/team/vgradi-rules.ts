/**
 * Календарът на кампанията, вграден в чужда страница (/kampania/vgradi, 02.01.2027).
 * Страницата с видеото и рамката с календара са от различни сайтове и си говорят само със
 * съобщения (postMessage). Тук са имената им и четенето на онова, което идва отвън.
 * Същите имена стоят и в public/vgradi/kalendar.js (обикновен скрипт, не може да ги внесе);
 * тестовете vgradi-rules.test.ts и vgradi-skript.test.ts пазят двете места еднакви.
 */
import type { Poleta } from "@/components/booking/FormaBooking";

export const VGRADI = {
  /** рамката → страницата: календарът е зареден и слуша */
  gotov: "pm-kalendar:gotov",
  /** рамката → страницата: колко е висок календарът сега, в пиксели */
  visochina: "pm-kalendar:visochina",
  /** рамката → страницата: това място от календара трябва да е в кадър (формата, потвърждението) */
  pokazhi: "pm-kalendar:pokazhi",
  /** рамката → страницата: човекът си записа час */
  zapisan: "pm-kalendar:zapisan",
  /** страницата → рамката: вече известното за човека (име, телефон, имейл, фирма) */
  popalni: "pm-kalendar:popalni",
} as const;

const MAX: Record<keyof Poleta, number> = { name: 120, phone: 40, email: 200, business: 200 };
/** Как страницата нарича полетата → как се казват във формата. */
const IMENA: Record<string, keyof Poleta> = { ime: "name", telefon: "phone", imeil: "email", firma: "business" };

/** Текст отвън: едно разстояние, без управляващи знаци, до тавана на полето. */
function chist(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * Съобщението „попълни“ от страницата → полетата на формата. null = не е такова съобщение
 * или в него няма нищо за попълване. Чете се внимателно: идва от чужда страница.
 */
export function popalniOtSaobshtenie(data: unknown): Partial<Poleta> | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (d.tip !== VGRADI.popalni || !d.poleta || typeof d.poleta !== "object") return null;
  const vhod = d.poleta as Record<string, unknown>;
  const out: Partial<Poleta> = {};
  for (const [otvan, pole] of Object.entries(IMENA)) {
    const v = chist(vhod[otvan], MAX[pole]);
    if (v) out[pole] = v;
  }
  return Object.keys(out).length ? out : null;
}

/**
 * Номерата на събитията, които сървърът праща към Meta за тази среща (lib/team/public-booking.ts).
 * Страницата с видеото ги получава със съобщението „записан“: пусне ли същото събитие със същия
 * номер от своя пиксел, Meta го брои веднъж.
 */
export function sabitiaZaMeta(bookingId: string): { schedule: string; lead: string; registraciya: string } {
  const uid = `crm_${bookingId}`;
  return { schedule: `cal_sched_${uid}`, lead: `cal_lead_${uid}`, registraciya: `cal_${uid}` };
}
