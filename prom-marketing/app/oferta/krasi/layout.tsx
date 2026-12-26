import { Golos_Text, Unbounded, JetBrains_Mono } from "next/font/google";
import type { Metadata } from "next";

/** Страница с оферта: анализ и реклама за семеен хотел. */
const golos = Golos_Text({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--pa-ui",
  weight: ["400", "500", "600", "700"],
});

const unbounded = Unbounded({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--pa-display",
  weight: ["600", "700", "900"],
});

const mono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--pa-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Шестте стаи пълни · за Краси · Pro Marketing",
  description:
    "Анализ на семейния хотел в Стамболийски и планът: реклама за резервации от Пловдив и София, две кампании, 3 видеа.",
  robots: { index: false, follow: false },
};

export default function KrasiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${golos.variable} ${unbounded.variable} ${mono.variable} pa-doc`}
    >
      {children}
    </div>
  );
}
