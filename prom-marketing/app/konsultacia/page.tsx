import type { Metadata } from "next";
import { KonsultaciaLanding } from "@/components/direktna/KonsultaciaLanding";

/**
 * /konsultacia — рекламният лендинг на директната фуния (03.12.2026):
 * име + телефон → екипът звъни (виж /api/lead). Не се индексира.
 */
const TITLE = "Безплатен стратегически разговор · Ивайло Петев";
const DESCRIPTION = "Остави име, имейл и телефон — екипът ти звъни и за 10 минути разбираш дали вторият доход с AI е за теб.";

export const metadata: Metadata = {
  alternates: { canonical: "/konsultacia" },
  robots: { index: false, follow: false },
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/konsultacia" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function Page() {
  return <KonsultaciaLanding />;
}
