"use client";
import { useActionState, useState } from "react";
import { pratiDemoImeilAction, zapaziSaobshtenieAction, type DemoStanje } from "@/app/ekip/liid/[id]/demo-actions";
import { TEKST_MAX, TEMA_MAX, tekstSLink } from "@/lib/demo/demo-imeil-rules";
import { CopyLink } from "./KalendarTools";

const NACHALO: DemoStanje = { status: "nachalo" };
const POLE = "w-full rounded-lg border border-white/15 bg-black/20 px-2.5 py-2 text-sm";
const BTN = "inline-flex min-h-9 items-center rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50";

/**
 * Готовото демо в картона (17.12.2026): съобщението за клиента се редактира и запазва,
 * копира се, или се праща по имейл от системата — с две стъпки, без случайно пращане.
 */
export function DemoSaobshtenie({
  id,
  contactId,
  url,
  saobshtenie,
  imeil,
  temaDefault,
  mozhe,
}: {
  id: string;
  contactId: string;
  url: string;
  saobshtenie: string | null;
  imeil: string | null;
  temaDefault: string;
  mozhe: boolean;
}) {
  const [tekst, setTekst] = useState(saobshtenie ?? "");
  const [tema, setTema] = useState(temaDefault);
  const [potvardi, setPotvardi] = useState(false);
  const [zapis, zapazi, zapazva] = useActionState(zapaziSaobshtenieAction, NACHALO);
  const [prat, prati, prashta] = useActionState(pratiDemoImeilAction, NACHALO);
  const zaKopirane = tekstSLink(tekst, url);

  if (!mozhe) {
    return saobshtenie ? (
      <div className="mt-2">
        <p className="whitespace-pre-line rounded-lg bg-black/20 p-2 text-xs">{saobshtenie}</p>
      </div>
    ) : null;
  }

  return (
    <div className="mt-2 space-y-2">
      <form action={zapazi} className="space-y-1.5">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="contact_id" value={contactId} />
        <label htmlFor={`saob-${id}`} className="text-xs font-semibold">
          Съобщение за клиента
        </label>
        <textarea id={`saob-${id}`} name="tekst" rows={5} maxLength={TEKST_MAX} value={tekst} onChange={(e) => setTekst(e.target.value)} className={POLE} />
        {!tekst.includes(url) && <p className="text-[11px] text-amber-300">Линкът го няма в текста. При пращане ще го добавим на отделен ред.</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={zapazva} className={`${BTN} border-white/25`}>
            {zapazva ? "Запазвам…" : "💾 Запази"}
          </button>
          <CopyLink url={zaKopirane} label="📋 Копирай съобщението" />
          {zapis.status === "ok" && <span className="text-xs text-emerald-300">✅ {zapis.saobshtenie}</span>}
          {zapis.status === "greshka" && <span className="text-xs text-rose-300">{zapis.greshka}</span>}
        </div>
      </form>

      {!imeil ? (
        <button type="button" disabled className={`${BTN} cursor-not-allowed border-white/10 text-[var(--color-text-tertiary)]`}>
          📧 Няма имейл. Добави го в картона
        </button>
      ) : prat.status === "ok" ? (
        <p className="text-xs font-semibold text-emerald-300">✅ {prat.saobshtenie}</p>
      ) : (
        <form action={prati} className="space-y-1.5">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="contact_id" value={contactId} />
          <input type="hidden" name="tekst" value={tekst} />
          <label htmlFor={`tema-${id}`} className="text-xs font-semibold">
            Тема на писмото
          </label>
          <input id={`tema-${id}`} name="tema" maxLength={TEMA_MAX} value={tema} onChange={(e) => setTema(e.target.value)} className={POLE} />
          {!potvardi ? (
            <button type="button" onClick={() => setPotvardi(true)} className={`${BTN} border-[var(--color-accent-cyan)]/50 text-[var(--color-accent-cyan)]`}>
              📧 Прати по имейл на {imeil}
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-300/30 bg-amber-300/[0.06] p-2 text-xs">
              <span>Прати на {imeil}?</span>
              <button disabled={prashta} className={`${BTN} border-emerald-400/60 bg-emerald-500/15 text-emerald-100`}>
                {prashta ? "Пращам…" : "✅ Да, прати"}
              </button>
              <button type="button" onClick={() => setPotvardi(false)} className="min-h-9 px-2 text-[var(--color-text-tertiary)] underline">
                Не сега
              </button>
            </div>
          )}
          {prat.status === "greshka" && <p className="text-xs text-rose-300">{prat.greshka}</p>}
        </form>
      )}
    </div>
  );
}
