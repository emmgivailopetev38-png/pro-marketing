import { NextResponse } from "next/server";
import { z } from "zod";
import { checkPublicVoiceAuth } from "@/lib/voice/public-auth";
import { capFirst, fetchSlots, matchSlot, speakDay, speakSlots, speakTime } from "@/lib/cal/slots";
import { parseWhen } from "@/lib/voice/when";
import { upsertBooking, updateBooking } from "@/lib/crm/repository";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { createCalBooking, isCalWriteConfigured } from "@/lib/cal/create-booking";
import { MEETING_MINUTES } from "@/lib/cal/types";
import { sendTelegram } from "@/lib/notifications/telegram";
import { identityForSessionKey, phoneKey } from "@/lib/voice/quota";
import { checkBookingAllowed } from "@/lib/voice/booking-guard";
import { escapeHtml as esc } from "@/lib/text/escape";
import { assignMeetingToCloser, closerForMeeting } from "@/lib/team/closer";
import { findContactByEmailOrPhone } from "@/lib/team/cancelled";
import { ivailoEventSlug } from "@/lib/team/split-rules";
import { izvestiKlouzara } from "@/lib/team/izvestie-closer";
import { fmtSofia } from "@/lib/team/time";
import { sreshtaZapisana } from "@/lib/puls/sreshti";

export const dynamic = "force-dynamic";

/**
 * POST /api/voice/public/book — рецепцията записва час при Ивайло.
 *
 * Разликата с `/api/voice/tools/booking` е кой говори. Там Ивайло диктува
 * среща, която ВЕЧЕ е уговорил, и всеки час е приемлив. Тук отсреща е чужд
 * човек и часът трябва да е наистина свободен — иначе Cal.com приема, после
 * отказва, а човекът вече е чул „записах те".
 *
 * Затова редът е: провери в календара → запиши → чак тогава кажи, че е
 * записано. Изречението в `spoken` е единственото, което човекът чува, и то
 * казва дословно какво е станало, включително когато НЕ е станало.
 */

const schema = z.object({
  ime: z.string().trim().min(2).max(120),
  /** По телефона може да го няма — тогава срещата остава за потвърждение. */
  imeil: z.string().trim().max(160).optional(),
  telefon: z.string().trim().max(40).optional(),
  /** „четвъртък в десет", „утре следобед", ISO — както е излязло от разговора. */
  kogato: z.string().trim().min(2).max(80),
  /** За какво е срещата — влиза в календара, за да знае Ивайло преди нея. */
  tema: z.string().trim().max(600).optional(),
  deynost: z.string().trim().max(200).optional(),
  /**
   * Ключът на разговора (`{{sesia}}`), ако инструментът в ElevenLabs го
   * подава. С него имейлът и телефонът идват от ТЕФТЕРА, не от това, което
   * агентът е бил убеден да напише — тоест часът не може да бъде записан на
   * чужд човек с едно изречение. Незадължителен: без него всичко работи
   * както преди, само че самоличността се вярва на думата.
   */
  sesia: z.string().trim().max(80).optional(),
});

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const NO_EMAIL = "bez-imeil@promarketing.pw";

