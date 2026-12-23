import { Lora, Commissioner } from "next/font/google";

/* Топла серифна двойка: хотели, красота, храна, лекари. */
const display = Lora({ subsets: ["cyrillic", "latin"], weight: ["600", "700"], variable: "--kit-display", display: "swap" });
const tekst = Commissioner({ subsets: ["cyrillic", "latin"], weight: ["400", "600", "800"], variable: "--kit-tekst", display: "swap" });

export const shrift = `${display.variable} ${tekst.variable}`;
