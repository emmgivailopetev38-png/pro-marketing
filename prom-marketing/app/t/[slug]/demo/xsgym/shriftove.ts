import { Onest, Unbounded } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър по време на работа). И двата имат кирилица.
   Unbounded: широк и плътен, като надпис на стената в залата, за заглавията и корицата на рийла.
   Onest: стегнат и ясен, с класическа кирилица, за текста и интерфейса. */
export const display = Unbounded({
  subsets: ["cyrillic", "latin"],
  weight: ["600", "800"],
  variable: "--x-display",
  display: "swap",
});

export const tekst = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "700", "800"],
  variable: "--x-tekst",
  display: "swap",
});
