"use client";
import { useMemo, useState } from "react";
import { trackBookingSuccess } from "@/lib/cal/embed";
import type { PickerCloser } from "./CloserSlotPicker";

const fmtDay = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  const wd = d.toLocaleDateString("bg-BG", { weekday: "short", timeZone: "UTC" });
  return { wd, dm: `${day.slice(8, 10)}.${day.slice(5, 7)}` };
};

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Текстовете на „Вие“ (/razgovor) и на „ти“ (/booking). */
const TEXT = {
  vie: {
    done: "Записахте се!",
    invite: "Поканата с линка за срещата е на имейла ви — добавете я в календара си.",
    empty: "Свободните часове за тази седмица се изчерпаха. Пишете ни — ще намерим час.",
    taken: "Този час току-що беше зает. Изберете друг.",
    retry: "Записът не мина. Опитайте пак.",
    offline: "Няма връзка. Опитайте пак.",
    day: "1 · Изберете ден",
    hour: "изберете час",
    submit: "Запазете часа",
  },
  ti: {
    done: "Записан си!",
    invite: "Поканата с линка за срещата е на имейла ти — добави я в календара си.",
    empty: "Свободните часове за следващите дни се изчерпаха. Пиши ни — ще намерим час.",
    taken: "Този час току-що беше зает. Избери друг.",
    retry: "Записът не мина. Опитай пак.",
    offline: "Няма връзка. Опитай пак.",
    day: "1 · Избери ден",
    hour: "избери час",
    submit: "Запази часа",
  },
} as const;

/** Видът: тъмният е на /na-zhivo/razgovor, светлият (зелената гама) на /booking от 22.12.2026. */
const VID = {
  tamen: {
    gotovo: "px-4 py-14 text-center md:px-10",
    gotovoH: "mt-4 font-display text-2xl font-bold",
    mut: "text-[#a5b0c8]",
    ink: "text-[#f5f7ff]",
    link: "text-cyan-300 underline",
    prazno: "px-4 py-14 text-center text-[#a5b0c8]",
    obvivka: "px-2 py-4 md:px-6 md:py-6",
    stapka: "text-sm text-[#a5b0c8]",
    dni: "-mx-1 flex gap-2 overflow-x-auto px-1 pb-2",
    den: "flex min-w-[84px] shrink-0 flex-col items-center rounded-xl border px-4 py-3 transition",
    denOn: "border-cyan-300 bg-cyan-300 text-[#030308]",
    denOff: "border-cyan-500/20 text-[#f5f7ff] hover:border-cyan-300/60",
    denSed: "text-xs uppercase",
    denData: "text-lg font-bold",
    chas: "rounded-lg border px-3 py-3 text-base font-semibold transition",
    chasOn: "border-cyan-300 bg-cyan-300 text-[#030308]",
    chasOff: "border-cyan-500/25 text-cyan-200 hover:border-cyan-300",
    forma: "mt-6 grid gap-3 rounded-xl border border-cyan-500/15 bg-[#030308]/60 p-4 md:grid-cols-2",
    izbrano: "md:col-span-2 text-sm text-[#f5f7ff]",
    pole: "rounded-lg border border-cyan-500/20 bg-transparent px-3 py-3 text-[#f5f7ff] placeholder:text-[#5a6480]",
    greshka: "text-sm text-red-300",
    buton:
      "md:col-span-2 rounded-full bg-cyan-300 px-6 py-3.5 text-lg font-bold text-[#030308] transition hover:bg-cyan-200 disabled:opacity-60",
  },
  svetal: {
    gotovo: "px-4 py-14 text-center md:px-10",
    gotovoH: "mt-4 text-[26px] font-extrabold leading-tight text-[var(--pm-ink)]",
    mut: "text-[17px] text-[var(--pm-mut)]",
    ink: "text-[var(--pm-ink)]",
    link: "pm-link",
    prazno: "mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-5 py-12 text-center text-[19px] font-semibold leading-normal text-[var(--pm-ink)]",
    obvivka: "px-4 py-5 md:px-7 md:py-7",
    stapka: "text-[17px] font-bold text-[var(--pm-ink)]",
    dni: "-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-3 pt-1 md:flex-wrap md:overflow-visible",
    den: "flex min-h-[72px] min-w-[84px] shrink-0 flex-col items-center justify-center rounded-[10px] border-[1.5px] px-4 py-2.5 transition-colors",
    denOn: "border-[var(--pm-g)] bg-[var(--pm-g)] text-white",
    denOff: "border-[var(--pm-line)] bg-white text-[var(--pm-ink)] hover:border-[var(--pm-g)]",
    denSed: "text-[13px] font-semibold uppercase tracking-[0.06em]",
    denData: "text-[20px] font-extrabold leading-tight tabular-nums",
    chas: "min-h-[50px] rounded-[10px] border-[1.5px] px-2 py-2.5 text-[17px] font-bold tabular-nums transition-colors",
    chasOn: "border-[var(--pm-g)] bg-[var(--pm-g)] text-white",
    chasOff: "border-[var(--pm-line)] bg-white text-[var(--pm-g)] hover:border-[var(--pm-g)] hover:bg-[var(--pm-soft)]",
    forma: "mt-7 grid gap-3.5 rounded-[14px] border border-[var(--pm-line)] bg-[var(--pm-soft)] p-4 md:grid-cols-2 md:p-6",
    izbrano: "md:col-span-2 text-[16.5px] leading-normal text-[var(--pm-mut)] [&_strong]:text-[var(--pm-ink)] [&_strong]:first-letter:uppercase",
    pole: "w-full min-w-0",
    greshka: "text-[16px] font-semibold text-[var(--pm-red-d)]",
    buton: "pm-btn md:col-span-2 disabled:opacity-60",
  },
} as const;

