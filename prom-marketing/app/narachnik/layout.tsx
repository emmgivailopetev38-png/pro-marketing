import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { PageSchema } from "@/components/seo/PageSchema";
import { commissionerPm, montserratPm } from "@/app/v2/shrift";
import { SITE_URL } from "@/lib/seo/site";
import { withSocial } from "@/lib/seo/social";

/**
 * „AI наръчник за собственика“ — безплатният наръчник, към който води лийд
 * рекламата в Meta (екранът „Благодарим“ на формата → бутон „Изтегли наръчника“).
 *
 * Шрифтовете и цветовете са като на сайта (22.12.2026): Montserrat носи
 * заглавията, Commissioner — текста.
 *
 * Страницата е публична и МОЖЕ да се индексира — за разлика от офертите.
 */
const TITLE = "AI наръчник за собственика — безплатен PDF";
const DESCRIPTION =
  "10 задачи, които AI може да поеме във фирмата ти: запитвания, обаждания, CRM, оферти, реклами, отчети и документи, и как да започнеш още днес, евтино.";

export const metadata: Metadata = withSocial({
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/narachnik` },
  openGraph: {
    type: "article",
    locale: "bg_BG",
    url: `${SITE_URL}/narachnik`,
    title: TITLE,
    description: DESCRIPTION,
  },
});

export default function NarachnikLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${montserratPm.variable} ${commissionerPm.variable} nr-doc`}
      style={{ "--nr-ui": "var(--font-pm-text)", "--nr-head": "var(--font-pm)" } as CSSProperties}
    >
      <PageSchema path="/narachnik" name={TITLE} description={DESCRIPTION} crumb="AI наръчник" />
      {children}
    </div>
  );
}
