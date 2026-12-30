"use client";

import { useActionState } from "react";
import { dobaviChovek } from "@/app/afiliat/actions";
import { pokanaTekst } from "@/lib/afiliat/ekip-tekstove";
import { Izprati, Pole, Rezultat } from "./poleta";
import { SpodeliTekst } from "./Spodeli";

/** „➕ Добави човек“: след записа показва съобщението за точно този човек. */
export function EkipDobavi({ kod }: { kod: string | null }) {
  const [s, act] = useActionState(dobaviChovek, null);
  const p = s?.greshka ? (s.poleta ?? {}) : {};
  const pokanen = s?.ok ? s.poleta?.pokanen : undefined;
  return (
    <div className="max-w-[560px]">
      <form action={act} className="flex flex-col gap-4">
        <Pole ime="ime" etiket="Име" required defaultValue={p.ime} maxLength={120} autoComplete="off" />
        <Pole ime="telefon" etiket="Телефонът му" required type="tel" inputMode="tel" defaultValue={p.telefon} placeholder="0888 123 456" autoComplete="off" pomosht="Щом се регистрира с този телефон, влиза в екипа ти и без линка." />
        <Rezultat s={s} />
        <Izprati>➕ Добави човек</Izprati>
      </form>
      {pokanen && kod ? <EkipSaobshtenie tekst={pokanaTekst(kod, pokanen)} /> : null}
    </div>
  );
}

/** Готовото съобщение за покана с бутоните за пращане. */
export function EkipSaobshtenie({ tekst }: { tekst: string }) {
  return (
    <div className="mt-4">
      <p className="whitespace-pre-line break-words rounded-xl border border-[var(--v2-line)] bg-white px-4 py-3 text-[15px] leading-relaxed text-[var(--v2-ink)]">{tekst}</p>
      <SpodeliTekst tekst={tekst} />
    </div>
  );
}