/**
 * Единият календар на /razgovor (Стефчо, 29.11: „нека автоматично им избира
 * оператор, не те да си избират“ + „само за 72 ч напред“). Показва общите
 * свободни часове на всички консултанти; кой поема срещата, избира системата.
 *
 * /booking (04.12.2026, Ивайло): същият календар, но официално консултацията е
 * с `host` („Ивайло Петев“) — името на консултанта не се показва никъде;
 * отзад системата пак разпределя наполовина между клоузърите.
 */
export function RazgovorPicker({
  closers,
  host,
  ti = false,
  svetla = false,
  prazno,
}: {
  closers: PickerCloser[];
  /** Официалното име на консултацията. Без него — „с <консултанта> от екипа“. */
  host?: string;
  /** „ти“ вместо „Вие“ */
  ti?: boolean;
  /** светлият вид за страниците в зелената гама (PM_KLAS) */
  svetla?: boolean;
  /** какво стои под „часовете се изчерпаха“ (телефонът и имейлът на /booking) */
  prazno?: React.ReactNode;
}) {
  const t = ti ? TEXT.ti : TEXT.vie;
  const v = svetla ? VID.svetal : VID.tamen;
  // час → консултантите, при които е свободен
  const bySlot = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const c of closers) for (const s of c.slots) m.set(s, [...(m.get(s) ?? []), c.id]);
    return m;
  }, [closers]);

  const days = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of [...bySlot.keys()].sort()) {
      const d = s.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), s]);
    }
    return [...m.entries()];
  }, [bySlot]);

  const [day, setDay] = useState<string | null>(days[0]?.[0] ?? null);
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<{ when: string; who: string; meetUrl: string | null } | null>(null);

  if (done) {
    return (
      <div className={v.gotovo}>
        <p className="text-5xl">✅</p>
        <h3 className={v.gotovoH}>{t.done}</h3>
        <p className={`mt-3 ${v.mut}`}>
          Разговорът е <strong className={v.ink}>{done.when}</strong> (българско време), 60 минути, с {host ?? `${done.who} от екипа`}.
        </p>
        <p className={`mt-2 ${v.mut}`}>{t.invite}</p>
        {done.meetUrl ? (
          <p className="mt-4">
            <a href={done.meetUrl} target="_blank" rel="noopener noreferrer" className={v.link}>
              Линк за срещата (Google Meet)
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  if (!days.length) {
    return (
      <div className={v.prazno}>
        {t.empty}
        {prazno}
      </div>
    );
  }

  const daySlots = (days.find(([d]) => d === day)?.[1] ?? []).filter((s) => !taken.has(s));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot || busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      // Системата избира оператора: случаен от свободните за този час; при „зает“ опитва следващия.
      const ids = [...(bySlot.get(slot) ?? [])].filter((id) => closers.some((c) => c.id === id));
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      let lastError: string = t.retry;
      for (const closerId of ids) {
        const res = await fetch("/api/booking/kloozar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            closer_id: closerId,
            slot,
            name: String(f.get("name") ?? ""),
            email: String(f.get("email") ?? ""),
            phone: String(f.get("phone") ?? ""),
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
          // Кой води решава сървърът (балансът по седмицата) — името идва от отговора.
          setDone({ when: j.when, who: j.closer || closers.find((c) => c.id === closerId)?.name || "консултант", meetUrl: j.meetUrl });
          return;
        }
        if (j && !j.ok && j.code === "taken") {
          lastError = t.taken;
          continue;
        }
        lastError = j && !j.ok ? j.error : lastError;
        break;
      }
      setTaken((t) => new Set(t).add(slot));
      setSlot(null);
      setError(lastError);
    } catch {
      setError(t.offline);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={v.obvivka}>
      <p className={`mb-3 ${v.stapka}`}>{t.day}</p>
      <div className={v.dni}>
        {days.map(([d]) => {
          const { wd, dm } = fmtDay(d);
          const on = d === day;
          return (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDay(d);
                setSlot(null);
                setError(null);
              }}
              aria-pressed={on}
              className={`${v.den} ${on ? v.denOn : v.denOff}`}
            >
              <span className={v.denSed}>{wd}</span>
              <span className={v.denData}>{dm}</span>
            </button>
          );
        })}
      </div>

      {day ? (
        <>
          <p className={`mb-3 mt-5 ${v.stapka} first-letter:uppercase`}>2 · {longDay(day)} — {t.hour}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {daySlots.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSlot(s);
                  setError(null);
                }}
                aria-pressed={s === slot}
                className={`${v.chas} ${s === slot ? v.chasOn : v.chasOff}`}
              >
                {s.slice(11, 16)}
              </button>
            ))}
            {!daySlots.length ? <p className={`col-span-3 text-sm ${v.mut}`}>Няма свободни часове този ден.</p> : null}
          </div>
        </>
      ) : null}

      {slot ? (
        <form onSubmit={submit} className={v.forma}>
          <p className={v.izbrano}>
            <strong>
              {longDay(slot.slice(0, 10))}, {slot.slice(11, 16)}
            </strong>{" "}
            · 60 минути · {host ? `с ${host} · ` : ""}онлайн (Google Meet)
          </p>
          <input name="name" required minLength={2} placeholder="Име и фамилия *" aria-label="Име и фамилия" autoComplete="name" className={v.pole} />
          <input name="phone" type="tel" required minLength={6} placeholder="Телефон *" aria-label="Телефон" autoComplete="tel" className={v.pole} />
          <input name="email" type="email" required placeholder="Имейл *" aria-label="Имейл" autoComplete="email" className={`md:col-span-2 ${v.pole}`} />
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          {error ? <p role="alert" className={`md:col-span-2 ${v.greshka}`}>{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className={v.buton}
          >
            {busy ? "Записвам…" : t.submit}
          </button>
        </form>
      ) : error ? (
        <p role="alert" className={`mt-4 ${v.greshka}`}>{error}</p>
      ) : null}
    </div>
  );
}
