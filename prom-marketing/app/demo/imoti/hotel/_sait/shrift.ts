import { Playfair_Display } from "next/font/google";

/* Серифът на хотелския сайт (вграден при build, с кирилица в обичайните форми; Cormorant рисува
   „д“, „л“ и „т“ по български и те изглеждат като латински g, Λ и m). Само за заглавията вътре в
   рамката: там гласът е на хотела; извън рамката е ProMarketing с Oswald + Onest. */
export const serif = Playfair_Display({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--f-serif",
  display: "swap",
  preload: false, // виж бележката в ../shriftove.ts
});
