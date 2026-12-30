import Link from "next/link";
import { GRUPI, KAMERI, PARVO_SAOBSHTENIE, PRAVILA_YASNO, PRIZNACI_BIZNES, SAOBSHTENIA_KAMERI, SLED_DA, branshoveOt } from "@/lib/afiliat/biznesi";
import { linkZa, sLink, type Gotov } from "@/lib/afiliat/tekstove";
import type { KlientBransh } from "@/lib/site/targovci-klienti";
import { Karta, Podzaglavie } from "./Rama";
import { SpodeliTekst, VzemiLink } from "./Spodeli";

/* „Кои бизнеси да търсиш“ (30.12.2026): признаците, AI на камерите, как се пише ясно и браншовете с готови съобщения. */

const TEKST = "whitespace-pre-line break-words text-[14.5px] leading-relaxed text-[var(--v2-muted)]";
const ETIKET = "text-[13.5px] font-semibold text-[var(--v2-muted)]";
const CHIP = "rounded-full border border-[var(--v2-line)] px-4 py-2.5 text-[14px] font-semibold text-[var(--v2-muted)]";

export interface BiznesiDanni {
  /** Личните линкове на профила, цели адреси. */
  prezentacia: string | null;
  sreshta: string | null;
  /** Кодът на вече направения личен линк към дадено демо. */
  kodove: Record<string, string>;
}

function Saobshtenie({ g, d }: { g: Pick<Gotov, "tekst" | "link">; d: BiznesiDanni }) {
  const link = linkZa(g, { prezentacia: d.prezentacia, sreshta: d.sreshta });
  const gotovo = !!link || !g.tekst.includes("{LINK}");
  const tekst = sLink(g.tekst, link ?? "(тук идва твоят линк)");
  return (
    <>
      <p className={TEKST}>{tekst}</p>
      {gotovo ? <SpodeliTekst tekst={tekst} /> : null}
    </>
  );
}

function Bransh({ b, d }: { b: KlientBransh; d: BiznesiDanni }) {
  return (
    <details className="v2-card group/bransh min-w-0" style={{ transform: "none" }}>
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-[22px] leading-none">
          {b.emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16.5px] font-bold leading-snug">{b.ime}</span>
          <span className="mt-0.5 line-clamp-2 text-[14px] leading-snug text-[var(--v2-muted)] group-open/bransh:line-clamp-none">{b.primeri}</span>
        </span>
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--v2-line)] text-[20px] font-bold leading-none text-[var(--v2-cyan-2)] transition-transform group-open/bransh:rotate-45">
          +
        </span>
      </summary>
      {/* Котвата е вътре: така браузърът сам отваря бранша при #bransh-…, без JavaScript. */}
      <div id={`bransh-${b.id}`} className="scroll-mt-48 border-t border-[var(--v2-line)] px-5 pb-5 pt-1">
        <p className={`mt-3 ${ETIKET}`}>Какво ги тежи</p>
        <p className="text-[15px] leading-relaxed">{b.boli}</p>
        <p className={`mt-3 ${ETIKET}`}>Какво им предлагаш</p>
        <p className="text-[15px] leading-relaxed">{b.predlagash}</p>

        <div className="mt-4 border-t border-[var(--v2-line)] pt-3">
          <p className="mb-1 text-[15px] font-bold">1. Първо съобщение, без линк</p>
          <Saobshtenie g={{ tekst: PARVO_SAOBSHTENIE[b.id] }} d={d} />
        </div>
        <details className="mt-4 border-t border-[var(--v2-line)] pt-1">
          <summary className="cursor-pointer py-3 text-[15px] font-bold">2. След „да“, с линка ти за среща</summary>
          <Saobshtenie g={SLED_DA} d={d} />
        </details>
        {b.demo ? (
          <div className="mt-4 border-t border-[var(--v2-line)] pt-3">
            <p className="text-[15px] font-bold">🎁 Демо за бранша</p>
            <Link href={b.demo} target="_blank" className="my-2 inline-block py-1 text-[14.5px] font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
              Виж го
            </Link>
            <VzemiLink cel={b.demo} kod={d.kodove[b.demo] ?? null} />
          </div>
        ) : null}
      </div>
    </details>
  );
}

