import type { Metadata } from "next";
import { BookingStranica } from "@/components/booking/BookingStranica";
import { JsonLd } from "@/components/seo/JsonLd";
import { graph } from "@/lib/seo/schema";
import { videaOtOtzivi } from "@/lib/seo/videa";
import { withSocial } from "@/lib/seo/social";
import { IVO, STROITEL } from "@/lib/site/otzivi-videa";
import { branshOtZa } from "@/lib/site/priziv";
import { publicCloserSlots } from "@/lib/team/public-booking";

/**
 * /booking (04.12.2026, Ивайло): „на сайта да пише, че консултацията е с мен,
 * а реално календарът да препраща 50/50 към Тео и към Георги — там нататък те
 * хващат клиента“.
 *
 * Един календар без имена на консултанти: общите свободни часове на всички
 * клоузъри с график в CRM-а (Георги + Теодор, по 60 мин). При записа системата
 * избира наслуки от свободните в този час → при двама свободни е 50/50, а ако е
 * свободен само единият, отива при него. Картонът, срещата и Meet линкът са на
 * клоузъра (bookWithCloser), поканата до човека е „Среща с ProMarketing ·
 * Ивайло Петев“. Cal.com (konsultacia-georgi, consultation) вече не е тук.
 * Часовете са живи, затова страницата не се кешира.
 *
 * 15.12.2026 (Теодор: „да не подведем някой клиент“; Ивайло: „ще го променим с екипа“):
 * страницата казва истината. Консултацията е с консултант от екипа на Ивайло Петев,
 * системата после я строят Ивайло и екипът.
 *
 * 24.12.2026: страницата казва същото като видеата, които водят към нея (консултация,
 * демо, тестов период). Самата страница е в components/booking/BookingStranica.tsx.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = withSocial({
  alternates: { canonical: "/booking" },
  title: "Безплатна консултация и демо за фирмата ти",
  description:
    "60 минути онлайн с консултант от екипа на Ивайло Петев. После ти правим безплатно демо за твоята фирма и пробваш системата в тестов период. Избери ден и час.",
});

export default async function BookingPage({ searchParams }: { searchParams: Promise<{ za?: string | string[] }> }) {
  const { za } = await searchParams;
  // Грешка тук никога не чупи страницата: календарът показва телефона и имейла.
  const vsichki = await publicCloserSlots(undefined, { all: true }).catch((e: unknown) => {
    console.error("[booking] часовете не се заредиха:", e instanceof Error ? e.message : e);
    return null;
  });
  // Нито един консултант = базата не е отговорила; „изчерпаха се“ е само когато ги има, но без часове.
  const closers = (vsichki ?? []).filter((c) => c.slots.length > 0);
  return (
    <>
      {/* Двата отзива до календара (BookingStranica) — маркирани като видеа. */}
      <JsonLd json={graph(videaOtOtzivi([STROITEL, IVO]))} />
      <BookingStranica closers={closers} greshka={!vsichki?.length} za={branshOtZa(typeof za === "string" ? za : null)} />
    </>
  );
}
