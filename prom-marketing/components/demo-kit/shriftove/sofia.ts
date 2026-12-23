import { Sofia_Sans_Condensed, Sofia_Sans } from "next/font/google";

/* Българска кирилица, тясно и делово: транспорт, производство, офиси. */
const display = Sofia_Sans_Condensed({ subsets: ["cyrillic", "latin"], weight: ["700", "800"], variable: "--kit-display", display: "swap" });
const tekst = Sofia_Sans({ subsets: ["cyrillic", "latin"], weight: ["400", "600", "800"], variable: "--kit-tekst", display: "swap" });

export const shrift = `${display.variable} ${tekst.variable}`;
