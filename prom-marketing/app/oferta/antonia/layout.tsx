import { Onest, Playfair_Display } from "next/font/google";
import type { Metadata } from "next";

/** Страница с оферта: AI програма или онлайн курс. */
const onest = Onest({ subsets: ["latin", "cyrillic"], display: "swap", variable: "--ant-ui", weight: ["400", "500", "600", "700"] });
const playfair = Playfair_Display({ subsets: ["latin", "cyrillic"], display: "swap", variable: "--ant-display", weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: "AI за двата ви бизнеса · оферта за Антония",
  description: "Професионален визуален вид и съдържание за текстилния и за новия ви бизнес — с AI, управляван с глас, в двете възможности, които обсъдихме.",
  robots: { index: false, follow: false },
};

export default function AntoniaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${onest.variable} ${playfair.variable} ant-doc`}>{children}</div>;
}
