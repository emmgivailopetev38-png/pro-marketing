import type { Metadata } from "next";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { PageSchema } from "@/components/seo/PageSchema";
import { withSocial } from "@/lib/seo/social";

const TITLE = "Бизнес платформа с изкуствен интелект: план в 3 фази";
const DESCRIPTION =
  "План за бизнес платформа с AI в 3 фази: достъпи и табло, клиенти и срещи, после агенти и автоматизации. Виж какво получаваш от всяка фаза.";

export const metadata: Metadata = withSocial({
  alternates: { canonical: "/plan" },
  title: { absolute: TITLE },
  description: DESCRIPTION,
  // Без `robots` нарочно: коренният казва index + max-image-preview:large,
  // а `robots` тук замества целия, заедно с googleBot (24.12.2026).
});

export default function PlanLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageSchema path="/plan" name="План и фази за AI платформа" description={DESCRIPTION} crumb="План и фази" />
      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />
        {children}
        <FooterV2 light />
      </div>
    </>
  );
}
