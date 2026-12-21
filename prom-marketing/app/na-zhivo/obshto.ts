import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { UEBINAR_ORIGIN } from "@/lib/uebinar/domen";

/* Общото на двете версии на лендинга (А = /na-zhivo, Б = /na-zhivo/b — A/B тестът, lib/uebinar/ab.ts). */

// Шрифтът на лендинга (Стефчо, 25.11.2026 21:00: „направи текста на лендинг страницата
// Montserrat, готин шрифт е“) — само за тази страница, с кирилица.
export const montserrat = Montserrat({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-nz",
  display: "swap",
});

/**
 * /na-zhivo — записване за безплатното онлайн обучение „Покажи, не продавай“
 * (уебинар фунията „Пари с AI“). Тук водят рекламите.
 * Не се индексира — страница само за реклама.
 * Чистият ѝ адрес е https://ivailopetev.com (началната страница на домейна
 * показва нея — виж proxy.ts и lib/uebinar/domen.ts).
 * Целият текст е в lib/uebinar/na-zhivo.ts.
 */
// Картинката при споделяне (Viber, Messenger, FB) — Ивайло, не логото на
// Pro Marketing. Иконите на ivailopetev.com се сменят в next.config.ts.
const OG_IMAGE = {
  // ?v= — нова дата в картинката (четвъртък, 03.12.2026); Viber/FB кешират по адреса.
  url: `${UEBINAR_ORIGIN}/ivailo/og.jpg?v=0312`,
  width: 1200,
  height: 630,
  alt: "Безплатно обучение на живо „Допълнителен доход с AI“ с Ивайло Петев",
};

export const NA_ZHIVO_METADATA: Metadata = {
  alternates: { canonical: `${UEBINAR_ORIGIN}/` },
  robots: { index: false, follow: false },
  title: { absolute: NA_ZHIVO.meta.title },
  description: NA_ZHIVO.meta.description,
  applicationName: "Ивайло Петев",
  // Иконката в таба и на телефона: Ивайло, с нови адреси (без стария кеш на браузъра).
  icons: {
    icon: [
      { url: "/ivailo/ikona.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/ivailo/ikona-32.png", sizes: "32x32", type: "image/png" },
      { url: "/ivailo/ikona-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/ivailo/ikona.ico",
    apple: [{ url: "/ivailo/ikona-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/ivailo/manifest.webmanifest",
  openGraph: {
    title: NA_ZHIVO.meta.title,
    description: NA_ZHIVO.meta.description,
    type: "website",
    url: `${UEBINAR_ORIGIN}/`,
    siteName: "Ивайло Петев",
    locale: "bg_BG",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: NA_ZHIVO.meta.title,
    description: NA_ZHIVO.meta.description,
    images: [OG_IMAGE.url],
  },
};
