import type { Metadata, Viewport } from "next";
import { DimitarDemo } from "./DimitarDemo";
import { display, tekst } from "./shriftove";

/**
 * Лична страница „демо“ за Димитър (нова платформа за настаняване): два AI агента,
 * за съдържанието и за рекламите, на 6 езика. Всичко е примерно и без нищо от
 * концепцията му (иска NDA). Не влиза в индекса. Води го Георги Мандаджиев.
 */

const TITLE = "Демо за Димитър · маркетинг агенти · ProMarketing";
const DESCRIPTION =
  "Два AI агента правят постовете и рекламите за платформа за настаняване, на 6 езика. Демо с примерни данни.";
const OG_TITLE = "Маркетинг агенти за платформа · демо";
const OG_DESCRIPTION = "Два AI агента правят постовете и рекламите на 6 езика. Примерна седмица.";
const URL = "https://promarketing.pw/demo/platforma/dimitar";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: URL,
    siteName: "ProMarketing",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#f4efe4",
  colorScheme: "light",
};

export default function DimitarPlatformaPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <DimitarDemo />
    </div>
  );
}