export async function POST(request: Request) {
  const auth = checkPublicVoiceAuth(request);
  if (!auth.ok) {
    // Причината влиза в лога, защото трите отказа искат три различни
    // поправки: `no_bearer` значи, че ElevenLabs не е подал заглавката
    // (променливата в инструмента не резолва), `mismatch` — че токенът е
    // друг, а `no_token_configured` — че липсва в самия Vercel.
    console.error("[voice/public/book] отказан достъп:", auth.reason);
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, spoken: "Кажи ми името си и кой час да запиша." },
      { status: 200 }
    );
  }
  const d = parsed.data;
  let email = d.imeil && EMAIL_RE.test(d.imeil.toLowerCase()) ? d.imeil.toLowerCase() : null;
  let telefon = d.telefon ?? null;

  /**
   * Самоличността идва от тефтера, а не от разговора.
   *
   * Формата на сайта вече знае кой е човекът; ключът `sesia` пътува с
   * разговора и връща тук същия имейл. Ако агентът е подал друг — печели
   * тефтерът. Това затваря най-евтината злоупотреба с гласов агент: „запиши
   * часа на този имейл" с чужд адрес, за да отиде потвърждението другаде.
   */
  const bound = await identityForSessionKey(d.sesia);
  if (bound?.email && bound.email !== email) {
    console.warn("[voice/public/book] имейлът от разговора е подменен — взимам този от тефтера");
    email = bound.email;
  }
  if (bound?.phone && phoneKey(bound.phone) !== phoneKey(telefon)) {
    console.warn("[voice/public/book] телефонът от разговора е подменен — взимам този от тефтера");
    telefon = bound.phone;
  }

  try {
    const wanted = parseWhen(d.kogato, { defaultHour: 10 });
    if (!wanted) {
      return NextResponse.json(
        { ok: false, spoken: "Не разбрах кой час. Кажи ми деня и часа — например „четвъртък в десет“." },
        { status: 200 }
      );
    }

    /**
     * Часът трябва да е напред и в разумното. `parseWhen` разбира и „преди
     * две години", а Cal.com приема каквото му дадеш — така един объркан
     * (или нарочен) израз влиза в календара за 2028-а и стои там незабелязан.
     */
    const aheadMs = wanted.date.getTime() - Date.now();
    if (aheadMs < -60_000 || aheadMs > 90 * 24 * 3600_000) {
      return NextResponse.json(
        { ok: false, spoken: "Този час не мога да го запиша. Кажи ми ден от следващите няколко седмици." },
        { status: 200 }
      );
    }

    /**
     * Пазачът пред календара — един жив час на човек, най-много два за
     * месец, най-много осем на денонощие през гласа изобщо. Проверява се
     * ПРЕДИ да сме извикали Cal.com: отказаното записване не бива да остави
     * следа нито в календара, нито в CRM-а.
     */
    const guard = await checkBookingAllowed({
      email,
      phone: telefon,
      speakExisting: (when) =>
        `Виждам, че вече имаш запазен час — ${speakDay(when)} в ${speakTime(when)}. ` +
        `Няма нужда от втори. Ако този не ти е удобен, кажи ми кога и ще помоля Ивайло да го премести.`,
    });
    if (!guard.ok) {
      await notify(d, wanted.date, `отказан: ${guard.reason}`, false);
      return NextResponse.json(
        { ok: false, blocked: guard.reason, spoken: guard.spoken },
        { status: 200 }
      );
    }

    // Чия е срещата: първата е на клоузъра — той влиза в поканата още сега, а
    // картонът става негов (иначе не го вижда в „Продажби“). Фолоуъп или оферта
    // от Ивайло, или лийд на Ивайло по 50/50 → неговият календар (пон–чт 12–18).
    // Картонът се търси и по телефон: Ели не пита за имейл (03.11.2026).
    const known = await findContactByEmailOrPhone(email, telefon).catch(() => null);
    const closer = await closerForMeeting(known?.id ?? null).catch(() => null);
    const eventSlug = closer ? undefined : ivailoEventSlug();

    const cal = await fetchSlots({ days: 21, eventSlug });
    if (!cal.ok) {
      // Календарът мълчи. По-добре честно, отколкото обещан час, който после
      // го няма — човекът ще дойде.
      console.error("[voice/public/book] slots", cal.error);
      await notify(d, wanted.date, "календарът не отговори", false);
      return NextResponse.json(
        {
          ok: false,
          spoken:
            "В момента не мога да стигна до календара. Записах какво искаш и Ивайло ще ти потвърди днес.",
        },
        { status: 200 }
      );
    }

    const { exact, nearest } = matchSlot(cal.slots, wanted.date);
    const slot = exact ?? nearest;

    if (!slot) {
      return NextResponse.json(
        {
          ok: false,
          taken: true,
          spoken: `${capFirst(speakDay(wanted.date))} в ${speakTime(wanted.date)} е заето. ${speakSlots(cal.slots)}`,
        },
        { status: 200 }
      );
    }

    const start = new Date(slot.startISO);
    // Предложен, а не поискан час — казва се, за да не се окаже човекът
    // изненадан половин час по-късно.
    const shifted = !exact;

    const notes = [d.tema, d.deynost ? `Дейност: ${d.deynost}` : null].filter(Boolean).join(" · ") || null;


    // Календарът пръв: ако той откаже, в CRM-а не бива да остане среща,
    // за която Ивайло мисли, че е потвърдена.
    let inCalendar = false;
    let meetingUrl: string | null = null;
    let calError: string | null = null;
    let calUid: string | null = null;

    // И трите са задължителни за Cal.com: типът събитие иска телефон и имейл.
    // От 28.10.2026 Ели НЕ пита за имейл (хората затварят, докато диктуват) —
    // потвърждението отива във Viber. За да влезе часът все пак в календара на
    // Ивайло с линк за Meet, Cal.com получава неговия адрес с +glas (копието
    // на потвърждението идва при него). В CRM-а имейлът остава празен.
    const calEmail = email ?? (telefon?.trim() ? noEmailAlias(telefon) : null);
    if (calEmail && telefon?.trim() && isCalWriteConfigured()) {
      const res = await createCalBooking({
        name: d.ime,
        email: calEmail,
        startISO: start.toISOString(),
        phone: telefon,
        notes,
        eventSlug,
        guests: closer?.email ? [closer.email] : [],
      });
      inCalendar = res.ok;
      meetingUrl = res.meetingUrl;
      calError = res.error;
      // Без този uid по-късната отмяна остава само в CRM-а, а срещата си
      // стои в календара — виж `cancelCalBooking`.
      calUid = res.uid;
      if (!res.ok) console.error("[voice/public/book] cal", res.error);
    }

    const booking = await upsertBooking({
      cal_booking_id: `glas:${start.toISOString().slice(0, 16)}:${slug(d.ime)}`,
      attendee_name: d.ime,
      attendee_email: email ?? NO_EMAIL,
      attendee_phone: telefon ?? undefined,
      scheduled_at: start.toISOString(),
      duration_minutes: MEETING_MINUTES,
      status: inCalendar ? "accepted" : "pending",
      business: d.deynost,
      meeting_url: meetingUrl ?? undefined,
      notes: notes ?? undefined,
      cal_uid: calUid ?? undefined,
      // При кой е — замразено в срещата (11.12.2026): клоузърът от поканата или Ивайло (null).
      closer: closer ? { id: closer.id, full_name: closer.full_name } : null,
      closer_by: "Ели",
    });
    if (booking.error) console.error("[voice/public/book] crm", booking.error);
    // Клоузърът научава и в CRM-а (15.12.2026) — освен поканата през Cal.com.
    if (closer && booking.id && booking.created) {
      await izvestiKlouzara({
        bookingId: booking.id,
        closer: { id: closer.id, full_name: closer.full_name },
        zapisa: { kind: "eli" },
        ime: d.ime,
        koga: fmtSofia(start),
        telefon,
        biznes: d.deynost,
        meet: meetingUrl,
        // Поканата до клоузъра тук е само през Cal.com (гост в събитието).
        pokana: inCalendar && !!closer.email,
      });
    }
    if (meetingUrl && booking.id) {
      await updateBooking({ id: booking.id, meeting_url: meetingUrl }).catch(() => {});
    }

    // Картонът на човека — за да не остане срещата да виси без контакт.
    if (email || telefon) {
      const saved = await upsertContactAndLog({
        full_name: d.ime,
        email,
        phone: telefon,
        company: d.deynost ?? null,
        source: "voice_agent",
        initial_stage: "lead",
        bump_stage_to: "discovery",
        activity: {
          type: "booking_voice",
          title: `Запази час по гласовия агент — ${speakDay(start)} в ${speakTime(start)}`,
          body: notes,
          created_by: "voice_reception",
          metadata: { in_calendar: inCalendar, cal_error: calError, when: start.toISOString() },
        },
      }).catch((e) => {
        console.error("[voice/public/book] contact", e);
        return null;
      });
      // Нов човек няма картон преди разговора — става негов чак сега.
      if (closer && saved?.contact_id) {
        await assignMeetingToCloser({
          contactId: saved.contact_id,
          reason: `Първа консултация ${speakDay(start)} в ${speakTime(start)} (записана от Ели)`,
          createdBy: "voice_reception",
        }).catch(() => null);
      }
    }

    await notify(d, start, inCalendar ? null : calError ?? (email ? "Cal.com отказа" : telefon ? "Cal.com отказа" : "няма телефон"), !booking.error);

    const when = `${speakDay(start)} в ${speakTime(start)}`;
    const moved = shifted ? `Най-близкото свободно е ${when} — записах теб там. ` : "";
    const withWhom = closer ? `с ${spokenName(closer.full_name)} от екипа на Ивайло` : "с Ивайло";

    if (inCalendar) {
      return NextResponse.json({
        ok: true,
        id: booking.id,
        in_calendar: true,
        when: start.toISOString(),
        spoken: email
          ? `${moved}Готово — ${when}, ${withWhom}. Потвърждението вече е на ${email}, там е и линкът за срещата.`
          : `${moved}Готово — ${when}, ${withWhom}. ${noEmailConfirmation(closer)}`,
      });
    }

    return NextResponse.json({
      ok: true,
      id: booking.id,
      in_calendar: false,
      when: start.toISOString(),
      spoken: email
        ? `${moved}Записах те за ${when}. Потвърждението ще ти дойде на ${email} до няколко минути.`
        : `${moved}Записах ви за ${when}, ${withWhom}. ${noEmailConfirmation(closer)}`,
    });
  } catch (err) {
    console.error("[voice/public/book]", err);
    return NextResponse.json(
      { ok: false, spoken: "Нещо се обърка при записването. Ивайло ще ти се обади, за да го уговорите." },
      { status: 200 }
    );
  }
}

