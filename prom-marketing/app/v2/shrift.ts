import { Montserrat } from "next/font/google";

/* Шрифтът на началната страница — същият като на ivailopetev.com (/na-zhivo):
   Montserrat с кирилица (Стефчо, 25.11.2026). Само за началната страница. */
export const montserratPm = Montserrat({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-pm",
  display: "swap",
});
