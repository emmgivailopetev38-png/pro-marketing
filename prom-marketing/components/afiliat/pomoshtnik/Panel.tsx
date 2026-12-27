"use client";
/* Прозорецът на помощника. Тегли се при първото отваряне заедно с двигателя и темите и остава
   монтиран, когато е затворен: недописаното не се губи. */

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as KlavishReact, type MouseEvent as KlikReact } from "react";
import { ArrowLeft, List, MessageCircleReply, RotateCcw, X } from "lucide-react";
import { useSkrol } from "@/components/chatbot/useSkrol";
import { useVidimEkran } from "@/components/chatbot/useVidimEkran";
import { KLUCH_POZDRAV, pomoshtnik, type Grupa } from "@/lib/afiliat/pomoshtnik";
import { imaEgn, imaSmetka } from "@/lib/afiliat/pomoshtnik/danni";
import { BlokVid } from "./Blokove";
import { Butoni } from "./Butoni";
import { Myasto } from "./Myasto";
import { Nadolu } from "./Nadolu";
import { Pisane } from "./Pisane";
import { PitaiIvailo } from "./PitaiIvailo";
import { Razdeli } from "./Razdeli";
import { sTemiZaStranicata } from "./stranici";
import { zaEkrana } from "./tekst";
import { NADPIS_OTGOVORENI, useRazgovor } from "./useRazgovor";
import { VsichkiTemi } from "./VsichkiTemi";

export interface PanelProps {
  id: string;
  otvoren: boolean;
  vlyazal: boolean;
  profil: string;
  /** Тема, поискана от страницата. */
  zayavka: string | null;
  naZayavka: () => void;
  naZatvori: () => void;
  naVidyani: (ids: string[]) => void;
}

/** На целия екран: същото условие стои в pomoshtnik.css. */
const TELEFON = "(max-width: 640px), (max-height: 480px)";
const FOKUSNI = "button:not(:disabled), a[href], input, textarea, summary, [tabindex='0']";
const naTelefon = () => window.matchMedia?.(TELEFON).matches ?? false;
const slushaiTelefon = (cb: () => void) => {
  const m = window.matchMedia?.(TELEFON);
  m?.addEventListener?.("change", cb);
  return () => m?.removeEventListener?.("change", cb);
};

