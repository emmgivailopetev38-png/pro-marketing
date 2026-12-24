import { Oswald, Onest } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър). И двата имат кирилица. */
export const display = Oswald({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--g-display",
  display: "swap",
  preload: false,
});

export const tekst = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--g-tekst",
  display: "swap",
  preload: false,
});
