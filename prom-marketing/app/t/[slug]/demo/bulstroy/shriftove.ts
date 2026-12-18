import { Onest, Rubik } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър по време на работа). И двата имат кирилица.
   Rubik: стегнат и плътен, като табела на строителна фирма, за заглавията.
   Onest: чист и ясен, с класическа кирилица, за текста и интерфейса. */
export const display = Rubik({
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
