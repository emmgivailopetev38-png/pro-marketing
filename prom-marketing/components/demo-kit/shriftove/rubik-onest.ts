import { Rubik, Onest } from "next/font/google";

/* Плътно и стегнато, като табела: строителство, сервизи, търговия. */
const display = Rubik({ subsets: ["cyrillic", "latin"], weight: ["700", "800"], variable: "--kit-display", display: "swap" });
const tekst = Onest({ subsets: ["cyrillic", "latin"], weight: ["400", "600", "800"], variable: "--kit-tekst", display: "swap" });

export const shrift = `${display.variable} ${tekst.variable}`;
