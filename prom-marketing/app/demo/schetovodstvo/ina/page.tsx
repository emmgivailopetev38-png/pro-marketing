import type { Metadata, Viewport } from "next";
import { InaDemo } from "./InaDemo";

/**
 * Лично демо за Ина (счетоводна кантора, среща с Ивайло на 18.12.2026):
 * документите се въвеждат сами, тя само ги проверява. Всичко в демото е примерно.
 * Не влиза в индекса. Линкът от писмото е с ?k=…, който DemoViewTracker в app/demo/layout.tsx записва в картона.
 */

const TITLE = "Демо за Ина · AI в счетоводната кантора · ProMarketing";
const DESCRIPTION =
  "AI чете документите от Viber, имейла и банката и ги въвежда в счетоводната програма. Счетоводителят само проверява.";
const OG_TITLE = "Демо · AI в счетоводната кантора";
const OG_DESCRIPTION = "Документите се въвеждат сами, а ти само ги проверяваш. Пипни демото.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/demo/schetovodstvo/ina" },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: "/demo/schetovodstvo/ina",
    siteName: "ProMarketing",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#f6f4ef",
  colorScheme: "light",
};

export default function InaSchetovodstvoPage() {
  return <InaDemo />;
}
