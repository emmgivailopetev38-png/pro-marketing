"use client";

/* „Всичко за работата“ на /targovci (20.12.2026): истинските въпроси на
   търговците (🙋 Ти питаш) и готовите отговори за клиентите (💬 Клиентът пита),
   с търсене и категории. Данните: lib/site/targovci-vaprosi.ts. */

import { useMemo, useState } from "react";

export type BazaRed = { v: string; o: string; kat: string; koi?: string };
type Rejim = "ti" | "klient";

function normal(s: string): string {
  return s.toLocaleLowerCase("bg").replace(/[„“"'.,!?:;()]/g, " ").replace(/\s+/g, " ").trim();
}

/** Телефонът в отговора не се чупи на два реда (копираният текст остава с обикновени интервали). */
function telNaEdinRed(s: string): string {
  return s.replace(/\b(\d{4}) (\d{3}) (\d{3})\b/g, "$1\u00a0$2\u00a0$3");
}

/** Грубо корен на думата, за да намира „месечно“ в „на месец“ и „месечни“. */
function koren(w: string): string {
  return w.length >= 5 ? w.slice(0, Math.max(4, w.length - 3)) : w;
}

function Kopirai({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  async function kopirai() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setOk(true);
    setTimeout(() => setOk(false), 1800);
  }
  return (
    <button type="button" onClick={kopirai} className="v2-btn mt-3" style={{ padding: "10px 18px", fontSize: 15 }}>
      {ok ? "✅ Копирано, прати го във Viber" : "📋 Копирай отговора"}
    </button>
  );
}

export function Baza({
  ti,
  klient,
  katTi,
  katKlient,
}: {
  ti: BazaRed[];
  klient: BazaRed[];
  katTi: Record<string, string>;
  katKlient: Record<string, string>;
}) {
  const [rejim, setRejim] = useState<Rejim>("ti");
  const [kat, setKat] = useState<string>("all");
  const [tarsi, setTarsi] = useState("");

  const spisak = rejim === "ti" ? ti : klient;
  const kategorii = rejim === "ti" ? katTi : katKlient;
  const q = normal(tarsi);

  const vidimi = useMemo(() => {
    const dumi = q ? q.split(" ").map(koren) : [];
    return spisak.filter(
        (r) => (kat === "all" || r.kat === kat) && (dumi.length === 0 || dumi.every((d) => normal(`${r.v} ${r.o}`).includes(d))),
    );
  }, [spisak, kat, q]);

  function smeni(r: Rejim) {
    setRejim(r);
    setKat("all");
  }

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["ti", "🙋 Ти питаш", `${ti.length} въпроса за работата с нас`],
            ["klient", "💬 Клиентът пита", `${klient.length} готови отговора за фирмите`],
          ] as const
        ).map(([r, ime, pod]) => (
          <button
            key={r}
            type="button"
            onClick={() => smeni(r)}
            aria-pressed={rejim === r}
            className="v2-card flex flex-col items-start gap-1 text-left"
            style={{
              borderColor: rejim === r ? "var(--v2-cyan-2)" : undefined,
              boxShadow: rejim === r ? "0 0 0 1px var(--v2-cyan-2) inset" : undefined,
              transform: "none",
            }}
          >
            <span className="text-[17px] font-bold text-[var(--v2-ink)] sm:text-[19px]">{ime}</span>
            <span className="text-[15px] leading-snug text-[var(--v2-muted)]">{pod}</span>
          </button>
        ))}
      </div>

      <input
        type="search"
        value={tarsi}
        onChange={(e) => setTarsi(e.target.value)}
        placeholder={rejim === "ti" ? "Търси: процент, договор, клиенти, демо…" : "Търси: скъпо, гаранция, месечно, данни…"}
        aria-label="Търси въпрос"
        className="w-full rounded-xl border border-[var(--v2-line)] bg-[var(--v2-glass-2)] px-4 py-3 text-[15px] text-[var(--v2-ink)] outline-none placeholder:text-[var(--v2-faint)] focus:border-[var(--v2-cyan-2)]"
      />

      <div className="pb-hapove">
        <button type="button" aria-pressed={kat === "all"} className="pb-hap" onClick={() => setKat("all")}>
          Всички
        </button>
        {Object.entries(kategorii).map(([k, ime]) => (
          <button key={k} type="button" aria-pressed={kat === k} className="pb-hap" onClick={() => setKat(k)}>
            {ime}
          </button>
        ))}
      </div>

      {rejim === "klient" && (
        <p className="text-[15.5px] leading-relaxed text-[var(--v2-muted)]">
          Отговорите са на „Вие“, кратки, за да ги пратиш на собственика във Viber. Признаваш честно, не спориш и завършваш
          с лека следваща стъпка: видео отзив или демо с Ивайло.
        </p>
      )}

      <div className="pb-vaprosi">
        {vidimi.map((r) => (
          <details key={`${rejim}-${r.v}`} className="v2-card group" style={{ transform: "none" }}>
            <summary className="flex cursor-pointer list-none items-start gap-3 py-1 text-[17px] font-bold leading-snug text-[var(--v2-ink)]">
              <span className="text-[var(--v2-cyan-2)] group-open:hidden">+</span>
              <span className="hidden text-[var(--v2-cyan-2)] group-open:inline">−</span>
              <span className="flex-1">{rejim === "klient" ? `„${r.v}“` : r.v}</span>
            </summary>
            <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-[var(--v2-muted)]">{telNaEdinRed(r.o)}</p>
            {r.koi && (
              <p className="pb-izt mt-3">Питал го: {r.koi}</p>
            )}
            {rejim === "klient" && <Kopirai text={r.o} />}
          </details>
        ))}
        {vidimi.length === 0 && (
          <p className="v2-card text-[16px] text-[var(--v2-muted)]">
            Няма такъв въпрос още. Пиши ни във Viber и ще го добавим с отговора.
          </p>
        )}
      </div>
    </div>
  );
}
