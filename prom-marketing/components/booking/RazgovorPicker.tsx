"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackBookingSuccess } from "@/lib/cal/embed";
import type { PickerCloser } from "./CloserSlotPicker";

/**
 * Единият календар на /razgovor (Стефчо, 29.11: „нека автоматично им избира
 * оператор, не те да си избират“ + „само за 72 ч напред“). Показва общите
 * свободни часове на всички консултанти; кой поема срещата, избира системата.
 * 01.12: зелената тема, бърз избор, стъпки една след друга, екран за успех с
 * линк за Google Calendar. Грешка „invalid“ оставя формата отворена; само
 * „taken“ (след опит при другия консултант) маха часа.
 * Стиловете са в app/na-zhivo/razgovor/razgovor.css (класове rz-*).
 */

/** Малкият етикет под всеки час — да се ориентира човекът в деня си. */
const HOUR_LABEL: Record<number, string> = {
  10: "🚀 силно начало на деня",
  11: "🎯 преди обед, с фокус",
  12: "🎯 в обедната пауза",
  13: "📈 ранен следобед",
  14: "📞 по средата на деня",
  15: "🧠 час на спокойствие",
  16: "📈 преди края на работата",
  17: "🚀 веднага след работа",
  18: "🌙 вечерен, на спокойствие",
  19: "🌙 след вечеря",
  20: "🌙 късен, тих час",
  21: "🌙 последният за деня",
};

const MEETING_MINUTES = 60;

