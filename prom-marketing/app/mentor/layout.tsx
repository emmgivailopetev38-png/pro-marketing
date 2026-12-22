import type { Metadata } from "next";

import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { PageSchema } from "@/components/seo/PageSchema";
import { withSocial } from "@/lib/seo/social";

export const metadata: Metadata = withSocial({
  alternates: { canonical: "/mentor" },
  title: "Менторска програма за AI системи",
  description:
          "4-месечна 1-на-1 менторска програма за изграждане на AI системи, автоматизация и CRM маркетинг. 16 седмични сесии, личен ментор, реални проекти.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Менторска програма · AI системи",
    description:
      "16 седмични 1-на-1 сесии за изграждане на AI системи и автоматизация. От идея до собствен AI бизнес или внедряване в твоя текущ.",
    type: "website",
  },
});

export default function MentorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageSchema path="/mentor" name="Менторска програма за AI системи и автоматизация" description="Индивидуално менторство за собственици, които сами строят AI системата на бизнеса си." crumb="Менторство" />
      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />
        {children}
        <FooterV2 light />
      </div>
    </>
  );
}
