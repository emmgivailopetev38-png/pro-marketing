"use client";
import { useMemo, useState } from "react";
import { trackBookingSuccess } from "@/lib/cal/embed";

export interface PickerCloser {
  id: string;
  name: string;
  slots: string[];
}

const fmtDay = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  const wd = d.toLocaleDateString("bg-BG", { weekday: "short", timeZone: "UTC" });
  return { wd, dm: `${day.slice(8, 10)}.${day.slice(5, 7)}` };
};

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/**
 * Календарът на клоузъра извън Cal.com (часовете са от графика му в CRM-а).
 * Изглежда и се държи като Cal.com: ден → час → име, имейл, телефон → готово.
 */
export function CloserSlotPicker({ closer, onBooked }: { closer: PickerCloser; onBooked?: (slot: string) => void }) {
  const days = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of closer.slots) {
      const d = s.slice(0, 10);
      m.set(d, [...(m.get(d) ?? []), s]);
    }
    return [...m.entries()];
  }, [closer.slots]);

  const [day, setDay] = useState<string | null>(days[0]?.[0] ?? null);
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<{ when: string; meetUrl: string | null } | null>(null);

  if (done) {
    return (
      <div className="px-4 py-14 text-center md:px-10">
        <p className="text-5xl">✅</p>
        <h3 className="mt-4 font-display text-2xl font-bold">Записан си!</h3>
        <p className="mt-3 text-[#a5b0c8]">
          Срещата е <strong className="text-[#f5f7ff]">{done.when}</strong> (българско време), 60 минути, с {closer.name}.
        </p>
        <p className="mt-2 text-[#a5b0c8]">Поканата с линка за срещата е на имейла ти — добави я в календара си.</p>
        {done.meetUrl ? (
          <p className="mt-4">
            <a href={done.meetUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline">
              Линк за срещата (Google Meet)
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  if (!days.length) {
    return (
      <div className="px-4 py-14 text-center text-[#a5b0c8]">
        При {closer.name} няма свободни часове през следващите две седмици. Виж другия календар или звънни.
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
      const res = await fetch("/api/booking/kloozar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          closer_id: closer.id,
          slot,
          name: String(f.get("name") ?? ""),
          email: String(f.get("email") ?? ""),
          phone: String(f.get("phone") ?? ""),
          business: String(f.get("business") ?? "") || null,
          website: String(f.get("website") ?? ""),
          source_url: window.location.href,
        }),
      });
      const j = (await res.json().catch(() => null)) as
        | { ok: true; bookingId: string; when: string; meetUrl: string | null }
        | { ok: false; error: string; code?: string }
        | null;
      if (!j || !j.ok) {
        if (j && "code" in j && j.code === "taken") {
          setTaken((t) => new Set(t).add(slot));
          setSlot(null);
        }
        setError(j && !j.ok ? j.error : "Записът не мина. Опитай пак.");
        return;
      }
      // Същите събития като при Cal.com; id-тата съвпадат със сървърните (CAPI) → Meta ги слива.
      try {
        trackBookingSuccess({ data: { uid: `crm_${j.bookingId}` } });
      } catch {
        /* аналитиката никога не чупи записването */
      }
      onBooked?.(slot);
      setDone({ when: j.when, meetUrl: j.meetUrl });
    } catch {
      setError("Няма връзка. Опитай пак.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-2 py-4 md:px-6 md:py-6">
      <p className="mb-3 text-sm text-[#a5b0c8]">Избери ден</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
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
              className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-sm transition ${
                on ? "border-cyan-300 bg-cyan-300 text-[#030308]" : "border-cyan-500/20 text-[#f5f7ff] hover:border-cyan-300/60"
              }`}
            >
              <span className="text-xs uppercase">{wd}</span>
              <span className="font-bold">{dm}</span>
            </button>
          );
        })}
      </div>

      {day ? (
        <>
          <p className="mb-3 mt-5 text-sm text-[#a5b0c8] first-letter:uppercase">{longDay(day)} · свободни часове</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {daySlots.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSlot(s);
                  setError(null);
                }}
                className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                  s === slot ? "border-cyan-300 bg-cyan-300 text-[#030308]" : "border-cyan-500/25 text-cyan-200 hover:border-cyan-300"
                }`}
              >
                {s.slice(11, 16)}
              </button>
            ))}
            {!daySlots.length ? <p className="col-span-3 text-sm text-[#a5b0c8]">Няма свободни часове този ден.</p> : null}
          </div>
        </>
      ) : null}

      {slot ? (
        <form onSubmit={submit} className="mt-6 grid gap-3 rounded-xl border border-cyan-500/15 bg-[#030308]/60 p-4 md:grid-cols-2">
          <p className="md:col-span-2 text-sm text-[#f5f7ff]">
            <strong>{longDay(slot.slice(0, 10))}, {slot.slice(11, 16)}</strong> · 60 мин · с {closer.name} · Google Meet
          </p>
          <input name="name" required minLength={2} placeholder="Име и фамилия *" autoComplete="name" className="rounded-lg border border-cyan-500/20 bg-transparent px-3 py-2.5 text-[#f5f7ff] placeholder:text-[#5a6480]" />
          <input name="email" type="email" required placeholder="Имейл *" autoComplete="email" className="rounded-lg border border-cyan-500/20 bg-transparent px-3 py-2.5 text-[#f5f7ff] placeholder:text-[#5a6480]" />
          <input name="phone" type="tel" required minLength={6} placeholder="Телефон *" autoComplete="tel" className="rounded-lg border border-cyan-500/20 bg-transparent px-3 py-2.5 text-[#f5f7ff] placeholder:text-[#5a6480]" />
          <input name="business" placeholder="С какво се занимаваш (по желание)" className="rounded-lg border border-cyan-500/20 bg-transparent px-3 py-2.5 text-[#f5f7ff] placeholder:text-[#5a6480]" />
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          {error ? <p className="md:col-span-2 text-sm text-red-300">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="md:col-span-2 rounded-full bg-cyan-300 px-6 py-3 text-base font-bold text-[#030308] transition hover:bg-cyan-200 disabled:opacity-60"
          >
            {busy ? "Записвам…" : "Запази часа"}
          </button>
        </form>
      ) : error ? (
        <p className="mt-4 text-sm text-red-300">{error}</p>
      ) : null}
    </div>
  );
}
