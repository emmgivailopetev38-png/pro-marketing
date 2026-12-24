import { Panel3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { AuditLanding } from "@/components/audit/AuditLanding";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { Sadarzhanie } from "./Sadarzhanie";
import { withSocial } from "@/lib/seo/social";

export const metadata: Metadata = withSocial({
  alternates: { canonical: "/automation-audit" },
  title: "Безплатен AI одит на автоматизациите",
  description:
    "Оставяш телефон — получаваш 60-минутен безплатен одит: кои процеси в бизнеса ти губят пари и кои се автоматизират първи. Без ангажимент.",
  openGraph: {
    title: "Безплатен AI одит — кои процеси ти губят пари?",
    description: "60 минути, конкретен план, нула ангажимент. Остави телефон и ние звъним.",
    locale: "bg_BG",
    type: "website",
  },
});

export default function AutomationAuditPage() {
  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light />
      <AuditLanding
        scenaNamirame={<Panel3D vid="filtar" />}
        scenaKrai={<Scena3D vid="obratno" razmer="golyama" className="max-lg:hidden" />}
        sadarzhanie={<Sadarzhanie />}
      />
      <FooterV2 light />
    </div>
  );
}
