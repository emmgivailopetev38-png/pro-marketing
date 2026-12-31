"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { premestiKlouzarAction } from "@/app/ekip/kalendar/actions";
import { parvoIme } from "@/lib/team/premesti-klouzar-rules";

/**
 * „🔁 При <клоузър>“ на предстояща среща (31.12.2026, Ивайло: „да могат да се местят срещи
 * от единия клоузър на другия“): същият час, друг я води, в неговата Meet стая. Едно
 * потвърждение — поканите и новият линк към човека тръгват сами.
 */
export function MeetingCloserMove({ bookingId, name, drugi }: { bookingId: string; name: string; drugi: Array<{ id: string; name: string }> }) {
  const router = useRouter();
  const [cel, setCel] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  if (!drugi.length) return null;
  if (done) {
    return <p className="mt-2 w-full rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">✅ {done}</p>;
  }
  if (!cel) {
    return (
      <>
        {drugi.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setError(null);
              setCel(c);
            }}
            className="rounded-md border border-violet-400/50 px-2.5 py-1 text-xs font-semibold text-violet-200 hover:border-violet-300"
          >
            🔁 При {parvoIme(c.name)}
          </button>
        ))}
      </>
    );
  }

  const ime = parvoIme(cel.name);
  function save() {
    if (!cel) return;
    setError(null);
    startSave(async () => {
      const r = await premestiKlouzarAction(bookingId, cel.id);
      if (r.ok) {
        setDone(r.message ?? "Срещата е преместена.");
        router.refresh();
      } else setError(r.error ?? "Не се премести.");
    });
  }
  return (
    <div className="mt-2 w-full rounded-xl border border-violet-400/30 bg-violet-500/[0.06] p-3 text-xs sm:max-w-lg">
      <p className="font-semibold text-violet-100">
        🔁 Срещата с {name} да мине при {ime}?
      </p>
      <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">
        Часът остава същият. {ime} я получава в календара си, а срещата минава в неговия Meet линк — човек с имейл получава новия линк сам.
      </p>
      {error && <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-200">{error}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="min-h-9 rounded-lg border border-violet-400/60 bg-violet-500/20 px-3 py-1.5 font-semibold text-violet-50 hover:bg-violet-500/30 disabled:opacity-60"
        >
          {saving ? "Местя…" : `✅ Да, при ${ime}`}
        </button>
        <button
          type="button"
          onClick={() => {
            setCel(null);
            setError(null);
          }}
          disabled={saving}
          className="min-h-9 rounded-lg border border-white/15 px-3 py-1.5 text-[var(--color-text-secondary)]"
        >
          Откажи
        </button>
      </div>
    </div>
  );
}
