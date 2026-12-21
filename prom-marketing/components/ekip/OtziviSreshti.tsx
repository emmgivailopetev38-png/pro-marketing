"use client";
import { useState } from "react";
import { kopirai } from "./CopyPhone";
import {
  VID_LABEL,
  adresGrupa,
  adresKlip,
  adresVsichki,
  kuka,
  patKlip,
  patKorica,
  patSvali,
  poGrupi,
  saobshtenieGrupa,
  saobshtenieKlip,
  saobshtenieVsichki,
  samoOtzivi,
  vreme,
  type SreshtiKlip,
} from "@/lib/site/otzivi-sreshti";

/**
 * „🎬 Отзиви от срещите · без име и лице“ (15.12.2026) в „📚 Материали“: всеки от екипа
 * праща на човека един клип, една група или всичките наведнъж, с линк или с линк +
 * готово съобщение (lib/site/otzivi-sreshti.ts). Копирането е като в „🔥 Затоплящи“.
 */

type Klip = SreshtiKlip & { leko: boolean };

const BTN = "inline-flex min-h-11 items-center justify-center gap-1 border py-2 font-semibold leading-tight transition-colors";
const MALAK = `${BTN} rounded-lg border-white/20 px-2 text-xs text-[var(--color-text-primary)]`;
const SILEN = `${BTN} rounded-lg border-rose-400/60 bg-rose-500/15 px-2 text-xs text-rose-50`;

type Kopiraj = (id: string, tekst: string) => void;

function Red({ k, pref, kopiraj, etiket }: { k: Klip; pref: string; kopiraj: Kopiraj; etiket: (id: string, tekst: string) => string }) {
  return (
    <li className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={patKorica(k.id)} alt="" width={54} height={96} loading="lazy" decoding="async" className="h-24 w-[54px] shrink-0 rounded-md border border-white/10 object-cover" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-[var(--color-text-tertiary)]">
          {VID_LABEL[k.vid]} · {vreme(k.sek)} · {k.etiket}
        </p>
        <p className="mt-0.5 text-sm font-semibold leading-snug">„{kuka(k)}“</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          <a href={patKlip(k.id)} target="_blank" rel="noreferrer" className={MALAK}>
            ▶ Гледай
          </a>
          <button type="button" onClick={() => kopiraj(`${pref}${k.id}:l`, adresKlip(k.id))} className={MALAK} aria-label={`Копирай линка: ${kuka(k)}`}>
            {etiket(`${pref}${k.id}:l`, "📋 Линк")}
          </button>
          <button type="button" onClick={() => kopiraj(`${pref}${k.id}:s`, saobshtenieKlip(k))} className={SILEN} aria-label={`Копирай линка със съобщение: ${kuka(k)}`}>
            {etiket(`${pref}${k.id}:s`, "📋 Линк + съобщение")}
          </button>
          <a href={patSvali(k.id, k.leko)} className={MALAK} title="Лекият файл, за пращане във Viber">
            ⬇ Свали
          </a>
        </div>
      </div>
    </li>
  );
}

export function OtziviSreshti({ klipove }: { klipove: Klip[] }) {
  const [kopirano, setKopirano] = useState<string | null>(null);

  async function kopiraj(id: string, tekst: string) {
    await kopirai(tekst);
    setKopirano(id);
    setTimeout(() => setKopirano((c) => (c === id ? null : c)), 1800);
  }
  const etiket = (id: string, tekst: string) => (kopirano === id ? "✓ Копирано" : tekst);

  if (klipove.length === 0) {
    return <p className="text-xs text-[var(--color-text-secondary)]">Клиповете още се качват. Щом са в системата, излизат тук.</p>;
  }

  const grupi = poGrupi(klipove);
  const otzivi = samoOtzivi(klipove);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => kopiraj("all:l", adresVsichki())} className={`${BTN} rounded-lg border-white/25 px-3 text-sm`}>
          {etiket("all:l", `📋 Копирай линка за всички ${klipove.length}`)}
        </button>
        <button type="button" onClick={() => kopiraj("all:s", saobshtenieVsichki(klipove.length))} className={`${SILEN} px-3 text-sm`}>
          {etiket("all:s", "📋 Линк + съобщение")}
        </button>
      </div>

      {otzivi.length > 0 && (
        <details open className="rounded-xl border border-rose-400/25 bg-rose-500/[0.04] px-3 py-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">⭐ Дългите отзиви · {otzivi.length}</summary>
          <ul className="mt-2 space-y-2 pb-1">
            {otzivi.map((k) => (
              <Red key={k.id} k={k} pref="o:" kopiraj={kopiraj} etiket={etiket} />
            ))}
          </ul>
        </details>
      )}

      {grupi.map(({ grupa, klipove: kl }) => (
        <details key={grupa.kluch} className="rounded-xl border border-white/10 px-3 py-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">
            {grupa.ime} · {kl.length}
          </summary>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => kopiraj(`g:${grupa.kluch}:l`, adresGrupa(grupa.kluch))} className={MALAK}>
              {etiket(`g:${grupa.kluch}:l`, "📋 Линк за групата")}
            </button>
            <button type="button" onClick={() => kopiraj(`g:${grupa.kluch}:s`, saobshtenieGrupa(grupa, kl.length))} className={SILEN}>
              {etiket(`g:${grupa.kluch}:s`, "📋 Линк + съобщение")}
            </button>
          </div>
          <ul className="mt-2 space-y-2 pb-1">
            {kl.map((k) => (
              <Red key={k.id} k={k} pref="g:" kopiraj={kopiraj} etiket={etiket} />
            ))}
          </ul>
        </details>
      ))}

      <p className="text-[11px] leading-snug text-[var(--color-text-tertiary)]">
        📋 Линк + съобщение копира 2 изречения на „ти“, линка на отделен ред и „🌐 promarketing.pw“. Погледни го във Viber, преди да пратиш. ⬇ Свали е лекият файл, за пращане като видео.
      </p>
    </div>
  );
}
