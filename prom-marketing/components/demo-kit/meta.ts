import type { Metadata, Viewport } from "next";
import { TEMI, type Tema } from "./cvetove";

/* Метаданните на личното демо: никога в индекса, с карта за Viber. Картинката идва от opengraph-image.tsx. */

export function demoMeta(m: {
  /** Пълният адрес: https://promarketing.pw/demo/… */
  url: string;
  /** До 50 знака, без цена. */
  title: string;
  /** До 100 знака, една полза. */
  description: string;
  /** Пише се изрично в page.tsx: проверката го търси там. */
  index: false;
  /** За партньорско демо: без referrer. */
  bezReferrer?: boolean;
}): Metadata {
  return {
    title: { absolute: m.title },
    description: m.description,
    alternates: { canonical: m.url },
    robots: { index: m.index, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    ...(m.bezReferrer ? { referrer: "no-referrer" as const } : {}),
    openGraph: { type: "website", locale: "bg_BG", url: m.url, siteName: "ProMarketing", title: m.title, description: m.description },
    twitter: { card: "summary_large_image", title: m.title, description: m.description },
  };
}

/** Цветът на лентата на браузъра = фонът на началото. (В Next 16 themeColor е във viewport, не в metadata.) */
export const demoViewport = (tema: Tema): Viewport => ({ themeColor: TEMI[tema].n, colorScheme: TEMI[tema].tamna ? "dark" : "light" });
