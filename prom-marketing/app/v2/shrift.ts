import { Commissioner, Montserrat } from "next/font/google";

/* Шрифтовете на началната страница (20.12.2026, проучването в PR #538):
   - Montserrat — заглавия, бутони, надзаглавия. Същият като на ivailopetev.com
     (/na-zhivo, Стефчо 25.11.2026), затова марката остава разпознаваема.
   - Commissioner — текстът. По-тесен и по-спокоен, четим на 16–18 px.
   И двата имат българските форми на буквите (locl BGR, включват се с lang="bg")
   и са variable — по един файл на шрифт. Само за началната страница. */
export const montserratPm = Montserrat({
  subsets: ["latin", "cyrillic"],
  variable: "--font-pm",
  display: "swap",
});

export const commissionerPm = Commissioner({
  subsets: ["latin", "cyrillic"],
  variable: "--font-pm-text",
  display: "swap",
});
