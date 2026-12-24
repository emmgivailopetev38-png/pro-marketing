import { Golos_Text, Unbounded } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър). И двата имат кирилица. */
export const display = Unbounded({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "700"],
  variable: "--f-display",
  display: "swap",
  preload: false,
});

export const tekst = Golos_Text({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--f-tekst",
  display: "swap",
  preload: false,
});