/**
 * Известието до Ивайло. Праща се и когато всичко е минало гладко —
 * среща, уговорена от машина с непознат човек, е точно нещото, за което
 * искаш да знаеш веднага, а не да я откриеш сутринта в календара.
 */
async function notify(
  d: z.infer<typeof schema>,
  when: Date,
  problem: string | null,
  /** срещата влезе ли в CRM-а; иначе в Пулс е запитване, не записана среща */
  zapisana = true
): Promise<void> {
  const head = problem ? "⚠️ Гласовата рецепция записа час, но" : "📅 Гласовата рецепция записа час";
  const lines = [
    `${head}${problem ? ` — ${esc(problem)}` : ""}`,
    `<b>${esc(d.ime)}</b> · ${speakDay(when)} в ${speakTime(when)}`,
    d.telefon ? `☎️ ${esc(d.telefon)}` : null,
    d.imeil ? `✉️ ${esc(d.imeil)}` : "✉️ без имейл",
    d.deynost ? `🏢 ${esc(d.deynost)}` : null,
    d.tema ? `💬 ${esc(d.tema)}` : null,
  ].filter(Boolean);
  const s = sreshtaZapisana({
    ime: d.ime,
    email: d.imeil,
    phone: d.telefon,
    iso: when.toISOString(),
    biznes: [d.deynost, d.tema].filter(Boolean).join(" · "),
    otkade: problem ? `Гласовата рецепция · ⚠️ ${problem}` : "Гласовата рецепция",
  });
  await sendTelegram(lines.join("\n"), {
    puls: zapisana
      ? s
      : {
          tema: "zapitvane",
          vazhnost: "vazhno",
          zaglavie: `⚠️ ${d.ime} иска час по гласовия агент, но не е записан`,
          tekst: `${speakDay(when)} в ${speakTime(when)}\n${s.tekst}`,
          url: "/admin/new-leads",
        },
  }).catch(() => {});
}

