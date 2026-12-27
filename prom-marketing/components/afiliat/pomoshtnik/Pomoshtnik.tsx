"use client";
/* ---------------------------------------------------------------------------
   Плаващият бутон на помощника в /afiliat (27.12.2026, без AI).

   На всяка страница идва само този малък файл. Прозорецът, двигателят и темите се
   теглят при първото отваряне и се подгряват, щом човек посочи бутона.
   ⛔ Етикетът е „Отвори помощника“: по „Отвори чата“ zhivo.css крие бутона на телефон.
--------------------------------------------------------------------------- */

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type ComponentType } from "react";
import { MessageCircle } from "lucide-react";
import { GOST_PROFIL } from "@/lib/afiliat/pomoshtnik/tipove";
import { TARGOVCI_VIBER } from "@/lib/site/targovci";
import { izchistiChuzhd } from "./pamet";
import type { PanelProps } from "./Panel";
import { OTVORI, type OtvoriDetail } from "./sabitie";
import "./pomoshtnik.css";

const chast = () => import("./Panel").then((m) => m.Panel);

/** Страници с форма: на таблет бутонът е само икона, за да не покрива „Запиши“. На телефон навсякъде е лента най-долу. */
const S_FORMA = new Set(["/afiliat/zapishi", "/afiliat/registracia", "/afiliat/vhod", "/afiliat/profil"]);

const NYAMA: string[] = [];

/** `profil`: id на влезлия афилиейт или GOST_PROFIL. `novi`: id на отговорите, които още не е видял. */
export function Pomoshtnik({ profil, novi = NYAMA }: { profil: string; novi?: string[] }) {
  const [otvoren, setOtvoren] = useState(false);
  const [Panel, setPanel] = useState<ComponentType<PanelProps> | null>(null);
  const [greshka, setGreshka] = useState(false);
  const [vidyani, setVidyani] = useState<ReadonlySet<string>>(new Set());
  const [zayavka, setZayavka] = useState<string | null>(null);
  const butonRef = useRef<HTMLButtonElement>(null);
  const varniFokus = useRef(false);
  const id = useId();
  const pathname = usePathname();

  const otvori = useCallback((kam?: string) => {
    setGreshka(false);
    setOtvoren(true);
    if (kam) setZayavka(kam);
    chast().then(
      (P) => setPanel(() => P),
      () => setGreshka(true),
    );
  }, []);
  const zatvori = useCallback(() => {
    varniFokus.current = true;
    setOtvoren(false);
  }, []);
  const naZayavka = useCallback(() => setZayavka(null), []);
  const naVidyani = useCallback((ids: string[]) => setVidyani((v) => new Set([...v, ...ids])), []);

  useEffect(() => {
    const naSabitie = (e: Event) => otvori((e as CustomEvent<OtvoriDetail | null>).detail?.kam);
    window.addEventListener(OTVORI, naSabitie);
    return () => window.removeEventListener(OTVORI, naSabitie);
  }, [otvori]);

  useEffect(() => izchistiChuzhd(profil), [profil]);

  // Чак след прерисуването: докато прозорецът е отворен, бутонът е скрит.
  useEffect(() => {
    if (otvoren || !varniFokus.current) return;
    varniFokus.current = false;
    butonRef.current?.focus({ preventScroll: true });
  }, [otvoren]);

  const podgrei = () => {
    if (!Panel) chast().catch(() => {});
  };
  const broi = novi.filter((x) => !vidyani.has(x)).length;

  return (
    <div className="pmh">
      <button
        ref={butonRef}
        type="button"
        hidden={otvoren && Panel !== null}
        aria-label="Отвори помощника"
        aria-haspopup="dialog"
        aria-expanded={otvoren}
        aria-describedby={broi > 0 ? `${id}-novi` : undefined}
        className={`pmh-buton ${S_FORMA.has(pathname ?? "") ? "is-ikona" : ""}`}
        onClick={() => otvori()}
        onPointerEnter={podgrei}
        onFocus={podgrei}
      >
        <MessageCircle aria-hidden size={24} />
        <span className="pmh-buton-tekst">Помощник</span>
        <span className="pmh-buton-lenta">
          <span>Имаш въпрос?</span> Отвори помощника
        </span>
        {broi > 0 ? (
          <span id={`${id}-novi`} className="pmh-znachka">
            <span aria-hidden>{broi}</span>
            <span className="sr-only">{broi === 1 ? "1 нов отговор от Ивайло" : `${broi} нови отговора от Ивайло`}</span>
          </span>
        ) : null}
      </button>

      {Panel ? (
        // Влезе ли друг или излезе ли човекът, разговорът почва наново: линкът и числата са на друг.
        <Panel key={profil} id={id} otvoren={otvoren} vlyazal={profil !== GOST_PROFIL} profil={profil} zayavka={zayavka} naZayavka={naZayavka} naZatvori={zatvori} naVidyani={naVidyani} />
      ) : null}

      {otvoren && !Panel ? (
        <p role="status" className="pmh-zarezhda">
          {greshka ? (
            <>
              Помощникът не се зареди. Натисни пак или <a href={TARGOVCI_VIBER}>пиши на Ивайло във Viber</a>.
            </>
          ) : (
            "Отварям помощника…"
          )}
        </p>
      ) : null}
    </div>
  );
}
