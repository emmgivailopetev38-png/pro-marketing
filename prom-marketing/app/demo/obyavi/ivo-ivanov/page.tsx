import type { Metadata, Viewport } from "next";
import { ObyaviDemo } from "./ObyaviDemo";

/**
 * Лична страница „демо + оферта“ за Иво Иванов (имоти и автомобили):
 * обявите от imot.bg / mobile.bg / cars.bg във Facebook групите с Claude.
 * Текстът е 1 към 1 от „Оферти/Иво Иванов - Имоти и коли/tekst-lending.md“.
 * Лична оферта: не влиза в индекса. Линкът от писмото е с ?k=…, който
 * DemoViewTracker в app/demo/layout.tsx записва в картона.
 */

const TITLE = "Демо и оферта за Иво · обявите във Facebook групите с AI · ProMarketing";
const DESCRIPTION =
  "Демо и оферта за Иво: Claude взима обявите от imot.bg и mobile.bg, качва ги във Facebook групите, подновява ги и отговаря на първите въпроси.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/demo/obyavi/ivo-ivanov" },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: "/demo/obyavi/ivo-ivanov",
    siteName: "ProMarketing",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#f6f7f4",
  colorScheme: "light",
};

export default function IvoIvanovObyaviPage() {
  return <ObyaviDemo />;
}
