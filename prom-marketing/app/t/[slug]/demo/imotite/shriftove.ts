import { Onest, Playfair_Display } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър по време на работа). И двата имат кирилица.
   Playfair Display: класически и спокоен, като табела на агенция, за заглавията и корицата на обявата.
   Onest: чист и ясен, с класическа кирилица (без българските ръкописни форми), за текста и интерфейса. */
export const display = Playfair_Display({
  subsets: ["cyrillic", "latin"],
  weight: ["700", "800"],
  variable: "--i-display",
  display: "swap",
});

export const tekst = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--i-tekst",
  display: "swap",
});
