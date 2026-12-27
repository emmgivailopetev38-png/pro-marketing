"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import type { Otgovor } from "@/app/admin/(protected)/afiliati/actions";
import { mahni, otgovori, otmetni } from "@/app/admin/(protected)/afiliati/vaprosi-deistvia";
import { NAI_DALAG_VAPROS } from "@/lib/afiliat/pomoshtnik/tipove";

const FIELD = "w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent-cyan)]/60";

function Rezultat({ s }: { s: Otgovor | null }) {
  return s ? (
    <span role="status" className={`text-sm ${s.ok ? "text-emerald-300" : "text-rose-300"}`}>
      {s.tekst}
    </span>
  ) : null;
}

/**
 * Полето за отговор. onSubmit вместо action: React изчиства формата след action, а при грешка
 * написаният отговор трябва да си остане.
 * „Важи за всички“ показва и самия въпрос: той става видим за всеки, затова Ивайло го чисти тук.
 */
export function OtgovorForma({ id, tekst, otgovor = "", oshte = "", dopalnenie = false, liche = false }: { id: string; tekst: string; otgovor?: string; oshte?: string; dopalnenie?: boolean; liche?: boolean }) {
  const [s, act, chaka] = useActionState(otgovori, null);
  // Личен въпрос (пратен до Ивайло): отметката е изключена, за да не стигне личен отговор до всички.
  const [zaVsichki, setZaVsichki] = useState(dopalnenie || !liche);
  const [vapros, setVapros] = useState(tekst);
  const prati = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => act(fd));
  };
  return (
    <form onSubmit={prati} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <textarea name="otgovor" required rows={3} maxLength={4000} defaultValue={otgovor} placeholder="Твоят отговор" aria-label="Отговор" className={FIELD} />
      {dopalnenie ? (
        <input type="hidden" name="zaVsichki" value="on" />
      ) : (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="zaVsichki" checked={zaVsichki} onChange={(e) => setZaVsichki(e.target.checked)} className="mt-1" />
          <span>
            Важи за всички (помощникът го помни)
            <span className="block text-xs text-[var(--color-text-tertiary)]">
              {liche && !zaVsichki
                ? "Без отметка отговорът стига само до този човек. Сложи я, ако важи за всеки, който пита същото. За пари и за конкретен клиент не я слагай."
                : "Въпросът и отговорът стават видими за всички. Има ли име, фирма или сума на клиент, махни ги от въпроса."}
            </span>
          </span>
        </label>
      )}
      {zaVsichki ? (
        <label className="flex flex-col gap-1 text-sm">
          Въпросът, както ще го помни помощникът (без имена, фирми и суми на клиенти)
          <textarea name="tekst" required rows={2} maxLength={NAI_DALAG_VAPROS} value={vapros} onChange={(e) => setVapros(e.target.value)} className={FIELD} />
        </label>
      ) : null}
      <textarea name="oshte" rows={2} maxLength={2000} defaultValue={oshte} placeholder="Още начини да се зададе (по един на ред)" aria-label="Още начини да се зададе, по един на ред" className={FIELD} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={chaka} className="cc-btn disabled:opacity-50">
          {chaka ? "…" : "Запази отговора"}
        </button>
        <Rezultat s={s} />
      </div>
    </form>
  );
}

/** Един бутон: „Не е за отговор“ и „Махни“ (от списъка) или „Махни от базата“ (допълнение). */
export function MahniButon({ id, nadpis, otBazata = false }: { id: string; nadpis: string; otBazata?: boolean }) {
  const [s, act, chaka] = useActionState(otBazata ? mahni : otmetni, null);
  return (
    <form action={act} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={chaka} className="cc-btn disabled:opacity-50">
        {chaka ? "…" : nadpis}
      </button>
      <Rezultat s={s} />
    </form>
  );
}
