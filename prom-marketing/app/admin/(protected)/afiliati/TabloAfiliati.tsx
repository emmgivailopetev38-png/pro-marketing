import Link from "next/link";
import type { ReactNode } from "react";
import { vsichkiLinkove, vsichkiProfili } from "@/lib/afiliat/baza";
import { zarediPregled } from "@/lib/afiliat/pregled";
import { dataSofia } from "@/lib/afiliat/rules";
import { tabloAfiliati, type TabloAfiliatObshto, type TabloAfiliatRed } from "@/lib/afiliat/tablo-rules";
import { evro } from "@/lib/site/targovci";
import { tekstNaGreshka } from "@/lib/supabase/log-greshki";

/**
 * „🤝 Афилиейти“ за таблото /admin (23.12.2026).
 *
 * СЪРВЪРЕН компонент (без "use client"): чете и връща готов HTML, нищо не минава през props на
 * клиентски компонент или AdminShell. Числата са същите като на /admin/afiliati (zarediPregled).
 * Секцията стои винаги: и без профили, и при грешка, за да не изчезва тихо.
 */
export async function TabloAfiliati() {
  const d = await zaredi().catch((e: unknown) => {
    console.error("[tablo] афилиейти:", tekstNaGreshka(e));
    return null;
  });
  return (
    <section className="cc-panel p-5" aria-label="Афилиейти · препоръчват клиенти">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold">🤝 Афилиейти · препоръчват клиенти</h3>
          <p className="mt-0.5 text-[11px] text-[var(--color-text-tertiary)]">Записани: последните 7 дни, в скоби общо · останалото е общо</p>
        </div>
        <Link href="/admin/afiliati" className="hud hover:text-[var(--color-accent-cyan)]">всички афилиейти →</Link>
      </div>
      {!d ? (
        <p className="text-sm" style={{ color: "#e2574e" }}>⚠️ Данните за афилиейтите не се заредиха</p>
      ) : d.redove.length === 0 ? (
        <p className="text-sm text-[var(--color-text-tertiary)]">Още няма регистрирани афилиейти</p>
      ) : (
        <>
          <Obobshtenie o={d.obshto} />
          <Tablica redove={d.redove} />
        </>
      )}
    </section>
  );
}

function Obobshtenie({ o }: { o: TabloAfiliatObshto }) {
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      <span className="cc-chip">Профили <b>{o.profili}</b>{o.novi7 > 0 && ` · нови за 7 дни ${o.novi7}`}</span>
      <span className="cc-chip">Кликове <b>{o.klikove}</b></span>
      <span className="cc-chip">Записани <b>{o.zapisani7}</b> ({o.zapisani})</span>
      <span className="cc-chip" style={o.zaPregled > 0 ? { color: "#e2574e", borderColor: "#e2574e" } : undefined}>⏳ За преглед <b>{o.zaPregled}</b></span>
      <span className="cc-chip">Затворени <b>{o.zatvoreni}</b></span>
      <span className="cc-chip">За изплащане <b>{evro(o.zaIzplashtane)}</b></span>
    </div>
  );
}

function Tablica({ redove }: { redove: TabloAfiliatRed[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-[var(--color-text-tertiary)]">
            <th className="py-2 pr-3 font-medium">Афилиейт</th>
            <th className="px-2 py-2 text-right font-medium" title="Кликове по линковете му (общо)">Кликове</th>
            <th className="px-2 py-2 text-right font-medium" title="Записани от него или дошли през линка му">Записани</th>
            <th className="px-2 py-2 text-right font-medium" title="Вече са били при нас, чакат твоето решение">⏳ За преглед</th>
            <th className="px-2 py-2 text-right font-medium" title="Клиенти с оферта">В преговори</th>
            <th className="px-2 py-2 text-right font-medium" title="Спечелени клиенти">Затворени</th>
            <th className="px-2 py-2 text-right font-medium" title="Начислено минус изплатено">За изплащане</th>
            <th className="py-2 pl-2 text-right font-medium" title="Кога последно е отварял профила си">Последно тук</th>
          </tr>
        </thead>
        <tbody>
          {redove.map((r) => (
            <tr key={r.id} className="border-t border-[var(--color-border-default)]">
              <td className="py-2.5 pr-3">
                <span className="font-medium text-[var(--color-text-primary)]">{r.ime}</span>
                {r.grad && <span className="ml-1.5 text-[11px] text-[var(--color-text-tertiary)]">{r.grad}</span>}
                {r.spryan && <span className="ml-1.5" title="Спрян профил">⏸</span>}
              </td>
              <Kletka>{r.klikove}</Kletka>
              <Kletka>
                <span className="font-semibold">{r.zapisani7}</span>
                <span className="ml-1 text-[11px] text-[var(--color-text-tertiary)]">({r.zapisani})</span>
              </Kletka>
              <Kletka vazhno={r.zaPregled > 0}>{r.zaPregled}</Kletka>
              <Kletka>{r.vPregovori}</Kletka>
              <Kletka>{r.zatvoreni}</Kletka>
              <Kletka>{evro(r.zaIzplashtane)}</Kletka>
              <td className="py-2.5 pl-2 text-right text-[var(--color-text-secondary)]">{r.posledno ? dataSofia(r.posledno) : "не е влизал"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Kletka({ children, vazhno }: { children: ReactNode; vazhno?: boolean }) {
  return (
    <td className="px-2 py-2.5 text-right font-mono tabular-nums" style={vazhno ? { color: "#e2574e", fontWeight: 700 } : undefined}>
      {children}
    </td>
  );
}

async function zaredi() {
  // Падне ли една заявка, пада цялата секция: нули, показани като истински числа, лъжат.
  const [profili, linkove, pregled] = await Promise.all([vsichkiProfili(), vsichkiLinkove(), zarediPregled(null)]);
  return tabloAfiliati({ profili, linkove, pregled });
}
