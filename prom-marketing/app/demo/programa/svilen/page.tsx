import type { Metadata, Viewport } from "next";
import { SvilenProgram } from "./SvilenProgram";

/**
 * Лична страница за Свилен Добрев (Езера и градини – СЕД, Русе), след офертата във Viber:
 * нагледно какво получава (оферта от гласово, сайт с два входа, цените, постовете, съобщенията,
 * рекламата, AI-ят на компютъра) + истинските ни видео отзиви. Всички екрани са с примерни данни.
 * Не влиза в индекса. Линкът с ?k=… се записва в картона от DemoViewTracker (app/demo/layout.tsx).
 */

const TITLE = "За Свилен · какво получаваш · ProMarketing";
const OG_TITLE = "Свилен, ето какво получаваш";
const OG_DESCRIPTION = "Оферта с едно гласово, сайт с два входа и истинските ни клиенти на видео.";
const OG_IMAGE = { url: "/demo/svilen/og.jpg", width: 1200, height: 630, alt: "Оферта с едно гласово · Езера и градини – СЕД" };

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: OG_DESCRIPTION,
  alternates: { canonical: "/demo/programa/svilen" },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: "/demo/programa/svilen",
    siteName: "ProMarketing",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION, images: [OG_IMAGE.url] },
};

export const viewport: Viewport = {
  themeColor: "#eef2ea",
  colorScheme: "light",
};

export default function SvilenProgramaPage() {
  return <SvilenProgram />;
}
