import "../v2/v2-design.css";
import type { Metadata } from "next";

const TITLE = "Видео отзиви · AI системи за малкия бизнес";
const DESCRIPTION = "Клиенти на Pro Marketing разказват на видео какво се промени: строител, кредитен консултант, основател на B2B платформа.";

/** Страничките на партньорите (/t/<slug>) — публични, но noindex и извън sitemap/llms.txt. */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    images: [{ url: "/otzivi/email/ivo.jpg", width: 1040, height: 585 }],
  },
};

export default function TLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
