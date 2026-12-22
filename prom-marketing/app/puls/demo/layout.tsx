import type { Metadata } from "next";

const OPIS = "Целият бизнес в телефона: запитвания, срещи, плащания и реклами. Демо с измислени данни.";

export const metadata: Metadata = {
  title: { absolute: "Пулс · демо" },
  description: OPIS,
  manifest: "/puls/manifest.webmanifest?demo=1",
  openGraph: { title: "Пулс · демо", description: OPIS, url: "/puls/demo", type: "website", locale: "bg_BG", images: [{ url: "/puls/ikona-512.png", width: 512, height: 512, alt: "Пулс" }] },
  twitter: { card: "summary", title: "Пулс · демо", description: OPIS, images: ["/puls/ikona-512.png"] },
};

export default function PulsDemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
