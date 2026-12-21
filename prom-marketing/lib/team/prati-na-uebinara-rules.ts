/**
 * „🎓 Прати на уебинара“ (01.12.2026) — чистите правила, без база.
 *
 * Сезер (сетър), група, 16:03: хората, които се записаха за 29.11, но не дойдоха,
 * „са много студени… идеята ми е да ги пренасоча към следващия уебинар в четвъртък“;
 * гласово 16:07: „нова графа „пратени на уебинар“… да си има отделна графа и статистика“.
 * Ивайло: „който иска да отиде, директно да получи линк за Viber и SMS-ите и всичко да
 * му се обнови“.
 *
 * Едно натискане в картата:
 *   1) записва човека за ТЕКУЩОТО издание през същата функция като формата на лендинга
 *      (lib/uebinar/zapisvane.ts) с metadata.iztochnik = "setter" и prati_ot = името;
 *   2) веднага: писмо №1 „Мястото ти е запазено“; останалите писма — кронът.
 *      ПОПРАВКА 01.12.2026 ~17:00 (Ивайло): „Без SMS, той ще им праща лично съобщение във
 *      Viber с групата“ → към Notifier НЕ отива по никой път (заетият ключ в zapisvane.ts +
 *      кронът прескача iztochnik = "setter"); картата дава готовото съобщение за Viber;
 *   3) обаждане с outcome `sent_to_webinar` („Пратен на уебинара“) — брои се като
 *      вдигнал/говорихме; картата излиза от опашката до деня след уебинара, 10:00.
 * Вече записан и вече пратен → нищо ново (нито писмо, нито SMS, нито второ обаждане).
 */
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { nextWorkingDayAt } from "@/lib/contacts/followup";
import { UEBINAR_ORIGIN } from "@/lib/uebinar/domen";
import { phoneKey } from "./prospects-rules";

export const SENT_TO_WEBINAR = "sent_to_webinar";
export const SENT_TO_WEBINAR_LABEL = "Пратен на уебинара";

const DNI = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];

function sofiaParts(iso: string): { y: number; m: number; d: number; dow: number; hh: number; mm: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .formatToParts(new Date(iso))
    .reduce<Record<string, string>>((acc, p) => ((acc[p.type] = p.value), acc), {});
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { y: +parts.year, m: +parts.month, d: +parts.day, dow, hh: +parts.hour % 24, mm: +parts.minute };
}

/** „чт 03.12“ — етикетът на изданието за бутона и съобщенията. */
export function etiketIzdanie(dateISO: string = NA_ZHIVO.dateISO): string {
  const p = sofiaParts(dateISO);
  return `${DNI[p.dow]} ${String(p.d).padStart(2, "0")}.${String(p.m).padStart(2, "0")}`;
}