const asDate = (day: string) => new Date(`${day}T12:00:00Z`);
const addDays = (day: string, n: number) => {
  const d = asDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** „ср“ */
const wdShort = (day: string) => asDate(day).toLocaleDateString("bg-BG", { weekday: "short", timeZone: "UTC" }).replace(".", "");
/** „сряда“ */
const wdLong = (day: string) => asDate(day).toLocaleDateString("bg-BG", { weekday: "long", timeZone: "UTC" });
/** „2.12“ */
const dm = (day: string) => `${Number(day.slice(8, 10))}.${Number(day.slice(5, 7))}`;
const hhmm = (slot: string) => slot.slice(11, 16);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** „утре (сряда), 12:00“ · „днес, 15:00“ · „четвъртък, 3.12, 12:00“ */
function nearestLabel(slot: string, today: string): string {
  const day = slot.slice(0, 10);
  if (day === today) return `днес, ${hhmm(slot)}`;
  if (day === addDays(today, 1)) return `утре (${wdLong(day)}), ${hhmm(slot)}`;
  return `${wdLong(day)}, ${dm(day)}, ${hhmm(slot)}`;
}

/** Етикетът на картата за деня: „Утре“ / „Днес“ / нищо. */
function relDay(day: string, today: string): string | null {
  if (day === today) return "Днес";
  if (day === addDays(today, 1)) return "Утре";
  return null;
}

function freeLabel(n: number): { text: string; low: boolean } {
  if (n === 1) return { text: "Остава 1 час!", low: true };
  if (n === 2) return { text: "Остават 2 часа", low: true };
  return { text: `${n} свободни часа`, low: false };
}

/** Google Calendar: часът е софийски, ctz казва това на календара. */
function googleCalendarUrl(slot: string, who: string, meetUrl: string | null): string {
  const start = `${slot.slice(0, 10).replace(/-/g, "")}T${slot.slice(11, 13)}0000`;
  const endH = Number(slot.slice(11, 13)) + MEETING_MINUTES / 60;
  // Часовете са 10–21, така че краят е в същия ден.
  const end = `${slot.slice(0, 10).replace(/-/g, "")}T${String(endH).padStart(2, "0")}0000`;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `Стратегическа консултация с ${who} от екипа на Ивайло Петев`,
    dates: `${start}/${end}`,
    ctz: "Europe/Sofia",
    details: meetUrl ? `Линк за срещата: ${meetUrl}` : "Ще ти се обадим в този час.",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const digits = (v: string) => v.replace(/\D/g, "").length;

type Done = { slot: string; who: string; phone: string; meetUrl: string | null };

export function RazgovorPicker({
  closers,
  todayKey,
  horizontDni = 3,
  prefillName = "",
  prefillEmail = "",
}: {
  closers: PickerCloser[];
  /** днешната дата в София („2026-12-01“) — от сървъра, за „Днес“/„Утре“ без разминаване при хидратация */
  todayKey: string;
  /** колко дни напред са отворени часовете (3 обичайно; 7/14, когато 3-те дни са запълнени) */
  horizontDni?: number;
  prefillName?: string;
  prefillEmail?: string;
}) {
  // час → консултантите, при които е свободен
  const bySlot = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const c of closers) for (const s of c.slots) m.set(s, [...(m.get(s) ?? []), c.id]);
    return m;
  }, [closers]);

  const emailOk = EMAIL_RE.test(prefillEmail);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState(prefillName);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(emailOk ? prefillEmail : "");
  const [showEmail, setShowEmail] = useState(!emailOk);
  const [busy, setBusy] = useState(false);
  /** грешка до формата (формата остава отворена) */
  const [formError, setFormError] = useState<string | null>(null);
  /** часът се зае — редът е над часовете */
  const [takenNote, setTakenNote] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  // накъде да скролне след следващото рендериране (ref, не state — без излишно рендериране)
  const scrollTo = useRef<"hours" | "confirm" | "top" | null>(null);

  const hoursRef = useRef<HTMLElement>(null);
  const confirmRef = useRef<HTMLElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const days = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of [...bySlot.keys()].sort()) {
      if (taken.has(s)) continue;
      const d = s.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), s]);
    }
    return [...m.entries()];
  }, [bySlot, taken]);

  const activeDay = day && days.some(([d]) => d === day) ? day : (days[0]?.[0] ?? null);
  const daySlots = days.find(([d]) => d === activeDay)?.[1] ?? [];
  const nearest = days[0]?.[1][0] ?? null;

  // ?ime= и ?email= вече са във формата — махаме ги от адреса, за да не тръгнат
  // с source_url (и към пикселите) като част от адреса на страницата.
  useEffect(() => {
    try {
      const u = new URL(window.location.href);
      if (!u.searchParams.has("ime") && !u.searchParams.has("email")) return;
      u.searchParams.delete("ime");
      u.searchParams.delete("email");
      window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    } catch {
      /* адресът остава какъвто е */
    }
  }, []);

  // Избор → меко скролване към следващата стъпка.
  useEffect(() => {
    const target = scrollTo.current;
    if (!target) return;
    scrollTo.current = null;
    const el = target === "hours" ? hoursRef.current : target === "confirm" ? confirmRef.current : topRef.current;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });

  if (done) {
    const d = done.slot.slice(0, 10);
    return (
      <div className="rz-done" ref={topRef}>
        <div className="rz-confetti" aria-hidden>
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 4.3 + 3) % 96}%`, animationDelay: `${(i % 7) * 0.09}s` }} />
          ))}
        </div>
        <svg className="rz-check" viewBox="0 0 52 52" aria-hidden>
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l7 7 15-16" />
        </svg>
        <h2 className="rz-done-h">
          Поздравления, кандидатурата ти е приета. {cap(wdLong(d))}, {dm(d)}, {hhmm(done.slot)} е твоят час.
        </h2>
        <p className="rz-badge">🏆 Направи крачката към своята промяна</p>
        <p className="rz-done-p">
          Какво следва: {done.who} ще ти се обади на <strong>{done.phone}</strong>. Нищо не подготвяй, ела с целите си.
        </p>
        <p className="rz-done-small">Пратихме ти покана и на имейла. Часът е по българско време.</p>
        <a className="nz-btn rz-btn" href={googleCalendarUrl(done.slot, done.who, done.meetUrl)} target="_blank" rel="noopener noreferrer">
          Добави в календара си
        </a>
        {done.meetUrl ? (
          <a className="rz-link" href={done.meetUrl} target="_blank" rel="noopener noreferrer">
            Линк за срещата (Google Meet)
          </a>
        ) : null}
      </div>
    );
  }

  if (!days.length) {
    return (
      <div className="rz-empty">
        <p>Няма свободни часове в момента. Виж пак утре, всеки ден отваряме нови.</p>
      </div>
    );
  }

  function pickDay(d: string) {
    setDay(d);
    setSlot(null);
    setFormError(null);
    setTakenNote(null);
    scrollTo.current = "hours";
  }

  function pickSlot(s: string) {
    setDay(s.slice(0, 10));
    setSlot(s);
    setFormError(null);
    setTakenNote(null);
    scrollTo.current = "confirm";
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot || busy) return;
    if (name.trim().length < 2) return setFormError("Напиши името си.");
    if (digits(phone) < 8) return setFormError("Провери телефона. Трябват поне 8 цифри.");
    if (!EMAIL_RE.test(email.trim())) {
      setShowEmail(true);
      return setFormError("Провери имейла.");
    }
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setFormError(null);
    try {
      // Системата избира оператора: случаен от свободните за този час; при „зает“ опитва следващия.
      const ids = [...(bySlot.get(slot) ?? [])].filter((id) => closers.some((c) => c.id === id));
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      for (const closerId of ids) {
        const res = await fetch("/api/booking/kloozar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            closer_id: closerId,
            slot,
            name,
            email,
            phone,
            website: String(f.get("website") ?? ""),
            source_url: window.location.href,
          }),
        });
        const j = (await res.json().catch(() => null)) as
          | { ok: true; bookingId: string; when: string; closer?: string; meetUrl: string | null }
          | { ok: false; error: string; code?: string }
          | null;
        if (j && j.ok) {
          try {
            trackBookingSuccess({ data: { uid: `crm_${j.bookingId}` } });
          } catch {
            /* аналитиката никога не чупи записването */
          }
          setDone({
            slot,
            who: j.closer || closers.find((c) => c.id === closerId)?.name || "Консултант",
            phone: phone.trim(),
            meetUrl: j.meetUrl,
          });
          scrollTo.current = "top";
          return;
        }
        if (j && !j.ok && j.code === "taken") continue;
        // Всяка друга грешка: формата остава отворена, стойностите — също.
        setFormError(j && !j.ok && j.error ? j.error : "Записът не мина. Опитай пак.");
        return;
      }
      // Часът е зает при всички консултанти → маха се, написаното остава.
      setTaken((t) => new Set(t).add(slot));
      setSlot(null);
      setTakenNote("Този час току-що се зае. Избери друг.");
      scrollTo.current = "hours";
    } catch {
      setFormError("Няма връзка. Опитай пак.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rz-picker">
      {nearest ? (
        <section className="rz-card rz-quick">
          <p className="rz-quick-t">
            ⚡ Най-близкият свободен час: <strong>{nearestLabel(nearest, todayKey)}</strong>
          </p>
          <button type="button" className="rz-quick-btn" onClick={() => pickSlot(nearest)}>
            Вземи го
          </button>
        </section>
      ) : null}

      <section className="rz-step">
        <h2 className="rz-step-h">1 · Избери ден</h2>
        <div className="rz-days">
          {days.map(([d, slots]) => {
            const on = d === activeDay;
            const rel = relDay(d, todayKey);
            const free = freeLabel(slots.length);
            return (
              <button key={d} type="button" aria-pressed={on} className={`rz-day${on ? " is-on" : ""}`} onClick={() => pickDay(d)}>
                {on ? (
                  <span className="rz-tick" aria-hidden>
                    ✓
                  </span>
                ) : null}
                <span className="rz-day-t">
                  {rel ? `${rel} · ` : ""}
                  {wdShort(d)} {dm(d)}
                </span>
                <span className={`rz-day-n${free.low ? " is-low" : ""}`}>{free.text}</span>
              </button>
            );
          })}
        </div>
        <p className="rz-note">{horizontDni === 3 ? "Отваряме часове само 3 дни напред." : "Часовете се запълват бързо. Вземи си своя."}</p>
      </section>

      {activeDay ? (
        <section className="rz-step" ref={hoursRef}>
          <h2 className="rz-step-h">2 · Избери час за {wdLong(activeDay)}, {dm(activeDay)}</h2>
          <p className="rz-brava">🔥 Избери часа, в който започва твоята промяна.</p>
          {takenNote ? (
            <p className="rz-warn" role="status">
              {takenNote}
            </p>
          ) : null}
          <div className="rz-hours">
            {daySlots.map((s) => {
              const on = s === slot;
              // 2 консултанти = 2 места на час; остане ли 1, казваме го (истинска бройка).
              const posledno = (bySlot.get(s)?.length ?? 1) === 1;
              return (
                <button key={s} type="button" aria-pressed={on} className={`rz-hour${on ? " is-on" : ""}`} onClick={() => pickSlot(s)}>
                  <span className="rz-hour-t">{hhmm(s)}</span>
                  <span className={`rz-hour-l${posledno ? " is-last" : ""}`}>{posledno ? "🔥 последното място за този час" : (HOUR_LABEL[Number(s.slice(11, 13))] ?? "")}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {slot ? (
        <section className="rz-step rz-reveal" ref={confirmRef}>
          <h2 className="rz-step-h">3 · Кандидатствай</h2>
          <form onSubmit={submit} className="rz-card rz-form" noValidate>
            <p className="rz-brava">⭐ Силен избор. На прав път си, остават 2 полета.</p>
            <p className="rz-when">
              Ще ти се обадим на този номер в {wdLong(slot.slice(0, 10))}, {dm(slot.slice(0, 10))}, {hhmm(slot)}.
            </p>
            <p className="rz-when-s">Консултацията е до 60 минути, по българско време.</p>
            <label className="rz-field">
              <span>Име</span>
              <input name="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} autoComplete="name" placeholder="Име и фамилия" />
            </label>
            <label className="rz-field">
              <span>Телефон</span>
              <input name="phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={40} autoComplete="tel" placeholder="08X XXX XXXX" />
            </label>
            {showEmail ? (
              <label className="rz-field">
                <span>Имейл (за поканата)</span>
                <input name="email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} autoComplete="email" placeholder="ime@primer.bg" />
              </label>
            ) : (
              <p className="rz-email">
                Поканата идва на <strong>{email}</strong>.{" "}
                <button type="button" className="rz-linkbtn" onClick={() => setShowEmail(true)}>
                  Смени
                </button>
              </p>
            )}
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            {formError ? (
              <p className="rz-err" role="alert">
                {formError}
              </p>
            ) : null}
            <button type="submit" disabled={busy} className="nz-btn rz-btn">
              {busy ? "Изпращам…" : `Кандидатствай за ${wdLong(slot.slice(0, 10))} · ${hhmm(slot)} ✓`}
            </button>
            <p className="rz-trust">Консултацията е безплатна и без ангажимент. Изникне ли ти нещо, пишеш ни и местим часа.</p>
          </form>
        </section>
      ) : null}
    </div>
  );
}
