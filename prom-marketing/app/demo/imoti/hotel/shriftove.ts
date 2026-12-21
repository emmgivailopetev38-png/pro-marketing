import { Onest, Oswald } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър). И двата имат кирилица.
   Oswald за заглавията (като табела на хотел), Onest за текста (чисти български форми). */
export const display = Oswald({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--f-display",
  display: "swap",
});

export const tekst = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--f-tekst",
  display: "swap",
});
