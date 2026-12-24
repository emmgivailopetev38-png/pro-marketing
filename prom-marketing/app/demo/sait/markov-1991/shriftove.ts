import { Onest, Oswald, Yeseva_One } from "next/font/google";

/* Общи шрифтове за концепцията и анализа. Вграждат се при build, без заявки навън. И трите са с кирилица. */
export const zaglavie = Yeseva_One({
  subsets: ["cyrillic", "latin"],
  weight: "400",
  variable: "--m-zaglavie",
  display: "swap",
  preload: false,
});

export const etiket = Oswald({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--m-etiket",
  display: "swap",
  preload: false,
});

export const tekst = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--m-tekst",
  display: "swap",
  preload: false,
});

export const shriftKlasove = `${zaglavie.variable} ${etiket.variable} ${tekst.variable}`;
