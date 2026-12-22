// Дати и часове по софийско време. Месеците и дните са изписани тук, за да е
// еднакъв текстът на сървъра и в браузъра (Intl дава различни низове за bg).
const MESECI = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];
const DNI = ["неделя", "понеделник", "вторник", "сряда", "четвъртък", "петък", "събота"];

const FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Sofia", hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
});

export interface SofiaChas { god: number; mes: number; den: number; chas: number; min: number }

export function sofia(d: Date | string): SofiaChas {
  const p: Record<string, number> = {};
  for (const x of FMT.formatToParts(typeof d === "string" ? new Date(d) : d)) p[x.type] = Number(x.value);
  return { god: p.year, mes: p.month, den: p.day, chas: p.hour, min: p.minute };
}

const dve = (n: number) => String(n).padStart(2, "0");

/** Поредният ден като число — за сравнение и групиране. */
export function denNomer(d: Date | string): number {
  const s = sofia(d);
  return Date.UTC(s.god, s.mes - 1, s.den) / 86_400_000;
}

export function chasOt(d: Date | string): string {
  const s = sofia(d);
  return `${dve(s.chas)}:${dve(s.min)}`;
}

/** „Днес“, „Вчера“, „20 декември“ (с годината, ако е друга). */
export function denEtiket(d: Date | string, sega: Date | string): string {
  const razlika = denNomer(sega) - denNomer(d);
  if (razlika === 0) return "Днес";
  if (razlika === 1) return "Вчера";
  const s = sofia(d);
  return `${s.den} ${MESECI[s.mes - 1]}${s.god === sofia(sega).god ? "" : ` ${s.god}`}`;
}

/** „вторник, 22 декември“ */
export function dataDalga(d: Date | string): string {
  const s = sofia(d);
  return `${DNI[new Date(Date.UTC(s.god, s.mes - 1, s.den)).getUTCDay()]}, ${s.den} ${MESECI[s.mes - 1]}`;
}

export function pozdrav(d: Date | string): string {
  const { chas } = sofia(d);
  if (chas >= 5 && chas < 11) return "Добро утро";
  return chas >= 11 && chas < 18 ? "Добър ден" : "Добър вечер";
}

/** „1 събитие“, „5 събития“ */
export const broiSabitia = (n: number) => `${n} ${n === 1 ? "събитие" : "събития"}`;
