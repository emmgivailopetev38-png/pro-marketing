import type { Metadata, Viewport } from "next";
import { KameriDemo } from "./KameriDemo";
import { display, tekst } from "./shriftove";

/**
 * Общо демо „AI на камерите“ за собственик на щандове, магазини и заведения.
 * 3 примерни обекта, рисувани кадри, всички числа от един масив (danni.ts).
 * Не влиза в индекса. За външен търговец: <KameriDemo kontakt={…} />.
 */

const TITLE = "AI на камерите · демо · ProMarketing";
const DESCRIPTION = "Колко хора минаха, колко е в касата и какво да провериш. Примерен ден на 3 обекта, от телефона.";
const OG_TITLE = "Трите ти обекта в телефона · демо";
const URL = "https://promarketing.pw/demo/kameri";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: { type: "website", locale: "bg_BG", url: URL, siteName: "ProMarketing", title: OG_TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#1b2660", colorScheme: "light" };

export default function KameriStranitsa() {
  return (
    <div data-demo-kameri="" className={`${display.variable} ${tekst.variable}`}>
      {/* DemoShell е с overflow-x:hidden, а в такъв контейнер лепкавият водач не лепне. */}
      <style>{"html,body{background:#eef2fb;color-scheme:light}div:has(> [data-demo-kameri]){overflow:clip !important}"}</style>
      <KameriDemo />
    </div>
  );
}
