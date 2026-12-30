import { denIChas } from "@/components/booking/booking-pomosht";
import { parvoIme } from "@/components/prezentacia/ime";
import type { Kak, Sastoyanie, StatusVid } from "./rules";
import { PODPIS } from "./tekstove";

/* „📅 Запиши среща“ (30.12.2026, Ивайло: „ако могат да сетват директно среща, ще е най-добре“):
   партньорът запазва час на свой клиент. Чисти правила; записът е в sreshta.ts. */

/** metadata.kind на следата в картона */
export const AFILIAT_SRESHTA_KIND = "sreshta";
/** Толкова срещи записва един профил за 24 часа (броят се чете от базата). */
export const MAX_SRESHTI_NA_DEN = 10;
const SLOT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
/** „2027-01-05T14:00“, българско време */
export const eSlot = (v: string | null | undefined): v is string => !!v && SLOT_RE.test(v);

/** Клиент, на когото партньорът може да запази час: вписан от него, приет и с картон. */
export const eZaSreshta = (k: { kak: Kak; sastoyanie: Sastoyanie; contact_id: string | null }): boolean => k.kak === "forma" && k.sastoyanie === "priet" && !!k.contact_id;

/** Връзката под клиента в „Моите клиенти“: само докато още няма среща, оферта или край. */
export const pokaziZapishi = (k: { kak: Kak; status: StatusVid }): boolean => k.kak === "forma" && (k.status === "chaka" || k.status === "govorihme");

/** null = може; иначе какво да види партньорът. */
export function otkazZaSreshta(v: { proben: boolean; stage: string | null; followup_status: string | null; /** „2027-01-05T14:00“ */ predstoyashta: string | null }): string | null {
  if (v.proben) return "Профилът ти е пробен и не записва истински срещи.";
  if (v.stage === "won") return "Този клиент вече е затворен. Нова среща уговаря екипът ни.";
  if (v.stage === "lost" || v.followup_status === "not_interested") return "Този клиент се отказа. Ако пак има интерес, пиши на Ивайло във Viber.";
  if (v.predstoyashta) return `Вече има записана среща на ${denIChas(v.predstoyashta)}.`;
  return null;
}

export const nadDnevniya = (broy: number): boolean => broy >= MAX_SRESHTI_NA_DEN;

/** Свободните часове на всички консултанти в един списък: без имена, без повторения, по ред. */
export function obediniChasove(kalendari: readonly { slots: readonly string[] }[]): string[] {
  return [...new Set(kalendari.flatMap((k) => k.slots))].sort();
}

/** „2027-01-05T14:00“… → [ден, часовете му] */
export function poDni(chasove: readonly string[]): [string, string[]][] {
  const m = new Map<string, string[]>();
  for (const s of chasove) m.set(s.slice(0, 10), [...(m.get(s.slice(0, 10)) ?? []), s]);
  return [...m.entries()];
}

/** „четвъртък, 07.01“ */
const denKratko = (den: string) => `${new Date(`${den}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", timeZone: "UTC" })}, ${den.slice(8, 10)}.${den.slice(5, 7)}`;

/** До `broy` часа, разпръснати от първия до последния: „12:00, 13:30, 15:00, 17:00“ вместо четири поредни. */
function razprasni(chasove: readonly string[], broy: number): readonly string[] {
  if (chasove.length <= broy) return chasove;
  return Array.from({ length: broy }, (_, i) => chasove[Math.round((i * (chasove.length - 1)) / (broy - 1))]);
}


/** „💬 Предложи часове“: съобщение за чата с най-близките свободни часове, до 3 дни по до 4 часа. null = няма часове. */
export function predlozhiChasove(chasove: readonly string[], vie: boolean): string | null {
  const dni = poDni(chasove).slice(0, 3);
  if (!dni.length) return null;
  const redove = dni.map(([den, ch]) => `• ${denKratko(den)}: ${razprasni(ch, 4).map((c) => c.slice(11, 16)).join(", ")}`);
  return `Имам свободни часове за безплатната консултация (онлайн, 60 минути):\n${redove.join("\n")}\nКой ${vie ? "Ви" : "ти"} е удобен?\n\n${PODPIS}`;
}

/** Готовото съобщение, което партньорът праща на клиента след записа. Линковете са на отделен ред. */
export function saobshtenieZaChas(v: { ime: string; slot: string; meet: string | null; vie?: boolean }): string {
  const ime = parvoIme(v.ime);
  return [
    `${v.vie ? "Здравейте" : "Здравей"}${ime ? `, ${ime}` : ""}! Запазих ${v.vie ? "Ви" : "ти"} час за безплатната консултация с екипа на Ивайло Петев: ${denIChas(v.slot)}. Срещата е онлайн и е 60 минути.`,
    v.meet ? `${v.vie ? "Влизате" : "Влизаш"} в уречения час от този линк:\n${v.meet}` : null,
    PODPIS,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Следата в картона. */
export function sreshtaAktivnost(a: { id: string; full_name: string; city: string | null; phone: string }, s: { bookingId: string; koga: string }, now = new Date()) {
  const ime = a.full_name.trim();
  const grad = a.city?.trim() ? ` (${a.city.trim()})` : "";
  return {
    title: `📅 Афилиейт ${ime}${grad} записа среща на ${s.koga}`,
    body: null,
    metadata: { kind: AFILIAT_SRESHTA_KIND, booking_id: s.bookingId, afiliat_id: a.id, afiliat_ime: ime, afiliat_grad: a.city, afiliat_tel: a.phone },
    occurred_at: now.toISOString(),
    created_by: `Афилиейт ${ime}`,
  };
}

/** Отговорът на формата: или записаният час, или какво да поправи партньорът. */
export interface SreshtaSastoyanie {
  chas?: { slot: string; meet: string | null };
  /** поканата тръгна на имейла на клиента */
  pokana?: boolean;
  greshka?: string;
  /** човекът вече е в базата: чака Ивайло, час не се записва */
  saobshtenie?: string;
  /** Записан е клиентът, но часът не мина: следващият опит е само за часа. */
  klient?: { id: string; ime: string };
  /** въведеното се връща след грешка */
  poleta?: Record<string, string>;
}
