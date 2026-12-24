import { Rubik, Onest } from "next/font/google";

/* Плътно и стегнато, като табела: строителство, сервизи, търговия. */
const display = Rubik({ subsets: ["cyrillic", "latin"], weight: ["700", "800"], variable: "--kit-display", display: "swap", preload: false });
const tekst = Onest({ subsets: ["cyrillic", "latin"], weight: ["400", "600", "800"], variable: "--kit-tekst", display: "swap", preload: false });

export const shrift = `${display.variable} ${tekst.variable}`;
