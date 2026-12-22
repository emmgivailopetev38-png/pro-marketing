"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, LayoutGrid, List, Settings2 } from "lucide-react";
import type { PulsDnes, PulsNastroiki, PulsSabitie, PulsUstroistvo } from "@/lib/puls/types";
import { useLenta } from "./useLenta";
import type { Filtar } from "./spisak";
import { EkranDnes } from "./EkranDnes";
import { EkranLenta } from "./EkranLenta";
import { EkranBiznes } from "./EkranBiznes";
import { EkranNastroiki } from "./EkranNastroiki";
import { EkranNastroikiDemo } from "./EkranNastroikiDemo";
import "./puls.css";
import "./puls-ekrani.css";

export interface PulsAppProps {
  rezhim: "zhivo" | "demo";
  dnes: PulsDnes;
  sabitia: PulsSabitie[];
  nastroiki: PulsNastroiki;
  ustroistva: PulsUstroistvo[];
  vapidKey: string | null;
  qrSvg: string | null;
  /** /puls?s=<id> — събитието, от което идва известието */
  otvoriId?: string | null;
  /** какво не се е заредило на сървъра */
  greshki?: string[];
}

type Tab = "dnes" | "lenta" | "biznes" | "nastroiki";
const TABOVE = [
  { key: "dnes", ime: "Днес", Ikona: Activity },
  { key: "lenta", ime: "Лента", Ikona: List },
  { key: "biznes", ime: "Бизнесът", Ikona: LayoutGrid },
  { key: "nastroiki", ime: "Настройки", Ikona: Settings2 },
] as const;

export function PulsApp(p: PulsAppProps) {
  const zhivo = p.rezhim === "zhivo";
  const [tab, setTab] = useState<Tab>(p.otvoriId ? "lenta" : "dnes");
  const [filtar, setFiltar] = useState<Filtar>("vsichki");
  const [otvoreno, setOtvoreno] = useState<string | null>(p.otvoriId ?? null);
  const [saobshtenie, setSaobshtenie] = useState<string | null>(null);
  const kamRef = useRef<string | null>(p.otvoriId ?? null);

  const chasRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saobshti = useCallback((t: string) => {
    clearTimeout(chasRef.current);
    setSaobshtenie(t);
    chasRef.current = setTimeout(() => setSaobshtenie(null), 4500);
  }, []);
  useEffect(() => () => clearTimeout(chasRef.current), []);

  const l = useLenta({ zhivo, dnes: p.dnes, sabitia: p.sabitia, filtar, pauza: tab === "lenta" && otvoreno !== null, saobshti });

  // Значката върху иконата на телефона.
  useEffect(() => {
    if (!zhivo) return;
    if (l.neprocheteni > 0) navigator.setAppBadge?.(l.neprocheteni).catch(() => undefined);
    else navigator.clearAppBadge?.().catch(() => undefined);
  }, [zhivo, l.neprocheteni]);

  // Смяна на екран: горе, освен ако отиваме към точно събитие.
  useEffect(() => {
    const id = kamRef.current;
    const el = id ? document.getElementById(`puls-${id}`) : null;
    if (el) el.scrollIntoView({ block: "center", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [tab, filtar]);

  // Идваме от известие: отбелязваме го и чистим адреса, за да не се отваря пак.
  const { prochti } = l;
  const parvoRef = useRef(p.otvoriId);
  useEffect(() => {
    const id = parvoRef.current;
    if (!id) return;
    parvoRef.current = null;
    window.history.replaceState(null, "", window.location.pathname);
    const chas = setTimeout(() => void prochti(id), 0);
    return () => clearTimeout(chas);
  }, [prochti]);

  const otidi = (t: Tab) => { kamRef.current = null; setOtvoreno(null); setTab(t); };
  const izberi = (f: Filtar) => { kamRef.current = null; setOtvoreno(null); setFiltar(f); void l.zaredi(f); };
  const razgani = (s: PulsSabitie) => {
    setOtvoreno((o) => (o === s.id ? null : s.id));
    if (!s.procheteno_at) void l.prochti(s.id);
  };
  const kamSabitie = (s: PulsSabitie) => {
    kamRef.current = s.id;
    setFiltar("vsichki");
    setTab("lenta");
    setOtvoreno(s.id);
    if (!s.procheteno_at) void l.prochti(s.id);
  };

  return (
    <div className="puls" data-rezhim={p.rezhim}>
      <div className="puls-gore">
        {!zhivo && <p className="puls-demo-lenta">ДЕМО · измислени данни за пример</p>}
      </div>
      <nav className="puls-menu" aria-label="Екрани">
        <div className="puls-marka">
          <svg viewBox="0 0 48 28" aria-hidden="true"><path d="M1 16h11l4-6 5 15 7-23 5 17 3-3h11" /></svg>
          <span>Пулс</span>
        </div>
        {TABOVE.map(({ key, ime, Ikona }) => (
          <button key={key} type="button" className="puls-tab" aria-current={tab === key ? "page" : undefined} onClick={() => otidi(key)}>
            <span className="puls-tab-ikona">
              <Ikona aria-hidden="true" />
              {key === "lenta" && l.neprocheteni > 0 && (
                <span className="puls-broi"><span aria-hidden="true">{l.neprocheteni > 99 ? "99+" : l.neprocheteni}</span><span className="puls-skrit"> {l.neprocheteni} непрочетени</span></span>
              )}
            </span>
            {ime}
          </button>
        ))}
      </nav>
      <main className="puls-ekran" id="top">
        {!!p.greshki?.length && <p className="puls-greshka" role="status">Не успях да заредя {p.greshki.join(", ")}. Останалото работи.</p>}
        {tab === "dnes" && (
          <EkranDnes demo={!zhivo} dnes={l.dnes} sabitia={l.vsichki} sega={l.sega} novi={l.novi} zarezhda={l.zarezhda}
            obnovi={() => void l.obnovi(true)} kamSabitie={kamSabitie} kamLenta={() => { izberi("vsichki"); otidi("lenta"); }} saobshti={saobshti} />
        )}
        {tab === "lenta" && (
          <EkranLenta demo={!zhivo} sabitia={l.vidimi} vsichki={l.vsichki} neprocheteni={l.neprocheteni} oblasti={l.dnes.oblasti} sega={l.sega} novi={l.novi}
            filtar={filtar} izberi={izberi} otvoreno={otvoreno} razgani={razgani} prochtiVsichki={() => void l.prochti()}
            imaOshte={l.imaOshte} oshte={() => void l.oshte()} zarezhda={l.zarezhda} />
        )}
        {tab === "biznes" && (
          <EkranBiznes demo={!zhivo} dnes={l.dnes} sega={l.sega} kamTema={(t) => { izberi(t); otidi("lenta"); }} saobshti={saobshti} />
        )}
        {/* Живите настройки стоят заредени и скрити: иначе смяната на екрана връща старите стойности. */}
        {zhivo
          ? <div hidden={tab !== "nastroiki"}><EkranNastroiki nastroiki={p.nastroiki} ustroistva={p.ustroistva} zaredeni={!p.greshki?.some((g) => g === "настройките" || g === "устройствата")} vapidKey={p.vapidKey} qrSvg={p.qrSvg} saobshti={saobshti} /></div>
          : tab === "nastroiki" && <EkranNastroikiDemo saobshti={saobshti} />}
      </main>
      <div className="puls-saobshtenie" role="status" aria-live="polite">{saobshtenie && <p>{saobshtenie}</p>}</div>
    </div>
  );
}
