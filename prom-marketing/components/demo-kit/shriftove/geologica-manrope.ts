import { Geologica, Manrope } from "next/font/google";

/* Чисто и техническо: счетоводство, софтуер, имоти. */
const display = Geologica({ subsets: ["cyrillic", "latin"], weight: ["700", "800"], variable: "--kit-display", display: "swap", preload: false });
const tekst = Manrope({ subsets: ["cyrillic", "latin"], weight: ["400", "600", "800"], variable: "--kit-tekst", display: "swap", preload: false });

export const shrift = `${display.variable} ${tekst.variable}`;
