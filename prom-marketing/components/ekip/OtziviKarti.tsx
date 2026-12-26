"use client";
import { useState } from "react";
import { kopirai } from "./CopyPhone";
import { EK_EMPTY, ekBadge, type EkTone } from "./ui";
import {
  USLUGI,
  VAZRAZHENIA,
  VIDOVE,
  broyach,
  filtriraiKarti,
  tekstZaKopirane,
  topKarti,
  type KartaVid,
  type OtzivKarta,
  type Usluga,
  type Vazrazhenie,
  type VidFiltar,
} from "@/lib/site/otzivi-karti";
import { patKlip } from "@/lib/site/otzivi-sreshti";

/**
 * „⭐ Отзиви по възражение“ (27.12.2026) в „📚 Материали“: търговецът натиска това, което
 * човекът е казал, и копира готовия цитат за Viber (lib/site/otzivi-karti.ts).
 */

const BTN = "inline-flex min-h-11 items-center justify-center gap-1 border py-2 font-semibold leading-tight transition-colors";
const chip = (on: boolean) =>
  `${BTN} max-w-full rounded-full px-3 text-xs ${on ? "border-yellow-300/70 bg-yellow-500/20 text-yellow-50" : "border-white/15 text-[var(--color-text-secondary)]"}`;

const TON: Record<KartaVid, EkTone> = { klient: "emerald", akademia: "violet", reakcia: "neutral" };

function Karta({ k, kopirano, kopiraj }: { k: OtzivKarta; kopirano: boolean; kopiraj: () => void }) {
  return (
    <li className="min-w-0 rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 break-words text-base font-bold leading-snug">{k.zaglavie}</h3>
        <span className={ekBadge(TON[k.vid])}>{VIDOVE[k.vid]}</span>
      </div>
      <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">{k.kontekst}</p>
      <blockquote className="mt-2 break-words text-sm leading-relaxed">„{k.tekst}“</blockquote>
      <p className="mt-2 text-xs leading-snug text-[var(--color-text-secondary)]">
        <span className="font-semibold text-yellow-200">Кога: </span>
        {k.koga}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={kopiraj}
          aria-label={kopirano ? undefined : `Копирай отзива: ${k.zaglavie}`}
          className={`${BTN} flex-1 rounded-lg border-yellow-400/60 bg-yellow-500/15 px-3 text-sm text-yellow-50`}
        >
          {kopirano ? "Копирано ✓" : "📋 Копирай"}
        </button>
        {k.video && (
          <a href={patKlip(k.video)} target="_blank" rel="noreferrer" className={`${BTN} flex-1 rounded-lg border-white/20 px-3 text-sm`}>
            ▶ Виж клипа
          </a>
        )}
      </div>
    </li>
  );
}

export function OtziviKarti({ karti }: { karti: OtzivKarta[] }) {
  const [tarsi, setTarsi] = useState("");
  /** null = „Топ 10“ */
  const [vazrazhenie, setVazrazhenie] = useState<Vazrazhenie | null>(null);
  const [usluga, setUsluga] = useState<Usluga | null>(null);
  const [vid, setVid] = useState<VidFiltar | null>(null);
  const [kopirano, setKopirano] = useState<string | null>(null);

  async function kopiraj(k: OtzivKarta) {
    await kopirai(tekstZaKopirane(k));
    setKopirano(k.id);
    setTimeout(() => setKopirano((c) => (c === k.id ? null : c)), 2000);
  }

  const namereni = filtriraiKarti(karti, { vazrazhenie, usluga, vid, tarsi });
  // Търсенето минава през всички карти; „Топ 10“ се реже само когато не се търси.
  const vidimi = vazrazhenie || tarsi.trim() ? namereni : topKarti(namereni);

  const vazrazhenia = broyach(VAZRAZHENIA, karti.map((k) => k.vazrazhenie));
  const uslugi = broyach(USLUGI, karti.map((k) => k.usluga));
  const reakcii = karti.filter((k) => k.vid === "reakcia").length;
  const vidove: Array<{ kluch: VidFiltar; ime: string; broi: number }> = [
    { kluch: "klienti" as const, ime: "Клиент или курсист", broi: karti.length - reakcii },
    { kluch: "reakcii" as const, ime: "Реакция на среща", broi: reakcii },
  ].filter((v) => v.broi > 0);

  return (
    <div className="space-y-3">
      <label className="block text-xs text-[var(--color-text-secondary)]">
        Търси по дума
        <input
          type="search"
          value={tarsi}
          onChange={(e) => setTarsi(e.target.value)}
          placeholder="напр. поръчки, време, магазин"
          className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-base text-[var(--color-text-primary)] sm:text-sm"
        />
      </label>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Какво каза човекът">
        <button type="button" aria-pressed={vazrazhenie === null} onClick={() => setVazrazhenie(null)} className={chip(vazrazhenie === null)}>
          ⭐ Топ 10
        </button>
        {vazrazhenia.map((v) => (
          <button key={v.kluch} type="button" aria-pressed={vazrazhenie === v.kluch} onClick={() => setVazrazhenie(v.kluch)} className={chip(vazrazhenie === v.kluch)}>
            {v.ime} · {v.broi}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Услуга и кой говори">
        {uslugi.map((u) => (
          <button key={u.kluch} type="button" aria-pressed={usluga === u.kluch} onClick={() => setUsluga(usluga === u.kluch ? null : u.kluch)} className={chip(usluga === u.kluch)}>
            {u.ime} · {u.broi}
          </button>
        ))}
        {vidove.map((v) => (
          <button key={v.kluch} type="button" aria-pressed={vid === v.kluch} onClick={() => setVid(vid === v.kluch ? null : v.kluch)} className={chip(vid === v.kluch)}>
            {v.ime} · {v.broi}
          </button>
        ))}
      </div>

      {vidimi.length === 0 ? (
        <p className={EK_EMPTY}>Няма карта за това. Пробвай „Топ 10“.</p>
      ) : (
        <ul className="space-y-2">
          {vidimi.map((k) => (
            <Karta key={k.id} k={k} kopirano={kopirano === k.id} kopiraj={() => kopiraj(k)} />
          ))}
        </ul>
      )}
    </div>
  );
}
