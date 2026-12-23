import Link from "next/link";
import { B2bOffers } from "@/components/ekip/B2bOffers";
import { DONE_FOR_YOU, OBUCHENIE, PODDRAZHKA, PODDRAZHKA_PRAVILA, PRODAZHBA_PRAVILA, type KatalogItem } from "@/lib/team/oferti-katalog";
import { chislo, sDds } from "@/lib/team/b2b-oferti";
import { EK_H2, ekBadge } from "@/components/ekip/ui";

function Item({ it, tone }: { it: KatalogItem; tone: "violet" | "emerald" }) {
  const ring = tone === "violet" ? "border-violet-400/30 bg-violet-500/[0.06]" : "border-emerald-400/30 bg-emerald-500/[0.06]";
  return (
    <li className={`rounded-2xl border p-4 ${it.star ? ring : "border-white/10 bg-white/[0.03]"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-semibold">
          {it.star ? "⭐ " : ""}
          {it.title}
        </p>
        <p className="text-right">
          <span className="text-lg font-bold tabular-nums">{it.price}</span>
          {it.vat && <span className="ml-1 text-[11px] text-[var(--color-text-tertiary)]">{it.vat}</span>}
        </p>
      </div>
      {it.after && <p className="text-right text-[11px] text-[var(--color-text-tertiary)]">{it.after}</p>}
      <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{it.forWho}</p>
      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-[var(--color-text-secondary)]">
        {it.what.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
      {it.tbi && <p className="mt-2 text-[11px] text-sky-200">🏦 TBI: {it.tbi}</p>}
      {it.doc && (
        <Link href={it.doc.href} target="_blank" className="mt-2 inline-block rounded-lg border border-violet-400/50 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:border-violet-300">
          📄 {it.doc.label}
        </Link>
      )}
    </li>
  );
}

/**
 * „🛡 Поддръжка след изработката“ (23.12.2026) — 200 или 300 €/мес без ДДС:
 * обновяване на моделите + следене на процесите, а отгоре пакетът киберсигурност.
 */
function Poddrazhka() {
  return (
    <section className="space-y-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/[0.04] p-4">
      <div>
        <h2 className={`${EK_H2} text-emerald-200`}>🛡 Поддръжка след изработката · 200 или 300 €/мес</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Истинската поддръжка е по-високата: обновяваме моделите, следим процесите, които фирмата ползва, и отгоре е пакетът киберсигурност.
        </p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {PODDRAZHKA.map((n) => (
          <li
            key={n.id}
            className={`flex flex-col rounded-2xl border p-4 ${n.star ? "border-emerald-400/50 bg-emerald-400/[0.07] ring-1 ring-emerald-400/30" : "border-white/10 bg-white/[0.03]"}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-bold leading-snug">{n.title}</p>
              {n.star && <span className={ekBadge("emerald")}>⭐ с тази водиш</span>}
            </div>
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-[var(--color-text-secondary)]">
              {n.what.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <div className="mt-auto pt-3">
              <p className="leading-none">
                <span className="text-3xl font-bold tabular-nums">{chislo(n.monthly)} €</span>
                <span className="ml-1 text-[11px] text-[var(--color-text-tertiary)]">на месец · без ДДС</span>
              </p>
              <p className="mt-1 text-[11px] text-[var(--color-text-tertiary)]">{chislo(sDds(n.monthly))} € с ДДС</p>
            </div>
          </li>
        ))}
      </ul>
      <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--color-text-secondary)]">
        {PODDRAZHKA_PRAVILA.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </section>
  );
}

/** „💼 Оферти и цени“ — правилата отгоре, офертите за фирми (B2B), после двете графи: обучение и Done for You. */
export function OffersCatalog() {
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-amber-400/25 bg-amber-400/[0.05] p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.15em]">🧭 Правилата на продажбата</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--color-text-secondary)]">
          {PRODAZHBA_PRAVILA.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <Poddrazhka />

      <B2bOffers />

      <div className="grid gap-5 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-[0.15em] text-violet-200">🎓 Обучение · правим го с теб</h2>
          <ul className="space-y-3">
            {OBUCHENIE.map((it) => (
              <Item key={it.id} it={it} tone="violet" />
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-[0.15em] text-emerald-200">🛠 Done for You · ние правим всичко</h2>
          <ul className="space-y-3">
            {DONE_FOR_YOU.map((it) => (
              <Item key={it.id} it={it} tone="emerald" />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
