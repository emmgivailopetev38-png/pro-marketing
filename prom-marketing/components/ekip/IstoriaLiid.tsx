"use client";
import { useState, useTransition } from "react";
import { zarediIstoriaNaLiid } from "@/app/ekip/liidove/actions";
import { istoriaNadpis, type IstoriaRed } from "@/lib/team/liidove-istoria-rules";
import { PokazhiVsichko } from "@/components/ekip/PokazhiVsichko";

/**
 * „история · N“ на реда в „Всички лийдове“. До 15.12.2026 историята на всеки ред
 * идваше със страницата (850 KB HTML); сега се чете чак при първото отваряне.
 */
export function IstoriaLiid({ contactId, broi, sRazkaz }: { contactId: string; broi: number; sRazkaz: number }) {
  const [redove, setRedove] = useState<IstoriaRed[] | null>(null);
  const [greshka, setGreshka] = useState<string | null>(null);
  const [zarezhda, start] = useTransition();

  const zaredi = () => {
    if (redove || zarezhda) return;
    setGreshka(null);
    start(async () => {
      try {
        const r = await zarediIstoriaNaLiid(contactId);
        if (r.ok) setRedove(r.redove);
        else setGreshka(r.error);
      } catch {
        setGreshka("Историята не се зареди. Опитай пак.");
      }
    });
  };

  return (
    <details
      className="w-full text-[11px] text-[var(--color-text-secondary)]"
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open) zaredi();
      }}
    >
      <summary className="cursor-pointer text-[var(--color-text-tertiary)]">{istoriaNadpis(broi, sRazkaz)}</summary>
      {zarezhda && <p className="mt-1 text-[var(--color-text-tertiary)]">Зареждам…</p>}
      {greshka && (
        <p className="mt-1 text-rose-300">
          {greshka}{" "}
          <button type="button" onClick={zaredi} className="underline">
            Опитай пак
          </button>
        </p>
      )}
      {redove && (
        <ul className="mt-1 space-y-1">
          {redove.length === 0 && <li className="text-[var(--color-text-tertiary)]">Няма записи.</li>}
          {redove.map((h, i) => (
            <li key={`${h.koga}-${i}`}>
              <span className="text-[var(--color-text-tertiary)]">
                {h.koga}
                {h.by ? ` · ${h.by}` : ""} ·{" "}
              </span>
              {h.title}
              {h.story && (
                <div className="mt-0.5 rounded-md border border-sky-400/25 bg-sky-400/[0.06] px-2 py-1 text-[var(--color-text-primary)]">
                  <PokazhiVsichko prefix="📝 " text={h.story} lines={3} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
