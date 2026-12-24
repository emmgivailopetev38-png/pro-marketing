"use client";

/* Калкулаторът на /targovci: колко сделки на месец → колко печели търговецът.
   Сметката е в lib/site/targovci.ts (smetka), тук е само екранът. */

import { useState } from "react";
import { MIN_CENA, PODDRAZHKA_MESECHNO, PRIMER, TAKSA_MARKETING, USLUGI, evro, komisiona, smetka, type Izbor } from "@/lib/site/targovci";

const MESECI = 6;

export function Kalkulator() {
  const [izbor, setIzbor] = useState<Izbor>(PRIMER);
  const r = smetka(izbor, MESECI);
  const promeni = (id: string, d: number) =>
    setIzbor((s) => ({ ...s, [id]: Math.min(20, Math.max(0, (s[id] ?? 0) + d)) }));

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="v2-card flex flex-col gap-2">
        <p className="pb-izt">Сделки на месец · пример, сложи своите</p>
        {USLUGI.map((u) => {
          const n = izbor[u.id] ?? 0;
          const zaEdna = [u.cena ? `${u.ot ? "от " : ""}${evro(komisiona(u.cena))}` : null, u.mesechno ? `${evro(komisiona(u.mesechno)).replace(" ", "\u00a0")}/мес` : null]
            .filter(Boolean)
            .join(" + ");
          return (
            <div key={u.id} className="flex flex-1 items-center justify-between gap-4 border-b border-[var(--v2-line)] py-4 last:border-b-0">
              <div className="min-w-0">
                <p className="text-[17px] font-semibold leading-snug text-[var(--v2-ink)]">{u.ime}</p>
                <p className="mt-1 text-[14.5px] leading-snug text-[var(--v2-cyan-2)]">
                  твоите {zaEdna}
                  {u.primer ? " · по оферта" : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  aria-label={`По-малко: ${u.ime}`}
                  onClick={() => promeni(u.id, -1)}
                  className="h-11 w-11 rounded-full border border-[var(--v2-line)] bg-[var(--v2-glass-2)] text-xl font-semibold text-[var(--v2-cyan)] transition-colors hover:border-[var(--v2-cyan)]"
                >
                  −
                </button>
                <span className="w-7 text-center text-xl font-bold tabular-nums text-[var(--v2-ink)]" aria-live="polite">
                  {n}
                </span>
                <button
                  type="button"
                  aria-label={`Повече: ${u.ime}`}
                  onClick={() => promeni(u.id, 1)}
                  className="h-11 w-11 rounded-full border border-[var(--v2-line)] bg-[var(--v2-glass-2)] text-xl font-semibold text-[var(--v2-cyan)] transition-colors hover:border-[var(--v2-cyan)]"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pm-tamno flex flex-col justify-center gap-5 rounded-2xl p-6 sm:p-8">
        <div>
          <p className="mb-1.5 text-[16px] leading-snug text-[var(--v2-muted)]">Еднократно, всеки месец с това темпо</p>
          <p className="pb-chislo e-xl tabular-nums">{evro(r.ednokratno)}</p>
        </div>
        <div>
          <p className="mb-1.5 text-[16px] leading-snug text-[var(--v2-muted)]">От месечното, трупа се с всеки нов клиент</p>
          <p className="pb-chislo e-m tabular-nums">
            + {evro(r.mesechnoNaMesec)} <span className="text-base font-semibold tracking-normal text-[var(--v2-muted)]">всеки месец</span>
          </p>
        </div>
        <div className="border-t border-[var(--v2-line)] pt-4">
          <p className="mb-1.5 text-[16px] leading-snug text-[var(--v2-muted)]">Към {MESECI}-ия месец получаваш</p>
          <p className="pb-chislo e-l tabular-nums">
            {evro(r.prezMesec)} <span className="text-base font-semibold tracking-normal text-[var(--v2-muted)]">на месец</span>
          </p>
        </div>
        <p className="text-[14px] leading-relaxed text-[var(--v2-faint)]">
          Това е сметка по най-ниската цена ({evro(MIN_CENA)} без ДДС), без обещание за сделки. Смятаме 10 % от цената и 10 % от месечното: поддръжка {evro(PODDRAZHKA_MESECHNO)} или такса за маркетинга {evro(TAKSA_MARKETING)}. Месечното е сметнато от третия месец на всеки клиент, след двата месеца изработка. От 5-ата сделка ставаш на 12 % от цената, тук не е включено. По-високата цена носи повече.
        </p>
      </div>
    </div>
  );
}
