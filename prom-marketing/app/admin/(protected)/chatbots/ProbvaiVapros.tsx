"use client";
/* „Пробвай въпрос“: какво би отговорил чатът на сайта и защо. Смята се в браузъра със същия код като
   прозореца (reshiKazanoto), без мрежа: нищо не се записва и не се праща. */

import { useState } from "react";
import { reshiKazanoto } from "@/components/chatbot/chat-kazhi";
import { novRazgovor, type Razgovor } from "@/components/chatbot/chat-pamet";
import type { Buton } from "@/lib/chatbot/gotovi";
import { umen, type Obyasnenie } from "@/lib/chatbot/gotovi/umen";
import { segaVSofia } from "@/lib/chatbot/gotovi/umen/chas";
import { ObyasnenieNaOtgovora } from "./ObyasnenieNaOtgovora";

/** Колкото приема полето в самия чат. */
const NAI_DALAG_VAPROS = 1000;

interface Stapka {
  id: number;
  vapros: string;
  otgovor: string;
  obyasnenie: Obyasnenie;
  nomerSledOtkaz: boolean;
}

interface Proba {
  razgovor: Razgovor;
  /** Най-новата е първа. */
  stapki: Stapka[];
}

const nachalo = (): Proba => ({ razgovor: novRazgovor(), stapki: [] });

function sledvashta({ razgovor, stapki }: Proba, tekst: string, kam?: string): Proba {
  const sega = segaVSofia(new Date());
  const kazano = reshiKazanoto(razgovor, tekst, kam, { sega });
  const obyasnenie = umen.obyasni(kam ? { kam } : { tekst }, razgovor.sastoyanie, { sega, tiho: razgovor.otkazal === true });
  const stapka: Stapka = {
    id: (stapki[0]?.id ?? 0) + 1,
    vapros: tekst,
    otgovor: kazano.sledvasht.saobshteniya.at(-1)?.tekst ?? "",
    obyasnenie,
    nomerSledOtkaz: kazano.nomerSledOtkaz,
  };
  return { razgovor: kazano.sledvasht, stapki: [stapka, ...stapki] };
}

function kakvoPravi({ deistvie: d }: Buton): string {
  if (d?.vid === "zapisvane") return "отваря записването на час";
  if (d?.vid === "forma") return "отваря формата „Остави телефон“";
  return d?.vid === "vrazka" ? `отваря ${d.adres}` : "";
}

export function ProbvaiVapros() {
  const [proba, setProba] = useState(nachalo);
  const [pole, setPole] = useState("");
  const [posledna, ...predishni] = proba.stapki;

  const pitai = (surovo: string, kam?: string) => {
    const tekst = surovo.trim();
    if (tekst) setProba((p) => sledvashta(p, tekst, kam));
  };

  return (
    <section className="cc-panel p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-base font-semibold">Пробвай въпрос</h2>
        <button
          type="button"
          onClick={() => {
            setProba(nachalo());
            setPole("");
          }}
          className="cc-btn"
        >
          Нов разговор
        </button>
      </div>
      <p className="mb-3 text-sm text-[var(--color-text-secondary)]">
        Напиши въпрос и виж какво би отговорил чатът на сайта и защо. Помни предишните ти въпроси до „Нов разговор“. Нищо не се записва.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          pitai(pole);
          setPole("");
        }}
        className="flex flex-wrap gap-2"
      >
        <input
          aria-label="Въпрос към чата"
          value={pole}
          onChange={(e) => setPole(e.target.value)}
          maxLength={NAI_DALAG_VAPROS}
          placeholder="Например: колко струва гласов агент"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--color-border-default)] bg-[var(--color-bg-deep)]/40 px-3 py-2 text-sm text-[var(--color-text-primary)]"
        />
        <button type="submit" disabled={!pole.trim()} className="cc-btn cc-btn-primary disabled:opacity-50">
          Провери
        </button>
      </form>

      {posledna && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <div data-testid="otgovor" className="space-y-2 rounded-lg border border-[var(--color-border-default)] p-3">
            <p className="text-xs text-[var(--color-text-tertiary)]">Ти: {posledna.vapros}</p>
            <p className="whitespace-pre-line break-words text-sm">{posledna.otgovor}</p>
            <div role="group" aria-label="Бутоните под отговора" className="flex flex-wrap gap-2">
              {proba.razgovor.butoni.map((b, i) => (
                <ButonNaChata key={`${i}-${b.tekst}`} b={b} natisni={() => pitai(b.tekst, b.kam)} />
              ))}
            </div>
          </div>
          <ObyasnenieNaOtgovora o={posledna.obyasnenie} nomerSledOtkaz={posledna.nomerSledOtkaz} />
        </div>
      )}

      {predishni.length > 0 && (
        <div className="mt-4 space-y-2">
          <h3 className="text-xs text-[var(--color-text-tertiary)]">По-рано в разговора</h3>
          {predishni.map((s) => (
            <details key={s.id} className="rounded-lg border border-[var(--color-border-default)] px-3 py-2">
              <summary className="cursor-pointer break-words text-sm">{s.vapros}</summary>
              <p className="my-2 whitespace-pre-line break-words text-sm text-[var(--color-text-secondary)]">{s.otgovor}</p>
              <ObyasnenieNaOtgovora o={s.obyasnenie} nomerSledOtkaz={s.nomerSledOtkaz} />
            </details>
          ))}
        </div>
      )}
    </section>
  );
}

/** Бутон с ключ продължава пробата. Бутон с действие само казва какво прави. */
function ButonNaChata({ b, natisni }: { b: Buton; natisni: () => void }) {
  const klas = `inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-left text-sm ${
    b.glaven ? "border-[var(--color-accent-cyan)]" : "border-[var(--color-border-default)]"
  }`;
  if (b.deistvie) {
    return (
      <span className={klas}>
        {b.tekst}
        <span className="ml-1.5 text-xs text-[var(--color-text-tertiary)]">({kakvoPravi(b)})</span>
      </span>
    );
  }
  return (
    <button type="button" onClick={natisni} className={`${klas} transition hover:border-[var(--color-accent-cyan)]`}>
      {b.tekst}
    </button>
  );
}
