"use client";

import { useEffect, useLayoutEffect, useState, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { SendHorizontal } from "lucide-react";
import { NAI_DALAG_VAPROS, pomoshtnik, type Predlozhenie } from "@/lib/afiliat/pomoshtnik";

const OT_ZNAKA = 3;
const ZABAVYANE_MS = 180;

interface Props {
  /** Във „Всички теми“ пише търсенето им; недописаното тук остава. */
  skrit: boolean;
  poleRef: RefObject<HTMLTextAreaElement | null>;
  naVapros: (tekst: string) => void;
  naTema: (kluch: string, nadpis: string) => void;
  /** На нисък екран (клавиатура настрани) тук идва и „Затвори“. */
  zatvori: ReactNode;
}

/** Полето за въпрос и предложенията над него, докато човек пише. */
export function Pisane({ skrit, poleRef, naVapros, naTema, zatvori }: Props) {
  const [tekst, setTekst] = useState("");
  const [namereni, setNamereni] = useState<{ za: string; temi: Predlozhenie[] }>({ za: "", temi: [] });

  useEffect(() => {
    if (tekst.trim().length < OT_ZNAKA) return;
    const t = setTimeout(() => setNamereni({ za: tekst, temi: pomoshtnik.predlozhi(tekst, 4).slice(0, 4) }), ZABAVYANE_MS);
    return () => clearTimeout(t);
  }, [tekst]);
  // Полето расте с текста от CSS (field-sizing); където браузърът още не го може, височината се смята тук.
  useLayoutEffect(() => {
    const el = poleRef.current;
    if (!el || window.CSS?.supports?.("field-sizing", "content")) return;
    el.style.height = "auto";
    if (tekst) el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [poleRef, tekst]);

  // Старите предложения стоят, докато дойдат новите: редът не подскача на всяка буква.
  const temi = tekst.trim().length >= OT_ZNAKA && namereni.za ? namereni.temi : [];

  const izchisti = () => {
    setTekst("");
    setNamereni({ za: "", temi: [] });
  };
  const prati = () => {
    const v = tekst.trim();
    if (!v) return;
    izchisti();
    naVapros(v);
    poleRef.current?.focus({ preventScroll: true });
  };
  const naKlavish = (e: KeyboardEvent) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    prati();
  };

  return (
    <form
      hidden={skrit}
      className="pmh-pisane"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        prati();
      }}
    >
      {temi.length > 0 ? (
        <div role="group" aria-label="Предложения" className="pmh-predlozhenia">
          {temi.map((p) => (
            <button
              key={p.kluch}
              type="button"
              className="pmh-btn"
              onClick={() => {
                izchisti();
                naTema(p.kluch, p.etiket);
              }}
            >
              {p.etiket}
            </button>
          ))}
        </div>
      ) : null}
      <div className="pmh-red-pole">
        <textarea
          ref={poleRef}
          className="pmh-pole"
          rows={1}
          value={tekst}
          maxLength={NAI_DALAG_VAPROS}
          aria-label="Напиши въпрос"
          placeholder="Напиши въпрос"
          autoComplete="off"
          enterKeyHint="send"
          onChange={(e) => setTekst(e.target.value)}
          onKeyDown={naKlavish}
        />
        <button type="submit" className="pmh-prati" aria-label="Изпрати" disabled={!tekst.trim()}>
          <SendHorizontal aria-hidden size={20} />
        </button>
        {zatvori}
      </div>
    </form>
  );
}
