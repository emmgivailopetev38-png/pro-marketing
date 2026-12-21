import type { Metadata, Viewport } from "next";
import { VideoDemo } from "./VideoDemo";
import { withSocial } from "@/lib/seo/social";

/**
 * Лична страница „демо“ за Александър Димитров (палети от Amazon,
 * продажби на живо в TikTok): видеата и клиповете от лайва с Claude на компютъра му.
 * Текстът е 1 към 1 от „Оферти/Александър Димитров - Палети от Amazon/tekst-lending.md“.
 * Лична оферта: не влиза в индекса. Линкът от писмото е с ?k=…, който
 * DemoViewTracker в app/demo/layout.tsx записва в картона.
 */

const TITLE = "Демо за Александър · видеата за TikTok с AI · ProMarketing";
const DESCRIPTION =
  "Демо за Александър: снимаш на телефона както досега, а Claude на компютъра ти реже паузите, слага субтитри, кука в първите 2 секунди, музика и корица.";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/demo/video/aleksandar" },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: "/demo/video/aleksandar",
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

export default function AleksandarVideoPage() {
  return <VideoDemo />;
}
