import { Onest, Oswald } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър). И двата имат кирилица.
   Oswald за заглавията (като табела на хотел), Onest за текста (чисти български форми).
   preload: false, защото иначе шестте файла се зареждат предварително и на началната страница
   (там хотелската зала е само 3D сцена и тези шрифтове не се ползват). */
export const display = Oswald({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--f-display",
  display: "swap",
  preload: false,
});

export const tekst = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--f-tekst",
  display: "swap",
  preload: false,
});
