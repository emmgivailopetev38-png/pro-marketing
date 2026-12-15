import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Партньор · Pro Marketing",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

/** Порталът на партньора — без менюто на сайта, без вход; достъпът е тайният линк. */
export default function PartnyorLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
