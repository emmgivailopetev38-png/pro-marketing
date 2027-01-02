import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";

/* Sofia Sans: българска шрифтова фамилия. Тясната е за заглавия и броячи, обикновената за четене.
   Шрифтовете се вграждат при build, без заявки към външен сървър. */
export const display = Sofia_Sans_Extra_Condensed({
  subsets: ["cyrillic", "latin"],
  weight: ["700", "800"],
  variable: "--k-display",
  display: "swap",
});

export const tekst = Sofia_Sans({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--k-tekst",
  display: "swap",
});
