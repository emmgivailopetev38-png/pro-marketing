import { Golos_Text, Nunito } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър по време на работа). И двата имат кирилица.
   Nunito: заоблен и топъл, за заглавията. Golos Text: ясен текст за интерфейс. */
export const display = Nunito({
  subsets: ["cyrillic", "latin"],
  weight: ["700", "800"],
  variable: "--n-display",
  display: "swap",
});

export const tekst = Golos_Text({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--n-tekst",
  display: "swap",
});
