"use client";
import { useMemo, useState } from "react";
import type { Grupa } from "@/lib/team/avtomatizacii-danni";
import { bezopasenLink, broiNeshta, filtrirai } from "@/lib/team/avtomatizacii-rules";

/** Търсачката и картите на „Какво автоматизираме“. Всичко е на телефона, без заявки към сървъра. */
export function AvtomatizaciiSpisak({ grupi }: { grupi: Grupa[] }) {
  const [duma, setDuma] = useState("");
  const vidimi = useMemo(() => filtrirai(grupi, duma), [grupi, duma]);
  const vsichko = broiNeshta(grupi);
  const namereni = broiNeshta(vidimi);

  return (
    <div className="space-y-5 text-base">
      <div className="space-y-1.5">
        <input
          type="search"
          value={duma}
          onChange={(e) => setDuma(e.target.value)}
          placeholder="Търси: зъболекар, обаждания, напомняне…"
          aria-label="Търси в автоматизациите"
          enterKeyHint="search"
          autoComplete="off"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-base text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent-cyan)]/60"
        />
        <p className="text-base text-[var(--color-text-tertiary)]" aria-live="polite">
          {duma.trim() ? `Намерени ${namereni} от ${vsichko}` : `${vsichko} автоматизации в ${grupi.length} групи`}
        </p>
      </div>

      {vidimi.length === 0 && (
        <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-base text-[var(--color-text-secondary)]">
          Няма такова. Пробвай с друга дума, например бранша на клиента.
        </p>
      )}

      {vidimi.map((g) => (
        <section key={g.zaglavie} className="space-y-3" aria-label={g.zaglavie}>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
              {g.emoji} {g.zaglavie} · {g.neshta.length}
            </h2>
            <p className="text-base text-[var(--color-text-secondary)]">{g.opisanie}</p>
          </div>
          <ul className="space-y-3">
            {g.neshta.map((a) => {
              const demo = bezopasenLink(a.demo);
              return (
                <li key={a.ime} className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{a.ime}</h3>
                    {a.nivo && (
                      <span className="rounded-full border border-violet-400/40 bg-violet-400/10 px-2.5 py-0.5 text-base font-semibold text-violet-200">
                        {a.nivo}
                      </span>
                    )}
                  </div>
                  <dl className="space-y-1.5 text-base">
                    <Red ime="👥 За кого" tekst={a.zaKogo} />
                    <Red ime="😣 Болката" tekst={a.bolka} />
                    <Red ime="⚙️ Какво прави" tekst={a.kakvoPravi} />
                    <Red ime="💡 Пример" tekst={a.primer} />
                    {a.dokazatelstvo && <Red ime="✅ Доказателство" tekst={a.dokazatelstvo} />}
                  </dl>
                  {demo && (
                    <a
                      href={demo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded-xl border border-[var(--color-accent-cyan)]/50 px-4 text-base font-semibold text-[var(--color-accent-cyan)]"
                    >
                      ▶️ Виж демото
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Red({ ime, tekst }: { ime: string; tekst: string }) {
  return (
    <div>
      <dt className="font-semibold text-[var(--color-text-tertiary)]">{ime}</dt>
      <dd className="text-[var(--color-text-primary)]">{tekst}</dd>
    </div>
  );
}
