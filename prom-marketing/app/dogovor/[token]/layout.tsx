import type { Metadata, Viewport } from "next";
import { Golos_Text, Unbounded } from "next/font/google";

/** Договорът на клиента (/dogovor/<token>, 24.12.2026): светъл лист, четим от телефон. */
const golos = Golos_Text({ subsets: ["latin", "cyrillic"], display: "swap", variable: "--dg-ui", weight: ["400", "500", "600", "700"] });

const unbounded = Unbounded({ subsets: ["latin", "cyrillic"], display: "swap", variable: "--dg-display", weight: ["600", "700"] });

// Без имена и номера: заглавието излиза в прегледа на линка във Viber и WhatsApp.
const ZAGLAVIE = "Договор за преглед и подпис · ProMarketing";
const OPISANIE = "Прочетете договора и го подпишете онлайн.";
export const metadata: Metadata = {
  title: { absolute: ZAGLAVIE },
  description: OPISANIE,
  keywords: null,
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
  openGraph: { title: ZAGLAVIE, description: OPISANIE, siteName: "ProMarketing", type: "website", locale: "bg_BG" },
  twitter: { card: "summary", title: ZAGLAVIE, description: OPISANIE },
};
export const viewport: Viewport = { themeColor: "#f4f6f8", colorScheme: "light" };

export default function DogovorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${golos.variable} ${unbounded.variable} min-h-screen bg-[#f4f6f8] text-[#0b1220] [color-scheme:light] [&_:focus-visible]:outline-[#0e7490] [&_:is(h1,h2,h3)]:tracking-normal`}
      style={{ fontFamily: "var(--dg-ui), system-ui, sans-serif", ["--font-display" as string]: "var(--dg-display), system-ui, sans-serif" }}
    >
      {children}
    </div>
  );
}
