import type { Metadata, Viewport } from "next";
import { LinkedinDemo } from "./LinkedinDemo";
import { display, tekst } from "./shriftove";

/**
 * Лична страница „демо“ за Левен (почистване и подредба на офиси и кухни):
 * „LinkedIn машината“. 2 изречения след обекта → публикация с неговия поглед
 * за детайла → седмицата за одобрение → коментарите → отчетът в неделя.
 * Всичко е примерно. Лично демо: не влиза в индекса. Линкът се праща от Георги.
 */

const TITLE = "Демо за Левен · публикации за LinkedIn · ProMarketing";
const DESCRIPTION =
  "Казваш 2 изречения след обекта и публикацията за LinkedIn е готова. Одобряваш с едно натискане, в неделя виждаш седмицата в числа. Демо с примерни публикации.";
const OG_TITLE = "Публикации за LinkedIn от 2 изречения · демо";
const OG_DESCRIPTION = "Бележка след обекта, готова публикация, одобрение от телефона. Примерна седмица.";
const URL = "https://promarketing.pw/demo/linkedin/leven";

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
  themeColor: "#f3f6f7",
  colorScheme: "light",
};

export default function LevenLinkedinPage() {
  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <LinkedinDemo />
    </div>
  );
}
