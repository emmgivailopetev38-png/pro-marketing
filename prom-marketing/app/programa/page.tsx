import type { Metadata } from "next";
import { ProgramaLanding } from "@/components/direktna/ProgramaLanding";
import { PROGRAMA as c } from "@/lib/site/programa";
import { publicCloserSlots } from "@/lib/team/public-booking";
import { isoToSofiaLocal } from "@/lib/team/time";

/**
 * /programa — кандидатстване за „Пари с AI“ + директно букване на час
 * (директната фуния, 03.12.2026). Часовете са живи → страницата не се кешира.
 * Не се индексира.
 */
export const dynamic = "force-dynamic";

/** Часове до 7 дни напред — като широкия прозорец на /razgovor. */
const MAX_HOURS = 168;

export const metadata: Metadata = {
  alternates: { canonical: "/programa" },
  robots: { index: false, follow: false },
  title: { absolute: c.metaTitle },
  description: c.metaDescription,
  openGraph: {
    title: c.metaTitle,
    description: c.metaDescription,
    type: "website",
    url: "/programa",
    images: [{ url: c.og, width: 1200, height: 630, alt: c.metaTitle }],
  },
  twitter: { card: "summary_large_image", title: c.metaTitle, description: c.metaDescription, images: [c.og] },
};

export default async function Page() {
  // Грешка тук никога не чупи страницата — след кандидатурата пише „Екипът ще ти звънне за час.“
  const closers = (await publicCloserSlots(undefined, { all: true, maxHours: MAX_HOURS }).catch(() => [])).filter(
    (x) => x.slots.length > 0
  );
  const todayKey = isoToSofiaLocal(new Date()).slice(0, 10);
  return <ProgramaLanding closers={closers} todayKey={todayKey} />;
}