/** Денят в София (YYYY-MM-DD). */
export function denSofia(iso: string): string {
  const p = sofiaParts(iso);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** Бутонът важи до началото на уебинара; после чака следващото издание. */
export function mozheDaSePrati(now: Date, dateISO: string = NA_ZHIVO.dateISO): boolean {
  return now.getTime() < new Date(dateISO).getTime();
}

/** Кога картата излиза пак: работният ден след уебинара, 10:00 („провери дали е дошъл“). */
export function sledUebinaraProverka(dateISO: string = NA_ZHIVO.dateISO): string {
  return nextWorkingDayAt(new Date(dateISO), 10).toISOString();
}

/** Часът на линка за влизане: 15 мин преди началото („в 18:45“). */
function chasNaLinka(dateISO: string): string {
  const p = sofiaParts(new Date(new Date(dateISO).getTime() - 15 * 60_000).toISOString());
  return `${String(p.hh).padStart(2, "0")}:${String(p.mm).padStart(2, "0")}`;
}

/** Какво казва сетърът веднага след натискането (без SMS — линка го праща той във Viber). */
export function kakvoKazvash(izdanie: { dateISO: string; dayShort: string } = NA_ZHIVO): string {
  const den = izdanie.dayShort.split(" от ")[0];
  return `„Сега ще Ви пратя във Viber линка за канала ни. Влезте в него, там пускаме линка за влизане ${den} в ${chasNaLinka(izdanie.dateISO)}.“`;
}

/** Линкът за Viber канала на уебинара (пренасочва към поканата на текущия канал). */
export const VIBER_KANAL_LINK = `${UEBINAR_ORIGIN}/viber`;

/**
 * Готовото съобщение, което сетърът праща лично във Viber (Ивайло, 01.12.2026 ~17:00).
 * Линкът е сам на ред; денят, часът и часът на линка — от NA_ZHIVO.
 */
export function viberSaobshtenie(imeNaChlena: string, izdanie: { dateISO: string; dayShort: string } = NA_ZHIVO): string {
  const ime = (imeNaChlena ?? "").trim().split(/\s+/)[0] || "";
  return [
    `Здравейте! ${ime ? `${ime} съм` : "Пиша Ви"}, от екипа на Ивайло Петев. Ето Viber канала за безплатното обучение ${izdanie.dayShort}:`,
    VIBER_KANAL_LINK,
    `Влезте в него, там Ивайло ще пусне линка за влизане в ${chasNaLinka(izdanie.dateISO)}.`,
  ].join("\n");
}

/** viber://chat към номера на човека — само за валиден номер; иначе null. */
export function viberChatLink(phone: string | null | undefined): string | null {
  const k = phoneKey(phone);
  return k ? `viber://chat?number=%2B${k}` : null;
}

export type Izhod = "prateno" | "veche" | "greshka" | "lipsva" | "spryano";
export type Zashto = "klient" | "otpisan" | "akademia" | null;

export interface Izprateno {
  imeil: Izhod;
  sms: Izhod;
  zashto: Zashto;
}

/** Редът „какво тръгна“ — от истинските резултати, не обещания. SMS от бутона не тръгва (01.12.2026 ~17:00). */
export function kakvoTragna(r: Izprateno | null, imaImeil: boolean): string {
  if (!r) return "⚠️ автоматичните писма са спрени в момента, кажи на Ивайло";
  if (r.zashto === "klient") return "без писма (клиент или в оферта)";
  if (r.zashto === "akademia") return "без писма (от Академията)";
  if (r.zashto === "otpisan") return "без писма (отписал се е)";
  if (!imaImeil) return "без писма (няма имейл)";
  return r.imeil === "prateno"
    ? "писмото тръгна"
    : r.imeil === "veche"
      ? "писмото вече беше тръгнало"
      : r.imeil === "greshka"
        ? "⚠️ писмото не тръгна сега, пробва пак до 5 мин"
        : "без писмо";
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ── Самото действие (зависимостите се подават — тестват се с мокове) ─────────

export interface PratiKontakt {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  stage: string | null;
  business?: string | null;
}

export interface PratiDeps {
  now(): Date;
  kontakt(id: string): Promise<PratiKontakt | null>;
  zapaziImeil(id: string, email: string): Promise<void>;
  /** Има ли вече обаждане „Пратен на уебинара“ за това издание. */
  vechePraten(id: string, slug: string): Promise<boolean>;
  /** Общото записване (lib/uebinar/zapisvane.ts). */
  zapishi(id: string, metadata: Record<string, unknown>, createdBy: string): Promise<{ already: boolean; error: string | null }>;
  /** Писмо №1 веднага (vednagaSledZapisvane с otEkipa) — без Notifier/SMS. */
  sledZapisvane(id: string): Promise<Izprateno | null>;
  /** Обновява картона и пише обаждането (или само бележката). */
  zapishiObazhdane(args: {
    contactId: string;
    /** created_by — името на члена */
    createdBy: string;
    patch: Record<string, unknown>;
    activity: { type: "call" | "note"; title: string; body: string | null; metadata: Record<string, unknown> } | null;
  }): Promise<string | null>;
}

export interface PratiVhod {
  contactId: string;
  actorName: string;
  actorMemberId: string | null;
  actorSlug: string | null;
  note: string;
  /** написаният в картата имейл (само ако картонът няма) */
  typedEmail: string;
  business?: string;
  /** откъде е натиснато: опашката/лийдове („karta“) или „Изпуснаха миналия“ */
  otkade: "karta" | "izpusnali";
}

export interface PratiRezultat {
  ok: boolean;
  error?: string;
  message?: string;
  /** какво да каже сетърът */
  say?: string;
  /** готовото съобщение за Viber и линкът към чата с човека */
  viberTekst?: string;
  viberLink?: string | null;
  veche?: boolean;
}

export async function pratiNaUebinara(vhod: PratiVhod, deps: PratiDeps, izdanie = NA_ZHIVO): Promise<PratiRezultat> {
  const etiket = etiketIzdanie(izdanie.dateISO);
  const now = deps.now();
  // Изданието (NA_ZHIVO) вече е започнало → няма за какво да се записва: иначе човекът
  // влиза в минал уебинар и получава писмо „записан си“ (04.12.2026). Бутонът също е скрит.
  if (!mozheDaSePrati(now, izdanie.dateISO)) {
    return { ok: false, error: `Още няма обявена дата за следващия уебинар (${etiket} вече мина). Щом я има, бутонът се появява пак.` };
  }
  const c = await deps.kontakt(vhod.contactId);
  if (!c) return { ok: false, error: "Картонът не е намерен." };
  if (!(c.phone ?? "").trim()) {
    return { ok: false, error: "Няма телефон в картона, а линка за канала му го пращаш във Viber. Допиши номера и натисни пак." };
  }

  const typed = vhod.typedEmail.trim().toLowerCase();
  if (typed && !EMAIL_RE.test(typed)) return { ok: false, error: "Имейлът не изглежда верен. Поправи го или изтрий полето." };
  let email = (c.email ?? "").trim();
  if (!email && typed) {
    await deps.zapaziImeil(c.id, typed);
    email = typed;
  }

  const note = vhod.note.trim();
  const z = await deps.zapishi(
    c.id,
    {
      iztochnik: "setter",
      prati_ot: vhod.actorName,
      prati_ot_id: vhod.actorMemberId,
      full_name: c.full_name,
      email: email || null,
      phone: c.phone,
    },
    vhod.actorName
  );
  if (z.error) return { ok: false, error: `Записването не мина: ${z.error}` };

  const baseMeta = {
    team: true,
    team_member_id: vhod.actorMemberId,
    team_member_slug: vhod.actorSlug,
    note: note || null,
    business: vhod.business || null,
    uebinar: izdanie.slug,
    otkade: vhod.otkade,
  };

  if (z.already && (await deps.vechePraten(c.id, izdanie.slug))) {
    // Второ натискане: нищо не тръгва, само бележката (ако има) влиза в картона.
    if (note) {
      const err = await deps.zapishiObazhdane({
        contactId: c.id,
        createdBy: vhod.actorName,
        patch: {},
        activity: { type: "note", title: `Бележка от ${vhod.actorName}`, body: note, metadata: { ...baseMeta, outcome: "note" } },
      });
      if (err) return { ok: false, error: `Бележката не се записа: ${err}` };
    }
    return {
      ok: true,
      veche: true,
      message: `✓ Вече е отбелязан: пратен на уебинара (${etiket}). Нищо ново не тръгна.`,
      viberTekst: viberSaobshtenie(vhod.actorName, izdanie),
      viberLink: viberChatLink(c.phone),
    };
  }

  const izprateno = z.already ? null : await deps.sledZapisvane(c.id);
  const retryIso = sledUebinaraProverka(izdanie.dateISO);
  const patch: Record<string, unknown> = {
    last_heard_from_at: now.toISOString(),
    followup_status: "needs_call",
    next_followup_at: retryIso,
  };
  if (!c.stage || c.stage === "lead" || c.stage === "lost") patch.stage = "contacted";
  if (vhod.business && vhod.business !== c.business) patch.business = vhod.business;

  const red = z.already ? "вече беше записан сам, нищо ново не тръгна" : kakvoTragna(izprateno, !!email);
  const err = await deps.zapishiObazhdane({
    contactId: c.id,
    createdBy: vhod.actorName,
    patch,
    activity: {
      type: "call",
      title: `🎓 ${SENT_TO_WEBINAR_LABEL} (${etiket})`,
      body: [`${red} · без SMS: линка за канала го праща ${vhod.actorName} във Viber`, note || null].filter(Boolean).join("\n"),
      metadata: {
        ...baseMeta,
        outcome: SENT_TO_WEBINAR,
        retry_at: retryIso,
        veche_zapisan: z.already,
        bez_sms: true,
        izprateno: izprateno ? { imeil: izprateno.imeil, sms: izprateno.sms, zashto: izprateno.zashto } : null,
      },
    },
  });
  if (err) return { ok: false, error: `Записан е за уебинара, но обаждането не се записа: ${err}` };

  return {
    ok: true,
    veche: z.already,
    message: `✓ Отбелязан: пратен на уебинара (${etiket}) · ${red}. Картата излиза пак на ${denSofia(retryIso).split("-").reverse().slice(0, 2).join(".")} сутринта: провери дали е дошъл.`,
    say: kakvoKazvash(izdanie),
    viberTekst: viberSaobshtenie(vhod.actorName, izdanie),
    viberLink: viberChatLink(c.phone),
  };
}

// ── Статистиката „🎓 Пратени на уебинара“ ─────────────────────────────────────

export interface PratenRed {
  contact_id: string;
  occurred_at: string;
  prati_ot: string | null;
}

export interface PrateniTablo {
  prateni: number;
  /** писмо №1 тръгнало */
  pismo: number;
  /** null = присъствието за изданието още го няма */
  doshli: number | null;
  hora: Array<{ ime: string; dnes: number; obshto: number; doshli: number | null }>;
}

export function tabloPrateni(args: {
  regs: PratenRed[];
  pismoOk: Iterable<string>;
  /** contact_id → дошъл ли е; null = няма данни за изданието */
  prisastvie: Map<string, boolean> | null;
  now: Date;
}): PrateniTablo {
  const parvo = new Map<string, PratenRed>();
  for (const r of args.regs) {
    const was = parvo.get(r.contact_id);
    if (!was || r.occurred_at < was.occurred_at) parvo.set(r.contact_id, r);
  }
  const pismo = new Set(args.pismoOk);
  const dnes = denSofia(args.now.toISOString());
  const hora = new Map<string, { ime: string; dnes: number; obshto: number; doshli: number | null }>();
  let doshli = 0;
  for (const r of parvo.values()) {
    const ime = (r.prati_ot ?? "").trim() || "без име";
    const h = hora.get(ime) ?? { ime, dnes: 0, obshto: 0, doshli: args.prisastvie ? 0 : null };
    h.obshto += 1;
    if (denSofia(r.occurred_at) === dnes) h.dnes += 1;
    if (args.prisastvie?.get(r.contact_id)) {
      doshli += 1;
      h.doshli = (h.doshli ?? 0) + 1;
    }
    hora.set(ime, h);
  }
  const ids = [...parvo.keys()];
  return {
    prateni: ids.length,
    pismo: ids.filter((id) => pismo.has(id)).length,
    doshli: args.prisastvie ? doshli : null,
    hora: [...hora.values()].sort((a, b) => b.obshto - a.obshto || a.ime.localeCompare(b.ime, "bg")),
  };
}
