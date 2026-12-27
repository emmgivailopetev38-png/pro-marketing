"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { pomoshtnikPrati } from "@/app/afiliat/pomoshtnik-deistvia";
import { NAI_DALAG_VAPROS } from "@/lib/afiliat/pomoshtnik";
import { TARGOVCI_VIBER } from "@/lib/site/targovci";

interface Props {
  vapros: string;
  /** Всяка поправка: прозорецът я пази, ако формата се скрие. */
  naPromyana: (tekst: string) => void;
  naPrashta: (prashta: boolean) => void;
  /** Вика се само след потвърждение от сървъра. */
  naPraten: () => void;
  naOtkaz: () => void;
}

/** „Питай Ивайло“ за влезлите: въпросът тръгва оттук, без да се излиза от чата. */
export function PitaiIvailo({ vapros, naPromyana, naPrashta, naPraten, naOtkaz }: Props) {
  const [tekst, setTekst] = useState(vapros);
  const [prashta, setPrashta] = useState(false);
  const [greshka, setGreshka] = useState<string | null>(null);
  const formaRef = useRef<HTMLFormElement>(null);
  const poleRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const spisak = formaRef.current?.parentElement;
    if (spisak) spisak.scrollTop = spisak.scrollHeight;
    // с пръст човек сам докосва полето: клавиатурата не изскача сама
    if (!window.matchMedia?.("(pointer: coarse)").matches) poleRef.current?.focus({ preventScroll: true });
  }, [greshka]);

  // Сменен профил: формата е на друг, отговорът за стария въпрос не я засяга.
  const zhiv = useRef(true);
  useEffect(() => {
    zhiv.current = true;
    return () => {
      zhiv.current = false;
      naPrashta(false);
    };
  }, [naPrashta]);

  const prati = async (e: FormEvent) => {
    e.preventDefault();
    if (prashta || !tekst.trim()) return;
    setPrashta(true);
    naPrashta(true);
    setGreshka(null);
    const r = await pomoshtnikPrati({ tekst: tekst.trim() }).catch(() => ({ ok: false as const, greshka: "Не получих потвърждение, че въпросът е пратен. Опитай пак или пиши във Viber." }));
    if (!zhiv.current) return;
    naPrashta(false);
    if (r.ok) return naPraten();
    setGreshka(r.greshka);
    setPrashta(false);
  };

  return (
    <form ref={formaRef} className="pmh-karta" aria-label="Питай Ивайло" onSubmit={prati}>
      <label className="pmh-karta-ime" htmlFor="pmh-vapros-ivailo">
        Въпросът ти към Ивайло
      </label>
      <textarea id="pmh-vapros-ivailo" ref={poleRef} className="pmh-pole" rows={3} maxLength={NAI_DALAG_VAPROS} value={tekst} onChange={(e) => {
          setTekst(e.target.value);
          naPromyana(e.target.value);
        }}
      />
      <p className="pmh-malko">Отива при Ивайло с името и телефона от профила ти.</p>
      {greshka ? (
        <p role="alert" className="pmh-greshka">
          {greshka}
        </p>
      ) : null}
      <div className="pmh-red">
        <button type="submit" className="pmh-btn is-glaven" disabled={prashta || !tekst.trim()}>
          {prashta ? "Пращам…" : "Прати"}
        </button>
        {greshka ? (
          <a className="pmh-btn" href={TARGOVCI_VIBER}>
            Пиши във Viber
          </a>
        ) : null}
        <button type="button" className="pmh-btn" onClick={naOtkaz}>
          Отказ
        </button>
      </div>
    </form>
  );
}
