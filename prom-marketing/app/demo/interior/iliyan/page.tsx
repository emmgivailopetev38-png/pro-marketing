import type { Metadata, Viewport } from "next";
import { InteriorDemo } from "./InteriorDemo";

/**
 * Лична страница „демо“ за Илиян (дървени къщи и интериор): AI агентът,
 * който от размерите на апартамента прави 3 интериора в 3D, сметка за
 * материалите и бюджет от–до за брокера. Примерен апартамент.
 * Лично демо: не влиза в индекса. Линкът се праща от Георги.
 */

const TITLE = "Демо за Илиян · AI агент за интериор · ProMarketing";
const DESCRIPTION =
  "Даваш размерите и AI агентът прави 3 интериора в 3D, сметка за материалите и бюджет от–до за брокера. Демо с твоите марки и примерен апартамент.";
const OG_TITLE = "3 интериора в 3D от размерите · демо";
const OG_DESCRIPTION =
  "Разходка в 3 варианта, сметка за материалите и бюджет от–до за брокера. Примерен апартамент.";
const URL = "https://promarketing.pw/demo/interior/iliyan";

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
  themeColor: "#f6f5f2",
  colorScheme: "light",
};

export default function IliyanInteriorPage() {
  return <InteriorDemo />;
}
