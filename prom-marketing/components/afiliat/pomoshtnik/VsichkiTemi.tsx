"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { NAI_DALAG_VAPROS, pomoshtnik, type Grupa } from "@/lib/afiliat/pomoshtnik";
import { tarsi } from "./tarsene";

interface Props {
  skrit: boolean;
  /** Раздел, избран от поздрава: показва се отворен. `n` расте при всяко избиране. */
  razdel: { grupa: Grupa; n: number } | null;
  naTema: (kluch: string, nadpis: string) => void;
  naVapros: (tekst: string) => void;
  /** Само когато заглавието с бутона за връщане е скрито (нисък екран). */
  naNazad: (() => void) | null;
}

const BROI = pomoshtnik.vsichkiTemi.reduce((n, g) => n + g.temi.length, 0);

/** Всичко, което помощникът знае, по групи и с търсене. Остава монтирано: отворената група се помни. */
export function VsichkiTemi({ skrit, razdel, naTema, naVapros, naNazad }: Props) {
  const [tekst, setTekst] = useState("");
  const spisakRef = useRef<HTMLDivElement>(null);
  const tarseno = tekst.trim();
  const namereni = tarseno ? tarsi(tarseno, pomoshtnik) : [];

  // Друг избран раздел: търсеното се чисти още преди показването.
  const [poslednoN, setPoslednoN] = useState(0);
  if (razdel && razdel.n !== poslednoN) {
    setPoslednoN(razdel.n);
    setTekst("");
  }
  useEffect(() => {
    const el = spisakRef.current;
    if (!razdel || !el) return;
    for (const d of el.querySelectorAll("details")) d.open = d.dataset.grupa === razdel.grupa;
    const d = el.querySelector<HTMLElement>("details[open]");
    if (!d) return;
    // без лепкавото търсене отгоре, което иначе би покрило името на раздела
    el.scrollTop = d.offsetTop - (el.querySelector<HTMLElement>(".pmh-tarsene")?.offsetHeight ?? 0);
    d.querySelector("summary")?.focus({ preventScroll: true });
  }, [razdel]);

  const popitai = () => {
    setTekst("");
    naVapros(tarseno);
  };
  const naKlavish = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && tarseno) {
      e.preventDefault();
      popitai();
    } else if (e.key === "Escape" && tekst) {
      e.preventDefault();
      setTekst("");
    }
  };

  return (
    <div ref={spisakRef} hidden={skrit} className="pmh-spisak-temi" role="region" aria-label="Всички теми">
      <div className="pmh-tarsene">
        {naNazad ? (
          <button type="button" className="pmh-btn" onClick={naNazad}>
            <ArrowLeft aria-hidden size={18} /> Назад към чата
          </button>
        ) : null}
        <input
          type="search"
          className="pmh-pole"
          aria-label="Търси в темите"
          placeholder={`Търси в ${BROI} теми`}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={NAI_DALAG_VAPROS}
          value={tekst}
          onChange={(e) => {
            setTekst(e.target.value);
            if (spisakRef.current) spisakRef.current.scrollTop = 0;
          }}
          onKeyDown={naKlavish}
        />
      </div>

      {tarseno ? (
        <div className="pmh-namereni">
          <p role="status" className="pmh-temi-uvod">
            {namereni.length === 0 ? "Няма тема с тези думи." : namereni.length === 1 ? "1 тема" : `${namereni.length} теми`}
          </p>
          <ul>
            {namereni.map((t) => (
              <li key={t.kluch}>
                <button type="button" onClick={() => naTema(t.kluch, t.etiket)}>
                  {t.etiket}
                  <span className="pmh-ot-grupa">{t.grupa}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className={namereni.length === 0 ? "pmh-btn is-glaven" : "pmh-btn"} onClick={popitai}>
            Попитай го в чата
          </button>
        </div>
      ) : null}

      {/* скрити, а не махнати: отворените групи остават отворени */}
      <div hidden={!!tarseno}>
        {pomoshtnik.vsichkiTemi.map((g) => (
          <details key={g.grupa} data-grupa={g.grupa} className="pmh-grupa">
            <summary>
              <span>{g.ime}</span>
              <span className="pmh-broi">
                {g.temi.length}
                <span className="sr-only"> теми</span>
                <ChevronDown aria-hidden size={20} />
              </span>
            </summary>
            <ul>
              {g.temi.map((t) => (
                <li key={t.kluch}>
                  <button type="button" onClick={() => naTema(t.kluch, t.etiket)}>
                    {t.etiket}
                  </button>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}
