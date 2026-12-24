"use client";

import "./reka.css";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type JSX, type ReactNode } from "react";

import type { RekaChovek } from "@/lib/viz/reka";

const TRAE = 240;

/**
 * Страничното чекмедже: списъкът зад едно число. Истински <dialog> в горния слой на
 * браузъра, затова фокусът сам остава вътре и се връща, а Esc затваря. Стои там, където
 * е сложено в дървото, и така наследява цветовете на .adm3.
 */
export function Chekmedzhe(props: {
  otvoreno: boolean;
  naZatvori: () => void;
  zaglavie: string;
  /** готов низ: „38“ или „8 700 €“ */
  chislo?: string;
  /** коралово число; само за проблем */
  trevoga?: boolean;
  opisanie?: string;
  /** бутони или линкове, които стоят долу */
  dolu?: ReactNode;
  children?: ReactNode;
}): JSX.Element | null {
  const { otvoreno, naZatvori, zaglavie, chislo, trevoga, opisanie, dolu, children } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const zatvori = useRef<HTMLButtonElement>(null);
  const id = useId();
  /* докато се плъзга навън, още е в дървото */
  const [vDarvoto, setVDarvoto] = useState(otvoreno);
  if (otvoreno && !vDarvoto) setVDarvoto(true);

  useEffect(() => {
    const d = ref.current;
    if (!d || !vDarvoto) return;
    if (otvoreno) {
      if (!d.open) {
        d.showModal();
        zatvori.current?.focus();
      }
      const koren = document.documentElement;
      const predi = koren.style.overflow;
      koren.style.overflow = "hidden";
      return () => {
        koren.style.overflow = predi;
      };
    }
    const t = setTimeout(() => {
      d.close();
      setVDarvoto(false);
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : TRAE);
    return () => clearTimeout(t);
  }, [otvoreno, vDarvoto]);

  if (!vDarvoto) return null;
  return (
    <dialog
      ref={ref}
      className="chekm"
      data-zatvarya={!otvoreno || undefined}
      aria-labelledby={`${id}-z`}
      aria-describedby={opisanie ? `${id}-o` : undefined}
      onCancel={(e) => {
        e.preventDefault();
        naZatvori();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) naZatvori();
      }}
    >
      <div className="chekm-list">
        <header className="chekm-glava">
          <h2 id={`${id}-z`}>{zaglavie}</h2>
          <button type="button" ref={zatvori} className="chekm-zatvori" onClick={naZatvori}>
            <X size={18} aria-hidden /> Затвори
          </button>
        </header>
        {chislo ? (
          <p className="chekm-chislo" data-trevoga={trevoga || undefined}>
            {chislo}
          </p>
        ) : null}
        {opisanie ? (
          <p className="chekm-opisanie" id={`${id}-o`}>
            {opisanie}
          </p>
        ) : null}
        <div className="chekm-tyalo">{children}</div>
        {dolu ? <footer className="chekm-dolu">{dolu}</footer> : null}
      </div>
    </dialog>
  );
}

/** Списък хора за чекмеджето: име, пояснение и линк към картона. */
export function SpisakHora(props: { hora: RekaChovek[]; /** колко са всички, ако тук са само част */ obshto?: number }): JSX.Element {
  const { hora, obshto } = props;
  if (hora.length === 0) return <p className="chekm-prazno">Тук няма никого.</p>;
  return (
    <>
      <ul className="chekm-hora">
        {hora.map((h) => {
          const red = (
            <>
              <span className="chekm-ime">
                <b>{h.ime}</b>
                {h.pod ? <small>{h.pod}</small> : null}
              </span>
              {h.href ? <ArrowRight size={17} aria-hidden /> : null}
            </>
          );
          return <li key={h.id}>{h.href ? <Link href={h.href} prefetch={false}>{red}</Link> : <div>{red}</div>}</li>;
        })}
      </ul>
      {obshto && obshto > hora.length ? (
        <p className="chekm-oshte">
          Тук са {hora.length} от {obshto}.
        </p>
      ) : null}
    </>
  );
}