export function Panel({ id, otvoren, vlyazal, profil, zayavka, naZayavka, naZatvori, naVidyani }: PanelProps) {
  const { chiy, saobshtenia, kontekst, pishe, posledenVapros, kazhi, kazhiPrateno, imaOtgovoreni, pokazhiOtgovorite, novRazgovor } = useRazgovor({ vlyazal, profil, otvoren, naVidyani });
  const [temi, setTemi] = useState(false);
  const [temiVidyani, setTemiVidyani] = useState(false);
  const [razdel, setRazdel] = useState<{ grupa: Grupa; n: number } | null>(null);
  const [pitaIvailo, setPitaIvailo] = useState(false);
  /** Поправеното във формата към Ивайло: остава, докато не тръгне или човекът не се откаже. `chiy`: на друг профил не се показва. */
  const [chernova, setChernova] = useState<{ chiy: string; tekst: string } | null>(null);
  /** Докато въпросът пътува, формата стои: в нея ще се появи отказът. */
  const prashta = useRef(false);
  const naPrashta = useCallback((x: boolean) => {
    prashta.current = x;
  }, []);
  const skriiFormata = () => {
    if (!prashta.current) setPitaIvailo(false);
  };
  const prozorecRef = useRef<HTMLDivElement>(null);
  const spisakRef = useRef<HTMLDivElement>(null);
  const poleRef = useRef<HTMLTextAreaElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const nisko = useVidimEkran(prozorecRef, otvoren);
  const telefon = useSyncExternalStore(slushaiTelefon, naTelefon, () => false);

  const posledno = saobshtenia.at(-1);
  useSkrol(spisakRef, { otvoren: otvoren && !temi, posledno: posledno?.id, pishe, imaForma: false, pokazhi: 0, neuspeh: false });
  // Два отговора подред (идва отговор от Ивайло): новият също се чете от началото си.
  const predposledno = saobshtenia.at(-2);
  const vtoriPodred = posledno?.ot === "bot" && predposledno?.ot === "bot";
  useEffect(() => {
    const el = spisakRef.current;
    const baloni = el?.querySelectorAll<HTMLElement>("[data-ot]");
    const nov = baloni?.[baloni.length - 1];
    if (otvoren && !temi && vtoriPodred && el && nov) el.scrollTop = Math.max(0, nov.offsetTop - 12);
  }, [otvoren, temi, vtoriPodred, posledno?.id]);

  /** Натиснатият бутон изчезва: фокусът остава в разговора, без да вади клавиатурата. */
  const vSpisaka = () => spisakRef.current?.focus({ preventScroll: true });

  const naTema = (kam: string, nadpis: string) => {
    setTemi(false);
    skriiFormata();
    kazhi({ kam }, nadpis);
    vSpisaka();
  };
  const naVapros = (tekst: string) => {
    setTemi(false);
    skriiFormata();
    kazhi({ tekst }, tekst);
  };
  const naRazdel = (grupa: Grupa) => {
    setRazdel((r) => ({ grupa, n: (r?.n ?? 0) + 1 }));
    setTemiVidyani(true);
    setTemi(true);
  };
  const naStranica = (adres: string) => {
    if (naTelefon()) naZatvori();
    router.push(adres);
  };

  /** На телефон прозорецът покрива страницата: връзка към нея го затваря, иначе човекът не вижда, че се е сменила. */
  const naVrazka = (e: KlikReact) => {
    const a = e.target instanceof Element ? e.target.closest("a") : null;
    if (a?.getAttribute("href")?.startsWith("/") && a.target !== "_blank" && naTelefon()) naZatvori();
  };
  /** На цял екран Tab обикаля само прозореца: страницата отдолу не се вижда. */
  const naTab = (e: KlavishReact) => {
    if (e.key !== "Tab" || !naTelefon()) return;
    const vsichki = [...(prozorecRef.current?.querySelectorAll<HTMLElement>(FOKUSNI) ?? [])].filter((x) => x.getClientRects().length > 0);
    const krai = e.shiftKey ? vsichki[0] : vsichki.at(-1);
    if (!krai || document.activeElement !== krai) return;
    e.preventDefault();
    (e.shiftKey ? vsichki.at(-1) : vsichki[0])?.focus();
  };

  const poeta = useRef<string | null>(null);
  useEffect(() => {
    if (zayavka === poeta.current) return;
    poeta.current = zayavka;
    if (zayavka === null) return;
    naZayavka();
    const t = pomoshtnik.temaPoKluch(zayavka);
    if (t) queueMicrotask(() => naTema(t.kluch, t.etiket));
  });

  useEffect(() => {
    if (!otvoren) return;
    const sPrast = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    (sPrast ? spisakRef.current : poleRef.current)?.focus({ preventScroll: true });
  }, [otvoren]);

  useEffect(() => {
    if (!otvoren) return;
    const naKlavish = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const f = document.activeElement;
      // Прозорецът не е модален на широк екран: Escape в друга форма на страницата не е за него.
      if (!f || f === document.body || prozorecRef.current?.contains(f)) naZatvori();
    };
    document.addEventListener("keydown", naKlavish);
    return () => document.removeEventListener("keydown", naKlavish);
  }, [otvoren, naZatvori]);

  const zatvori = (
    <button type="button" className="pmh-ikona" aria-label="Затвори помощника" onClick={naZatvori}>
      <X aria-hidden size={22} />
    </button>
  );

  const butoni =
    posledno?.ot !== "bot" ? [] : posledno.tema === KLUCH_POZDRAV ? sTemiZaStranicata(posledno.butoni, pathname, pomoshtnik.temaPoKluch) : posledno.butoni;

  return (
    <div ref={prozorecRef} id={id} hidden={!otvoren} role="dialog" aria-modal={telefon || undefined} aria-label="Помощник на афилиейт програмата" className="pmh-prozorec" onKeyDown={naTab}>
      {nisko ? null : (
        <header className="pmh-glava">
          <div className="pmh-glava-red">
            <div>
              <p className="pmh-zaglavie">Помощник</p>
              <p className="pmh-podzaglavie">Готови отговори за програмата, без AI</p>
            </div>
            {zatvori}
          </div>
          <div className="pmh-glava-butoni">
            {/* един и същ бутон: фокусът остава на него */}
            <button
              type="button"
              onClick={() => {
                setTemi(!temi);
                setTemiVidyani(true);
              }}
            >
              {temi ? <ArrowLeft aria-hidden size={18} /> : <List aria-hidden size={18} />} {temi ? "Назад към чата" : "Всички теми"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTemi(false);
                skriiFormata();
                novRazgovor();
                vSpisaka();
              }}
            >
              <RotateCcw aria-hidden size={16} /> Нов разговор
            </button>
          </div>
        </header>
      )}

      {temiVidyani ? <VsichkiTemi skrit={!temi} razdel={razdel} naTema={naTema} naVapros={(t) => { naVapros(t); vSpisaka(); }} naNazad={nisko ? () => setTemi(false) : null} /> : null}

      <div ref={spisakRef} hidden={temi} tabIndex={0} role="region" aria-label="Съобщения и бързи отговори" className="pmh-spisak-saob" onClick={naVrazka}>
        <div role="log" aria-live="polite" aria-label="Разговорът" className="pmh-log">
          {saobshtenia.map((s) => (
            <div key={s.id} data-ot={s.ot} className="pmh-saob">
              <span className="sr-only">{s.ot === "chovek" ? "Ти: " : "Помощникът: "}</span>
              {s.ot === "chovek" ? <p className="pmh-tekst">{zaEkrana(s.tekst)}</p> : s.blokove.map((b, i) => <BlokVid key={i} b={b} vlyazal={kontekst.vlyazal} />)}
            </div>
          ))}
        </div>
        {pishe ? (
          <div className="pmh-pishe" data-testid="pishe">
            <span aria-hidden />
            <span aria-hidden />
            <span aria-hidden />
            <span className="pmh-pishe-tekst">пише…</span>
          </div>
        ) : null}
        {pitaIvailo ? (
          // Сметката не се пише тук, затова формата не я предлага за пращане. `chiy`: друг профил, празна форма.
          <PitaiIvailo
            key={chiy}
            vapros={chernova?.chiy === chiy ? chernova.tekst : imaSmetka(posledenVapros) || imaEgn(posledenVapros) ? "" : posledenVapros}
            naPromyana={(tekst) => setChernova({ chiy, tekst })}
            naPrashta={naPrashta}
            naPraten={() => {
              setPitaIvailo(false);
              setChernova(null);
              kazhiPrateno("Пратих го на Ивайло. Отговорът му ще се появи тук, в помощника.");
              vSpisaka();
            }}
            naOtkaz={() => {
              setPitaIvailo(false);
              setChernova(null);
              vSpisaka();
            }}
          />
        ) : pishe ? null : (
          <Butoni
            butoni={butoni}
            vlyazal={kontekst.vlyazal}
            naTema={naTema}
            naStranica={naStranica}
            naIvailo={() => {
              vSpisaka();
              setPitaIvailo(true);
            }}
          />
        )}
        {imaOtgovoreni && posledno?.ot === "bot" && posledno.tema === KLUCH_POZDRAV && !pishe && !pitaIvailo ? (
          <div className="pmh-red">
            <button
              type="button"
              className="pmh-btn is-vodesht"
              onClick={() => {
                pokazhiOtgovorite();
                vSpisaka();
              }}
            >
              <MessageCircleReply aria-hidden size={18} /> {NADPIS_OTGOVORENI}
            </button>
          </div>
        ) : null}
        {posledno?.ot === "bot" && posledno.tema === KLUCH_POZDRAV && saobshtenia.length === 1 && !pitaIvailo ? <Razdeli naRazdel={naRazdel} /> : null}
        <Myasto spisakRef={spisakRef} />
      </div>

      {temi ? null : <Nadolu spisakRef={spisakRef} sledi={`${posledno?.id} ${pishe} ${pitaIvailo}`} />}
      <Pisane key={chiy} skrit={temi} poleRef={poleRef} naVapros={naVapros} naTema={naTema} zatvori={nisko ? zatvori : null} />
    </div>
  );
}
