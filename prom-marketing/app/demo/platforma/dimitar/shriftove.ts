import { Geologica, Literata } from "next/font/google";

/* Шрифтовете се вграждат при build (без заявки към външен сървър).
   И двата имат кирилица, гръцки и латиница с ș/ț. Предзареждат се само кирилица и латиница;
   гръцкият и разширената латиница идват по unicode-range, едва когато се натисне EL или RO. */
export const display = Literata({
  subsets: ["cyrillic", "latin"],
  variable: "--d-zaglavie",
  display: "swap",
  preload: false,
});

export const tekst = Geologica({
  subsets: ["cyrillic", "latin"],
  variable: "--d-tekst",
  display: "swap",
  preload: false,
});
