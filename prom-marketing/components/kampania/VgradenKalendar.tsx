"use client";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { PickerCloser } from "@/components/booking/CloserSlotPicker";
import type { Poleta } from "@/components/booking/FormaBooking";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import s from "@/components/prezentacia/prezentacia.module.css";
import { VGRADI, popalniOtSaobshtenie, sabitiaZaMeta } from "@/lib/team/vgradi-rules";
import v from "./vgraden.module.css";

/** Съобщение към страницата, в която е вграден календарът. В него няма лични данни. */
function kamStranicata(saobshtenie: Record<string, unknown>) {
  try {
    if (window.parent && window.parent !== window) window.parent.postMessage(saobshtenie, "*");
  } catch {
    /* страницата отвън не е длъжна да слуша */
  }
}

/**
 * Календарът на кампанията в рамка на чужда страница (/kampania/vgradi). Казва на страницата
 * колко е висок, кога човекът е записан и кое да дойде в кадър; приема от нея вече написаните
 * име, телефон, имейл и фирма, за да не се пишат втори път.
 */
export function VgradenKalendar({ closers, greshka, prazno }: { closers: PickerCloser[]; greshka: boolean; prazno: ReactNode }) {
  const korenRef = useRef<HTMLDivElement>(null);
  const [popalni, setPopalni] = useState<Partial<Poleta> | null>(null);

  useEffect(() => {
    const koren = korenRef.current;
    if (!koren || window.parent === window) return;
    const kazhiVisochina = () => kamStranicata({ tip: VGRADI.visochina, visochina: Math.ceil(koren.getBoundingClientRect().height) });
    const nabliudatel = typeof ResizeObserver === "function" ? new ResizeObserver(kazhiVisochina) : null;
    nabliudatel?.observe(koren);
    const priSaobshtenie = (e: MessageEvent) => {
      if (e.source !== window.parent) return;
      const poleta = popalniOtSaobshtenie(e.data);
      // второ съобщение допълва първото: страницата може да праща полетата едно по едно
      if (poleta) setPopalni((dosega) => ({ ...dosega, ...poleta }));
    };
    window.addEventListener("message", priSaobshtenie);
    kazhiVisochina();
    kamStranicata({ tip: VGRADI.gotov });
    return () => {
      nabliudatel?.disconnect();
      window.removeEventListener("message", priSaobshtenie);
    };
  }, []);

  const priZapis = useCallback((zapis: { bookingId: string; slot: string }) => {
    kamStranicata({ tip: VGRADI.zapisan, chas: zapis.slot, sabitia: sabitiaZaMeta(zapis.bookingId) });
  }, []);

  const priKadar = useCallback((kadar: HTMLElement) => {
    const koren = korenRef.current;
    if (!koren) return;
    const ramka = koren.getBoundingClientRect();
    // Първо новата височина, после „покажи“: иначе страницата скролира, докато рамката е още ниска,
    // браузърът спира на старото дъно и формата остава под екрана (календар в края на страницата, телефон).
    kamStranicata({ tip: VGRADI.visochina, visochina: Math.ceil(ramka.height) });
    kamStranicata({ tip: VGRADI.pokazhi, otgore: Math.max(0, Math.round(kadar.getBoundingClientRect().top - ramka.top)) });
  }, []);

  // Линк, който би сменил страницата вътре в рамката, се отваря в нов раздел: останалият сайт не се вгражда.
  const priKlik = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link || link.target === "_blank" || !/^https?:/i.test(link.href)) return;
    e.preventDefault();
    window.open(link.href, "_blank", "noopener,noreferrer");
  }, []);

  const ima = closers.length > 0;
  return (
    <div ref={korenRef} className={v.koren} onClickCapture={priKlik}>
      <div className={s.kalendar}>
        <div className={s.kalendarShapka}>
          <p>{ima ? "Избери ден и час" : "Остави телефона си"}</p>
          <p>Безплатен разговор · 60 минути · онлайн</p>
        </div>
        <RazgovorPicker closers={closers} ti svetla nov greshka={greshka} prazno={prazno} popalni={popalni} onZapisan={priZapis} onKadar={priKadar} />
      </div>
    </div>
  );
}
