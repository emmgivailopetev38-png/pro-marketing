import Link from "next/link";
import { BIBLIOTEKA, filterBiblioteka, fmtDen, shareUrl, topBiblioteka, vodiList, type BibliotekaRazgovor } from "@/lib/team/razgovori-biblioteka";

/**
 * „📚 Библиотека с разговори“ в /ekip/razgovori (07.12.2026) — архивът на записаните
 * продажбени разговори с урока от всеки. Филтърът е в ?b=, котвите: #biblioteka, #b2b, #b2c.
 */

const VID: Record<string, { label: string; cls: string }> = {
  primer: { label: "✅ пример", cls: "border-emerald-400/40 text-emerald-200" },
  antiprimer: { label: "⚠️ антипример", cls: "border-amber-400/40 text-amber-200" },
};

function Karta({ r }: { r: BibliotekaRazgovor }) {
  const url = shareUrl(r.share);
  const vid = r.vid ? VID[r.vid] : null;
  return (
    <li className={`rounded-2xl border p-3 ${r.top ? "border-amber-300/40 bg-amber-400/[0.05]" : "border-white/10 bg-white/[0.03]"}`}>
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="rounded-full border border-white/15 px-2 py-0.5 font-semibold">{r.tip === "B2B" ? "🏢 B2B" : "👤 B2C"}</span>
        {r.top && <span className="rounded-full border border-amber-300/50 px-2 py-0.5 font-semibold text-amber-200">⭐ задължителен</span>}
        {vid && <span className={`rounded-full border px-2 py-0.5 font-semibold ${vid.cls}`}>{vid.label}</span>}
        <span className="text-[var(--color-text-tertiary)]">
          {fmtDen(r.data)} · води <b className="text-[var(--color-text-secondary)]">{r.vodi}</b>
          {r.minuti ? ` · ${r.minuti} мин` : ""}
        </span>
      </div>
      <p className="mt-1.5 text-sm font-semibold leading-snug">
        {r.kto} <span className="font-normal text-[var(--color-text-tertiary)]">· {r.bransh}</span>
      </p>
      <p className="mt-2 text-base font-semibold leading-snug">💡 {r.urok}</p>
      <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
        <span className="text-[var(--color-text-tertiary)]">Търси:</span> {r.tarsi}
      </p>
      <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
        <span className="text-[var(--color-text-tertiary)]">Изход:</span> {r.izhod}
      </p>
      <div className="mt-2.5">
        {url ? (
          <a href={url} target="_blank" rel="noreferrer" className="inline-block rounded-lg border border-emerald-400/50 px-3 py-1.5 text-sm font-semibold text-emerald-200">
            ▶ Чуй записа
          </a>
        ) : (
          <span className="text-xs text-[var(--color-text-tertiary)]">🔒 записът — при Ивайло</span>
        )}
      </div>
    </li>
  );
}

export function Biblioteka({ filter }: { filter?: string }) {
  const all = BIBLIOTEKA;
  const f = filter ?? "";
  const list = filterBiblioteka(all, f);
  const top = topBiblioteka(all);
  const filtered = ["b2b", "b2c", "primeri", "anti"].includes(f) || f.startsWith("v:");
  const b2b = list.filter((r) => r.tip === "B2B");
  const b2c = list.filter((r) => r.tip === "B2C");
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-[var(--color-accent-cyan)]/60 bg-[var(--color-accent-cyan)]/15 text-[var(--color-accent-cyan)]" : "border-white/10 text-[var(--color-text-secondary)]"}`;
  const href = (b?: string) => (b ? `/ekip/razgovori?b=${encodeURIComponent(b)}#biblioteka` : "/ekip/razgovori#biblioteka");

  return (
    <section id="biblioteka" className="scroll-mt-4 space-y-3 border-t border-white/10 pt-5" aria-label="Библиотека с разговори">
      <div>
        <h2 className="font-display text-xl font-bold">📚 Библиотека с разговори</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          {all.length} записани продажбени разговора от август насам — на Ивайло и на екипа. Всеки е с един урок. Чуй записа и вземи урока в следващата си среща.
        </p>
      </div>

      <nav className="flex flex-wrap gap-1.5" aria-label="Филтър на библиотеката">
        <Link href={href()} className={chip(!filtered)}>
          Всички
        </Link>
        <Link href={href("b2b")} className={chip(f === "b2b")}>
          🏢 B2B
        </Link>
        <Link href={href("b2c")} className={chip(f === "b2c")}>
          👤 B2C
        </Link>
        <Link href={href("primeri")} className={chip(f === "primeri")}>
          ✅ Примери
        </Link>
        <Link href={href("anti")} className={chip(f === "anti")}>
          ⚠️ Антипримери
        </Link>
        {vodiList(all).map((v) => (
          <Link key={v} href={href(`v:${v}`)} className={chip(f === `v:${v}`)}>
            води {v}
          </Link>
        ))}
      </nav>

      {!filtered && top.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-base font-semibold">⭐ Задължителни за слушане</h3>
          <p className="text-xs text-[var(--color-text-secondary)]">Започни от тези {top.length}. В урока е и минутата, от която да пуснеш.</p>
          <ul className="space-y-2">
            {top.map((r) => (
              <Karta key={r.id} r={r} />
            ))}
          </ul>
        </div>
      )}

      {filtered ? (
        list.length === 0 ? (
          <p className="text-sm text-[var(--color-text-tertiary)]">Няма разговори по този филтър.</p>
        ) : (
          <ul className="space-y-2">
            {list.map((r) => (
              <Karta key={r.id} r={r} />
            ))}
          </ul>
        )
      ) : (
        <>
          <div id="b2b" className="scroll-mt-4 space-y-2">
            <h3 className="text-base font-semibold">🏢 B2B · фирми ({b2b.length})</h3>
            <ul className="space-y-2">
              {b2b.filter((r) => !r.top).map((r) => (
                <Karta key={r.id} r={r} />
              ))}
            </ul>
          </div>
          <div id="b2c" className="scroll-mt-4 space-y-2">
            <h3 className="text-base font-semibold">👤 B2C · обучения и частни лица ({b2c.length})</h3>
            <ul className="space-y-2">
              {b2c.filter((r) => !r.top).map((r) => (
                <Karta key={r.id} r={r} />
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
