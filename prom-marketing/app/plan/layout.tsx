import type { Metadata } from "next";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { PageSchema } from "@/components/seo/PageSchema";

export const metadata: Metadata = {
  alternates: { canonical: "/plan" },
  title: "Платформа + AI — план и фази",
  description:
    "Изграждане на бизнес платформа с изкуствен интелект — 3 фази, ясен план и поддръжка.",
  // Досега тази страница беше noindex и същевременно стоеше в картата
  // на сайта — противоречив сигнал, който Search Console отчита като
  // грешка. Страницата е публична, обемна и линкната от менюто, значи
  // мястото ѝ е в индекса.
  robots: { index: true, follow: true },
};

export default function PlanLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageSchema path="/plan" name="План и фази за AI платформа" description="Фази, пакети и поддръжка — как изглежда пътят от първия процес до свързана система." crumb="План и фази" />
      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />
        {children}
        <FooterV2 light />
      </div>
    </>
  );
}
