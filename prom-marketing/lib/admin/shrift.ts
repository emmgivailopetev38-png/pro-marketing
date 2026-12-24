import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";

/**
 * Шрифтовете на новия /admin („Реката“, 24.12.2026): един род с истинска българска
 * кирилица. Sofia Sans е за целия текст, тесният Sofia Sans Extra Condensed е за
 * големите числа и заглавията на страниците. Зареждат се само от обвивката на /admin,
 * затова сайтът и /ekip не ги теглят. Прилагат се от admin-vizia.css под клас .adm3.
 */
export const sofia = Sofia_Sans({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-adm",
});

export const sofiaTesen = Sofia_Sans_Extra_Condensed({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  weight: ["700"],
  variable: "--font-adm-tesen",
});

/** Класовете, които слагат двете променливи върху корена на обвивката. */
export const ADM_SHRIFT_KLASOVE = `${sofia.variable} ${sofiaTesen.variable}`;
