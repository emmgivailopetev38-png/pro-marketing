import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import type { Metadata } from "next";

import { PageSchema } from "@/components/seo/PageSchema";
import { withSocial } from "@/lib/seo/social";

export const metadata: Metadata = withSocial({
  title: "Партньорска програма за маркетинг агенции",
  description:
    "White-label AI автоматизация за маркетинг агенции, обслужващи хотели и имотни агенции. Ние сме твоят execution екип — 30–60 дни до handover.",
  alternates: { canonical: "https://promarketing.pw/partneri" },
});

export default function PartneriLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageSchema path="/partneri" name="Партньорска програма за маркетинг агенции" description="Работи с нас: препоръчваш клиенти за AI автоматизация и получаваш комисионна." crumb="Партньори" />
      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />
        {children}
        <FooterV2 light />
      </div>
    </>
  );
}