/**
 * Без имейл потвърждение няма откъде да дойде: Viber потвърждения не правим
 * (Ивайло, 06.11.2026: „Георги си ги потвърждава сам“), а обещан Viber без
 * съобщение правеше неявили се (Пламен и Стоян, 04.11.2026 — и двамата без
 * потвърждение). Затова казваме единственото сигурно: клоузърът ще звънне да потвърди.
 */
function noEmailConfirmation(closer: { full_name: string } | null): string {
  const who = closer ? spokenName(closer.full_name) : "Ивайло";
  return `${who} ще ви звънне на този номер, за да потвърди часа.`;
}

/** Как Ели казва клоузъра: „Георги“, не „Джордж“ — така е в поканата и в сценария ѝ. */
function spokenName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  return first === "Джордж" ? "Георги" : first;
}

/** `ime+glas-359888123456@gmail.com` — часът без имейл пак влиза в календара. */
function noEmailAlias(phone: string): string {
  const base = (process.env.EMAIL_REPLY_TO || "emmgivailopetev38@gmail.com").trim().toLowerCase();
  const [user, domain] = base.split("@");
  const digits = phone.replace(/\D/g, "").slice(-12);
  return `${user.split("+")[0]}+glas-${digits}@${domain}`;
}

function slug(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "-").replace(/[^\p{L}\p{N}-]/gu, "").slice(0, 40);
}
