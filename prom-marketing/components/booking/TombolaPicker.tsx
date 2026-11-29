"use client";
import { useState } from "react";

const fmtDay = (day: string) => {
  const d = new Date(`${day}T12:00:00Z`);
  const wd = d.toLocaleDateString("bg-BG", { weekday: "short", timeZone: "UTC" });
  return { wd, dm: `${day.slice(8, 10)}.${day.slice(5, 7)}` };
};

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("bg-BG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export interface TombolaDenProps {
  day: string;
  slots: string[];
}

/** Календарът на томболата: 3 дни следобед, 30-минутни часове с Ивайло. */
export function TombolaPicker({ days }: { days: TombolaDenProps[] }) {
  const [day, setDay] = useState<string | null>(days[0]?.day ?? null);
  const [slot, setSlot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<string | null>(null);

  if (done) {
    return (
      <div className="px-4 py-14 text-center md:px-10">
        <p className="text-5xl">🎟️</p>
        <h3 className="mt-4 font-display text-2xl font-bold">Записано!</h3>
        <p className="mt-3 text-[#a5b0c8]">
          Консултацията е <strong className="text-[#f5f7ff]">{done}</strong> (българско време), 30 минути, онлайн, с Ивайло.
        </p>
        <p className="mt-2 text-[#a5b0c8]">Поканата е на имейла ти. Линкът за разговора идва преди срещата.</p>
      </div>
    );
  }

  if (!days.length) {
    return <div className="px-4 py-14 text-center text-[#a5b0c8]">Часовете за тази седмица се изчерпаха. Пиши ни във Viber и ще намерим час.</div>;
  }

  const daySlots = (days.find((d) => d.day === day)?.slots ?? []).filter((s) => !taken.has(s));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot || busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/booking/tombola", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slot,
          name: String(f.get("name") ?? ""),
          email: String(f.get("email") ?? ""),
          phone: String(f.get("phone") ?? ""),
          website: String(f.get("website") ?? ""),
        }),
      });
      const j = (await res.json().catch(() => null)) as { ok: true; when: string } | { ok: false; error: string; code?: string } | null;
      if (j && j.ok) {
        setDone(j.when);
        return;
      }
      if (j && !j.ok && j.code === "taken") {
        setTaken((t) => new Set(t).add(slot));
        setSlot(null);
      }
      setError(j && !j.ok ? j.error : "Записът не мина. Опитай пак.");
    } catch {
      setError("Няма връзка. Опитай пак.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-2 py-4 md:px-6 md:py-6">
      <p className="mb-3 text-sm text-[#a5b0c8]">1 · Избери ден (само следобед)</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {days.map((d) => {
          const { wd, dm } = fmtDay(d.day);
          const on = d.day === day;
          return (
            <button
              key={d.day}
              type="button"
              onClick={() => {
                setDay(d.day);
                setSlot(null);
                setError(null);
              }}
              className={`flex min-w-[84px] shrink-0 flex-col items-center rounded-xl border px-4 py-3 transition ${
                on ? "border-amber-300 bg-amber-300 text-[#030308]" : "border-amber-500/25 text-[#f5f7ff] hover:border-amber-300/60"
              }`}
            >
              <span className="text-xs uppercase">{wd}</span>
              <span className="text-lg font-bold">{dm}</span>
            </button>
          );
        })}
      </div>

      {day ? (
        <>
          <p className="mb-3 mt-5 text-sm text-[#a5b0c8] first-letter:uppercase">2 · {longDay(day)} — избери час</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {daySlots.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSlot(s);
                  setError(null);
                }}
                className={`rounded-lg border px-3 py-3 text-base font-semibold transition ${
                  s === slot ? "border-amber-300 bg-amber-300 text-[#030308]" : "border-amber-500/25 text-amber-200 hover:border-amber-300"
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
        <form onSubmit={submit} className="mt-6 grid gap-3 rounded-xl border border-amber-500/20 bg-[#030308]/60 p-4 md:grid-cols-2">
          <p className="md:col-span-2 text-sm text-[#f5f7ff]">
            <strong>
              {longDay(slot.slice(0, 10))}, {slot.slice(11, 16)}
            </strong>{" "}
            · 30 минути · онлайн · с Ивайло
          </p>
          <input name="name" required minLength={2} placeholder="Име и фамилия *" autoComplete="name" className="rounded-lg border border-amber-500/25 bg-transparent px-3 py-3 text-[#f5f7ff] placeholder:text-[#5a6480]" />
          <input name="phone" type="tel" required minLength={6} placeholder="Телефон (от записването) *" autoComplete="tel" className="rounded-lg border border-amber-500/25 bg-transparent px-3 py-3 text-[#f5f7ff] placeholder:text-[#5a6480]" />
          <input name="email" type="email" required placeholder="Имейл *" autoComplete="email" className="md:col-span-2 rounded-lg border border-amber-500/25 bg-transparent px-3 py-3 text-[#f5f7ff] placeholder:text-[#5a6480]" />
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          {error ? <p className="md:col-span-2 text-sm text-red-300">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="md:col-span-2 rounded-full bg-amber-300 px-6 py-3.5 text-lg font-bold text-[#030308] transition hover:bg-amber-200 disabled:opacity-60"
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
