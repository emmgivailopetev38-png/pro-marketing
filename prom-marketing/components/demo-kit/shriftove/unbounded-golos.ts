import { Unbounded, Golos_Text } from "next/font/google";

/* Широко и смело: фитнес, видео, събития. Заглавията да са кратки. */
const display = Unbounded({ subsets: ["cyrillic", "latin"], weight: ["600", "700"], variable: "--kit-display", display: "swap", preload: false });
const tekst = Golos_Text({ subsets: ["cyrillic", "latin"], weight: ["400", "600", "800"], variable: "--kit-tekst", display: "swap", preload: false });

export const shrift = `${display.variable} ${tekst.variable}`;
