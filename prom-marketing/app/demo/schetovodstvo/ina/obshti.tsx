"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { DOKUMENTI, type Reshenie } from "./danni";

// U+FE0E: ▶ да остане знак, а не емоджи (iPhone го рисува като синьо квадратче).
export const PLAY = "▶︎";

export type EkranId = "dokumenti" | "poshta" | "nap" | "fakturi" | "otchet";

export const EKRANI: { id: EkranId; ikona: string; ime: string; zaKogo: string; chas: string }[] = [
  { id: "dokumenti", ikona: "📥", ime: "Документите", zaKogo: "ти, сутрин с кафето", chas: "Четвъртък 10.12 · 07:40" },
  { id: "poshta", ikona: "✉️", ime: "Пощата по фирми", zaKogo: "когато отвориш пощата", chas: "Четвъртък 10.12 · 09:15" },
  { id: "nap", ikona: "🏛", ime: "НАП и писмата", zaKogo: "след ДДС-то", chas: "Четвъртък 10.12 · 11:00" },
  { id: "fakturi", ikona: "🧾", ime: "Фактурите на кантората", zaKogo: "на 1-во число", chas: "Вторник 01.12 · 08:30" },
  { id: "otchet", ikona: "📲", ime: "Отчетът в 8:00", zaKogo: "на телефона ти", chas: "Петък 11.12 · 08:00" },
];

/** Правата пътека на водача: 7 стъпки (и на телефон, и на компютър). Уау-то е стъпка 2. */
export const STAPKI: { ekran: EkranId; zaglavie: string; podskazka: string; deystvie?: "pusni" | "snimai" }[] = [
  { ekran: "dokumenti", zaglavie: `Сутринта те чакат ${DOKUMENTI.length} документа`, podskazka: "Дошли са от снощи от Viber, имейл, снимки и банката. Натисни „Пусни сутринта“." },
  { ekran: "dokumenti", zaglavie: "AI ги чете и ги въвежда", podskazka: "Гледай как всеки документ влиза в програмата. Където не е сигурен, пита теб.", deystvie: "pusni" },
  { ekran: "dokumenti", zaglavie: "Снимай фактура сама", podskazka: "Избери снимка и виж как полетата се попълват пред очите ти.", deystvie: "snimai" },
  { ekran: "poshta", zaglavie: "Пощата е подредена по фирми", podskazka: "Натисни писмо и виж какво иска клиентът и готовия отговор." },
  { ekran: "nap", zaglavie: "Влизаш в НАП с КЕП, AI минава фирмите", podskazka: "Натисни „Влязох с КЕП“. После виж писмото до всяка фирма." },
  { ekran: "fakturi", zaglavie: "Фактурите на кантората са готови", podskazka: "На 1-во число всички са готови. Натисни „Одобри“." },
  { ekran: "otchet", zaglavie: "Отчетът в 8:00 и твоята задача", podskazka: "Прочети отчета. После му кажи задача с думи." },
];

/** Общото състояние, което екраните четат. Всичко се смята от danni.ts. */
export type Sistema = {
  namaleno: boolean;
  samSi: boolean;
  setSamSi: (v: boolean) => void;
  reshenie: Reshenie;
  setReshenie: (r: Reshenie) => void;
  snimani: string[];
  dobaviSnimka: (id: string) => void;
  napGotovo: boolean;
  setNapGotovo: (v: boolean) => void;
  pismaOdobreni: boolean;
  setPismaOdobreni: (v: boolean) => void;
  fakturiOdobreni: boolean;
  setFakturiOdobreni: (v: boolean) => void;
  lentaGotova: boolean;
};

const MQ = "(prefers-reduced-motion: reduce)";

export function useNamalenoDvizhenie(): boolean {
  return useSyncExternalStore(
    (izvestie) => {
      const m = window.matchMedia(MQ);
      m.addEventListener("change", izvestie);
      return () => m.removeEventListener("change", izvestie);
    },
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}

export function skroliDo(id: string, plavno: boolean) {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: plavno ? "smooth" : "auto", block: "start" });
  });
}

/** Брояч на време, който тече само докато `teche` е true. Вика `tik(stapka)` на всеки 100 ms. */
export function useTiker(teche: boolean, tik: (ms: number) => void, interval = 100) {
  const ref = useRef(tik);
  useEffect(() => {
    ref.current = tik;
  });
  useEffect(() => {
    if (!teche) return;
    const t = window.setInterval(() => ref.current(interval), interval);
    return () => window.clearInterval(t);
  }, [teche, interval]);
}

export function Otmetka() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
