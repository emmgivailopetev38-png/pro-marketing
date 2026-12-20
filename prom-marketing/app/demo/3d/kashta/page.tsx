import type { Metadata, Viewport } from "next";
import { InteriorDemo } from "./InteriorDemo";

/**
 * Анонимно демо „Къщата в 3D“: AI агентът, който от чертежа на къщата прави
 * 3 интериора в 3D, сметка за материалите и табло с бюджет от–до.
 * Копие на демо, направено за клиент, без нищо от него: примерна къща,
 * примерни марки и цени. Не влиза в индекса.
 */

const TITLE = "Демо · къщата в 3D от чертежа · ProMarketing";
const DESCRIPTION =
  "Даваш чертежа и AI агентът прави 3 интериора в 3D, сметка за материалите и бюджет от–до. Демо с примерна къща.";
const OG_TITLE = "3 интериора в 3D от чертежа · демо";
const OG_DESCRIPTION =
  "Примерна къща 75 кв. м застроена площ. Разходка в 3 варианта, сметка за материалите и бюджет от–до.";
const URL = "https://promarketing.pw/demo/3d/kashta";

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
    images: [{ url: "/portfolio/3d/kashta.jpg", width: 1200, height: 750 }],
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f5f2",
  colorScheme: "light",
};

export default function KashtaDemoPage() {
  return <InteriorDemo />;
}
