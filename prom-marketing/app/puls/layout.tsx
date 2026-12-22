import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { absolute: "Пулс" },
  description: "Всичко, което се случва в бизнеса, на едно място.",
  robots: { index: false, follow: false },
  manifest: "/puls/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Пулс", statusBarStyle: "black-translucent" },
  // По-старите iPhone-и четат само този ред.
  other: { "apple-mobile-web-app-capable": "yes" },
  icons: {
    icon: [{ url: "/puls/ikona-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/puls/apple-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#05070d",
  colorScheme: "dark",
};

export default function PulsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
