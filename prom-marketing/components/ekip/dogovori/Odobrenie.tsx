"use client";
import { useState } from "react";
import { odobriAction } from "@/app/ekip/dogovori/actions";
import type { SastoyanieOdobrenie } from "@/lib/dogovori/odobrenie";
import { EK_CARD, EK_H2, ekBadge } from "../ui";
import { RESHENIA } from "./reshenia-rules";
import { DE_BUTON, DE_SIVO, NYAMA_VRAZKA } from "./vid";

/** „Одобрение на образците“: само за Ивайло. Един бутон за петте текста, числата и хората. */
export function Odobrenie({ s, odobren_na }: { s: SastoyanieOdobrenie; odobren_na: string | null }) {
  const [zaet, setZaet] = useState(false);
  const [otg, setOtg] = useState<{ ok: boolean; tekst: string } | null>(null);

  async function natisni() {
    if (zaet) return;
    setZaet(true);
    setOtg(null);
    try {
      const r = await odobriAction(s.tekst);
      setOtg(
        r.ok
          ? { ok: true, tekst: r.saobshtenie.status === "greshka" ? "Одобрено. Съобщението до екипа не тръгна, кажи им ти." : r.saobshtenie.neuspeshni ? `Одобрено. Писма, които не тръгнаха: ${r.saobshtenie.neuspeshni}. Кажи на екипа ти.` : "Одобрено. Екипът вече може да изпраща." }
          : { ok: false, tekst: r.greshka },
      );
    } catch {
      setOtg({ ok: false, tekst: NYAMA_VRAZKA });
    }
    setZaet(false);
  }

  return (
    <section aria-labelledby="odobrenie-z" className={`${EK_CARD} space-y-4 ${s.nuzhno ? "!border-amber-400/50" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="odobrenie-z" className={EK_H2}>
          Одобрение на образците
        </h2>
        <span className={ekBadge(s.nuzhno ? "amber" : "emerald")}>{s.nuzhno ? "чака теб" : `одобрени ${odobren_na ?? ""}`}</span>
      </div>
      {s.nuzhno && (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {s.prichini.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      <div>
        <h3 className="text-sm font-semibold">Петте договора</h3>
        <ul className="mt-2 divide-y divide-white/10">
          {s.obrazci.map((o) => (
            <li key={o.vid} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="min-w-0">
                {o.ime} <span className={`text-xs ${DE_SIVO}`}>версия {o.versia}</span>
              </span>
              <span className="flex items-center gap-2">
                <a href={`/ekip/dogovori/obrazec/${o.vid}/pdf`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs font-semibold underline" aria-label={`Прочети PDF: ${o.ime}`}>
                  Прочети PDF
                </a>
                <span className={ekBadge(o.odobren ? "emerald" : "amber")}>{o.odobren ? "одобрен" : "чака"}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-sm font-semibold">Кой ще може да изпраща</h3>
        <p className="mt-1 text-sm">{s.hora.length ? s.hora.map((h) => h.ime).join(", ") : "Никой освен теб. Достъпът се дава от „Екип“."}</p>
      </div>

      <details open={s.nuzhno} className="rounded-xl border border-white/10 p-3">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Решения по подразбиране</summary>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {RESHENIA.map((g) => (
            <div key={g.grupa}>
              <h4 className={`text-xs font-semibold ${DE_SIVO}`}>{g.grupa}</h4>
              <dl className="mt-1 space-y-1 text-sm">
                {g.redove.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="min-w-0 flex-1">{k}</dt>
                    <dd className="max-w-[55%] shrink-0 text-right font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </details>

      <details className="rounded-xl border border-white/10 p-3">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">Текстът на упълномощаването</summary>
        <p className="mt-2 whitespace-pre-line text-sm leading-6 [overflow-wrap:anywhere]">{s.tekst}</p>
      </details>

      {s.prechki.map((p) => (
        <p key={p} className="text-sm text-rose-300">
          {p}
        </p>
      ))}
      {s.nuzhno && (
        <div className="space-y-2">
          {s.shte_sprat > 0 && (
            <p className="rounded-xl border border-amber-400/45 bg-amber-400/10 p-3 text-sm text-amber-200">
              Изпратени и неподписани договори по стария текст: {s.shte_sprat}. След одобрението те не могат да се подпишат, търговецът ги прави наново с „Анулирай и направи нов“.
            </p>
          )}
          <button type="button" onClick={() => void natisni()} disabled={zaet || s.prechki.length > 0} className={`${DE_BUTON} w-full sm:w-auto`}>
            {zaet ? "Записва…" : "Одобрявам образците и упълномощавам екипа"}
          </button>
          <p className={`text-xs ${DE_SIVO}`}>Записват се текстът, датата и хората. При първото одобрение екипът получава едно съобщение. Смени ли се текст или дойде нов човек, ще те попитаме пак.</p>
        </div>
      )}
      <p role="status" className={otg ? `text-sm ${otg.ok ? "text-emerald-200" : "text-rose-300"}` : "sr-only"}>
        {otg?.tekst}
      </p>
    </section>
  );
}
