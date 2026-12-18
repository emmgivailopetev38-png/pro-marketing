import { labelFor } from "@/lib/team/service-types";
import { fmtSofia } from "@/lib/team/time";
import type { ZatvorenChip, ZatvorenPanel } from "@/lib/team/zatvoren-rules";
import { ekBadge } from "./ui";

/**
 * Панелът „✅ ЗАТВОРЕН“ на картона (18.12.2026, Сезер: „да може да се проследи по-лесно кой
 * къде е, по какъв начин е затворен“). Сумите идват празни, ако гледащият няма право за пари.
 */
export function ZatvorenKarta({ z, bukval }: { z: ZatvorenPanel; bukval: string | null }) {
  const eur = (n: number | null) => (n === null ? null : `${n.toLocaleString("bg-BG")} €`);
  const red = (label: string, v: string | null) =>
    v ? (
      <div>
        <dt className="text-[11px] uppercase tracking-wider text-emerald-200/70">{label}</dt>
        <dd>{v}</dd>
      </div>
    ) : null;
  const nachin =
    z.plashtane === "razsrocheno" ? "📆 Разсрочено" : z.plashtane === "cyalo" ? "💶 Цялата сума" : "не е отбелязано";
  return (
    <section className="rounded-2xl border border-emerald-400/40 bg-emerald-500/[0.07] p-4">
      <h2 className="font-display text-lg font-bold text-emerald-100">✅ ЗАТВОРЕН</h2>
      <dl className="mt-2 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
        {red("Кога", z.at ? fmtSofia(z.at) : null)}
        {red("Затвори го", z.by)}
        {red("Букна го", bukval)}
        {red("Услуга", z.usluga ? labelFor(z.usluga) : null)}
        {red("Сума", eur(z.suma))}
        {red("Плащане", nachin)}
        {z.plashtane === "razsrocheno" && (
          <>
            {red("Депозит", eur(z.depozit))}
            {red("Остатък", eur(z.ostatak))}
            {red("Срок", z.srok ? `${z.srok} мес.` : null)}
            {red("Вноски", z.vnoski ? String(z.vnoski) : null)}
          </>
        )}
      </dl>
    </section>
  );
}

/** Чипът в списъците: „✅ Затворен“ (+ „📆 разсрочено“) — без суми. */
export function ZatvorenChipView({ z }: { z: ZatvorenChip | null | undefined }) {
  if (!z) return null;
  return (
    <>
      <span className={ekBadge("emerald")}>✅ Затворен</span>
      {z.razsrocheno && <span className={ekBadge("amber")}>📆 разсрочено</span>}
    </>
  );
}