export function BiznesiEkran({ d }: { d: BiznesiDanni }) {
  return (
    <>
      <nav aria-label="Към раздела" className="flex flex-wrap gap-2">
        <a href="#priznaci" className={CHIP}>
          🔎 По какво ги познаваш
        </a>
        <a href="#kameri" className={CHIP}>
          {KAMERI.zaglavie}
        </a>
        <a href="#yasno" className={CHIP}>
          ✍️ Как пишеш ясно
        </a>
        {GRUPI.map((g) => (
          <a key={g.nie} href={`#grupa-${g.nie}`} className={CHIP}>
            {g.zaglavie}
          </a>
        ))}
      </nav>

      <Podzaglavie id="priznaci">🔎 По какво познаваш подходящ бизнес</Podzaglavie>
      <p className="mb-4 max-w-[70ch] text-[15px] leading-relaxed">Забележиш ли дори едно от тези неща, пиши на собственика.</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {PRIZNACI_BIZNES.map((p) => (
          <li key={p.t} className="v2-card flex min-w-0 gap-3 p-4 text-[15px] leading-relaxed" style={{ transform: "none" }}>
            <span aria-hidden className="text-[20px] leading-none">
              {p.emoji}
            </span>
            <span>{p.t}</span>
          </li>
        ))}
      </ul>

      <Podzaglavie id="kameri">{KAMERI.zaglavie}</Podzaglavie>
      <div className="mb-4 grid max-w-[70ch] gap-2 text-[15px] leading-relaxed">
        {KAMERI.opisanie.map((x) => (
          <p key={x}>{x}</p>
        ))}
      </div>
      <div className="mb-4 grid gap-4 md:grid-cols-2">
        {KAMERI.zaKogo.map((x) => (
          <Karta key={x.z}>
            <p className="text-[16px] font-bold leading-snug">{x.z}</p>
            <p className="mt-1 text-[14.5px] leading-relaxed text-[var(--v2-muted)]">{x.t}</p>
          </Karta>
        ))}
      </div>
      <p className="mb-4 max-w-[70ch] text-[15px] leading-relaxed">
        {KAMERI.tehnika} {KAMERI.cena}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {SAOBSHTENIA_KAMERI.map((g) => (
          <Karta key={g.id}>
            <p className="mb-2 text-[16px] font-bold">{g.ime}</p>
            <Saobshtenie g={g} d={d} />
          </Karta>
        ))}
      </div>

      <Podzaglavie id="yasno">✍️ Как пишеш ясно</Podzaglavie>
      <p className="mb-4 max-w-[70ch] text-[15px] leading-relaxed">Готовите съобщения долу са подредени така. Пишеш ли свое, дръж същия ред, за да разбере човекът за какво му пишеш.</p>
      <ul className="grid max-w-[70ch] list-disc gap-2 pl-5 text-[15px] leading-relaxed">
        {PRAVILA_YASNO.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p className="mt-4 max-w-[70ch] text-[15px] leading-relaxed">
        Попита ли „за какво става въпрос“ или каже, че вече ползва AI, готовият отговор е в{" "}
        <Link href="/afiliat/skript#ako-kazhe" className="font-semibold text-[var(--v2-cyan-2)] underline underline-offset-4">
          „Скрипт за чат“, в „Ако каже…“
        </Link>
        .
      </p>

      {GRUPI.map((g) => (
        <section key={g.nie}>
          <Podzaglavie id={`grupa-${g.nie}`}>{g.zaglavie}</Podzaglavie>
          <p className="mb-4 max-w-[70ch] text-[15px] leading-relaxed text-[var(--v2-muted)]">{g.red}</p>
          <div className="grid items-start gap-3 md:grid-cols-2">
            {branshoveOt(g.nie).map((b) => (
              <Bransh key={b.id} b={b} d={d} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
