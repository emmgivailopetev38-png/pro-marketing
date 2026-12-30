"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { dvizhenie, korekcia, novaParola, prevklyuchi, priznai, type Otgovor } from "@/app/admin/(protected)/afiliati/actions";
import { resheniePokana, zapishiNadreden, zapishiProcentEkip } from "@/app/admin/(protected)/afiliati/ekip-deistvia";

const FIELD = "rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent-cyan)]/60";

type Deystvie = (s: Otgovor | null, fd: FormData) => Promise<Otgovor>;

function Buton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="cc-btn disabled:opacity-50">
      {pending ? "…" : children}
    </button>
  );
}

function Forma({ deystvie, id, children }: { deystvie: Deystvie; id: string; children: React.ReactNode }) {
  const [s, act] = useActionState(deystvie, null);
  return (
    <form action={act} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {children}
      {s ? <span className={`select-all text-sm ${s.ok ? "text-emerald-300" : "text-rose-300"}`}>{s.tekst}</span> : null}
    </form>
  );
}

export function Priznai({ id }: { id: string }) {
  return (
    <Forma deystvie={priznai} id={id}>
      <Buton>✅ Признай</Buton>
    </Forma>
  );
}

export function Korekcia({ id, baza, procent }: { id: string; baza: number | null; procent: number | null }) {
  return (
    <Forma deystvie={korekcia} id={id}>
      <input name="baza" inputMode="decimal" defaultValue={baza ?? ""} placeholder="база без ДДС, €" aria-label="База без ДДС в евро" className={`${FIELD} w-36`} />
      <input name="procent" inputMode="decimal" defaultValue={procent == null ? "" : Math.round(procent * 10000) / 100} placeholder="%" aria-label="Процент" className={`${FIELD} w-16`} />
      <Buton>Запиши</Buton>
    </Forma>
  );
}

export function Dvizhenie({ id, vid, dnes }: { id: string; vid: "izplashtane" | "nachislenie"; dnes: string }) {
  return (
    <Forma deystvie={dvizhenie} id={id}>
      <input type="hidden" name="vid" value={vid} />
      <input name="suma" inputMode="decimal" required placeholder="сума, €" aria-label="Сума в евро" className={`${FIELD} w-24`} />
      <input name="data" type="date" defaultValue={dnes} aria-label="Дата" className={FIELD} />
      <input name="belezhka" placeholder="бележка (вижда я и той)" aria-label="Бележка" className={`${FIELD} w-48`} />
      <Buton>{vid === "izplashtane" ? "➕ Изплащане" : "➕ Начисление"}</Buton>
    </Forma>
  );
}

export function Prevklyuchi({ id, kakvo, sega }: { id: string; kakvo: "enabled" | "test"; sega: boolean }) {
  const nadpis = kakvo === "enabled" ? (sega ? "⏸ Спри профила" : "▶️ Пусни профила") : sega ? "Махни „проба“" : "🧪 Отбележи като проба";
  return (
    <Forma deystvie={prevklyuchi} id={id}>
      <input type="hidden" name="kakvo" value={kakvo} />
      <input type="hidden" name="na" value={String(!sega)} />
      <Buton>{nadpis}</Buton>
    </Forma>
  );
}

export function NovaParola({ id }: { id: string }) {
  return (
    <Forma deystvie={novaParola} id={id}>
      <Buton>🔑 Нова парола</Buton>
    </Forma>
  );
}

/** Под кого е профилът. key: след запис полето тръгва от новия избор. */
export function Nadreden({ id, sega, izbor }: { id: string; sega: string | null; izbor: { id: string; ime: string }[] }) {
  return (
    <Forma deystvie={zapishiNadreden} id={id}>
      <select key={sega ?? "nikoy"} name="nadreden" defaultValue={sega ?? ""} aria-label="В екипа на" className={`${FIELD} max-w-64`}>
        <option value="">под никого</option>
        {izbor.map((x) => (
          <option key={x.id} value={x.id}>
            под {x.ime}
          </option>
        ))}
      </select>
      <Buton>Запиши екипа</Buton>
    </Forma>
  );
}

export function ProcentEkip({ id, procent }: { id: string; procent: number | null }) {
  return (
    <Forma deystvie={zapishiProcentEkip} id={id}>
      <label className="flex items-center gap-2 text-sm">
        Процент от екипа, %
        <input key={procent ?? "prazno"} name="procent" inputMode="decimal" defaultValue={procent == null ? "" : Math.round(procent * 10000) / 100} placeholder="няма" className={`${FIELD} w-20`} />
      </label>
      <Buton>Запиши</Buton>
    </Forma>
  );
}

export function ReshiPokana({ id, kakvo, nadpis }: { id: string; kakvo: "slozhi" | "otkazhi"; nadpis: string }) {
  return (
    <Forma deystvie={resheniePokana} id={id}>
      <input type="hidden" name="kakvo" value={kakvo} />
      <Buton>{nadpis}</Buton>
    </Forma>
  );
}
