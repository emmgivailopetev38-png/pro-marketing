import type { Metadata, Viewport } from "next";
import { ZayavkiDemo } from "./ZayavkiDemo";
import { withSocial } from "@/lib/seo/social";

/**
 * Лична страница „демо“ за Велизар (Натур Алимент: производство и разнос на месо):
 * AI агентът, който звъни на клиентите по списъка за деня и взима заявките.
 * Лично демо: не влиза в индекса. Линкът от писмото е с ?k=…, който
 * DemoViewTracker в app/demo/layout.tsx записва в картона.
 */

const TITLE = "Демо за Велизар · AI агент за заявките · ProMarketing";
const DESCRIPTION =
  "Демо за Натур Алимент: AI агент звъни на клиентите, при които няма да мине търговец, взима заявката, подсеща за пропуснатото и предлага промоциите.";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/demo/zayavki/natur-aliment" },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: "/demo/zayavki/natur-aliment",
    siteName: "ProMarketing",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
});

export const viewport: Viewport = {
  themeColor: "#f7f6f2",
  colorScheme: "light",
};

export default function NaturAlimentZayavkiPage() {
  return <ZayavkiDemo />;
}
