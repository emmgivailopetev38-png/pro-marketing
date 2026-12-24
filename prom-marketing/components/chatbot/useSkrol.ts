"use client";
/* Къде стои списъкът със съобщения: при въпрос, при показана форма, при благодарност и при грешка. */

import { useEffect, useRef, type RefObject } from "react";

export const FORMATA = 'form[aria-label="Остави телефон"]';

/** Полето, в което влиза фокусът на формата: първото, което човекът още не е попълнил. */
export function poleZaFokus(forma: HTMLElement): HTMLInputElement | null {
  const ime = forma.querySelector<HTMLInputElement>('input[name="name"]');
  return ime?.value.trim() ? forma.querySelector<HTMLInputElement>('input[name="phone"]') : ime;
}

const OTSTAP_PX = 12;

/**
 * Докъде да отиде списъкът, за да се вижда полето заедно с етикета му. null = вече се вижда.
 * Ако може, формата застава от началото си; ако тогава полето остава отдолу, води полето.
 */
export function skrolZaPole(m: {
  skrol: number;
  visochina: number;
  forma: number;
  /** Горният край на етикета и долният на полето. */
  gore: number;
  dolu: number;
}): number | null {
  if (m.gore >= m.skrol && m.dolu <= m.skrol + m.visochina) return null;
  const otNachaloto = m.forma - OTSTAP_PX;
  const zaDolnia = m.dolu + OTSTAP_PX - m.visochina;
  return Math.max(0, Math.min(Math.max(otNachaloto, zaDolnia), m.gore));
}

export function useSkrol(
  spisakRef: RefObject<HTMLElement | null>,
  s: {
    otvoren: boolean;
    /** Номерът на последното съобщение. */
    posledno: number | undefined;
    pishe: boolean;
    imaForma: boolean;
    /** Расте всеки път, когато човекът или чатът поиска формата. */
    pokazhi: number;
    neuspeh: boolean;
  },
) {
  const { otvoren, posledno, pishe, imaForma, pokazhi, neuspeh } = s;

  useEffect(() => {
    const el = spisakRef.current;
    if (!otvoren || !el) return;
    const baloni = el.querySelectorAll<HTMLElement>("[data-ot]");
    const nai = baloni[baloni.length - 1];
    // Две съобщения на чата едно след друго има само при благодарността: тя трябва да се види,
    // а не дългият въпрос преди нея. Останала ли е формата (нов номер), благодарността е над нея.
    if (nai?.dataset.ot === "bot" && baloni[baloni.length - 2]?.dataset.ot === "bot") {
      el.scrollTop = el.querySelector(FORMATA) ? Math.max(0, nai.offsetTop - OTSTAP_PX) : el.scrollHeight;
      return;
    }
    // Последният въпрос отива най-горе: дългият отговор се чете от началото, късият се вижда цял.
    const vaprosi = el.querySelectorAll<HTMLElement>('[data-ot="chovek"]');
    const balon = vaprosi[vaprosi.length - 1];
    if (balon) el.scrollTop = Math.max(0, balon.offsetTop - OTSTAP_PX);
  }, [spisakRef, otvoren, posledno, pishe]);

  // Формата се показва само когато има за какво: появила се е, поискана е пак или чатът се отваря.
  // Обикновен въпрос при отворена форма не скача към нея, иначе отговорът му остава скрит.
  const chaka = useRef(true);
  useEffect(() => {
    chaka.current = true;
  }, [otvoren, imaForma, pokazhi]);
  useEffect(() => {
    const el = spisakRef.current;
    const f = el?.querySelector<HTMLElement>(FORMATA);
    // чак след „пише“: горният ефект мести списъка и при появата на отговора
    if (!chaka.current || !otvoren || !imaForma || pishe || !el || !f) return;
    chaka.current = false;
    const pole = poleZaFokus(f);
    if (!pole) return;
    const kade = skrolZaPole({
      skrol: el.scrollTop,
      visochina: el.clientHeight,
      forma: f.offsetTop,
      gore: (pole.parentElement ?? pole).offsetTop,
      dolu: pole.offsetTop + pole.offsetHeight,
    });
    if (kade !== null) el.scrollTop = kade;
  }, [spisakRef, otvoren, imaForma, pokazhi, pishe]);

  useEffect(() => {
    const el = spisakRef.current;
    const g = el?.querySelector<HTMLElement>("[data-neuspeh]");
    if (!neuspeh || !el || !g) return;
    // „Не се изпрати“ стои под бутона: показваме го, ако е останало под видимото.
    const dolu = g.offsetTop + g.offsetHeight + OTSTAP_PX;
    if (dolu > el.scrollTop + el.clientHeight) el.scrollTop = dolu - el.clientHeight;
  }, [spisakRef, neuspeh, imaForma]);
}
