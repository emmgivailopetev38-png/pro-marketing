import type { Metadata } from "next";
import { KonsultaciaUebinar } from "@/components/uebinar/KonsultaciaUebinar";
import { KONSULTACIA_URL, UEBINAR_ORIGIN } from "@/lib/uebinar/domen";
import { NA_ZHIVO_METADATA, montserrat } from "../obshto";
import "../na-zhivo.css";
import "./konsultacia.css";

/**
 * https://ivailopetev.com/konsultacia — безплатният стратегически разговор от
 * рекламата (програмата „Пари с AI“): име + телефон → екипът звъни (/api/lead).
 * От 07.12.2026 е на домейна на уебинара (rewrite в lib/uebinar/domen.ts);
 * promarketing.pw/konsultacia пренасочва насам (proxy.ts). Не се индексира.
 */
const TITLE = "Безплатен стратегически разговор · Ивайло Петев";
const DESCRIPTION = "Остави име, имейл и телефон — екипът ти звъни и за 10 минути разбираш дали вторият доход с AI е за теб.";
const OG_IMAGE = { url: `${UEBINAR_ORIGIN}/ivailo/og.jpg?v=0312`, width: 1200, height: 630 };

export const metadata: Metadata = {
  alternates: { canonical: KONSULTACIA_URL },
  robots: { index: false, follow: false },
  title: { absolute: TITLE },
  description: DESCRIPTION,
  applicationName: "Ивайло Петев",
  icons: NA_ZHIVO_METADATA.icons,
  manifest: NA_ZHIVO_METADATA.manifest,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: KONSULTACIA_URL,
    siteName: "Ивайло Петев",
    locale: "bg_BG",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE.url] },
};

export default function Page() {
  return (
    <div className={montserrat.variable}>
      <KonsultaciaUebinar />
    </div>
  );
}
