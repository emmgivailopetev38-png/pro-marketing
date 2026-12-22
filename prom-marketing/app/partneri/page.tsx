import { Panel3D } from "@/components/scena3d/Glava3D";
import { PartneriHero } from "@/components/partneri/PartneriHero";
import { PartneriServices } from "@/components/partneri/PartneriServices";
import { PartneriProcess } from "@/components/partneri/PartneriProcess";
import { PartneriClosing } from "@/components/partneri/PartneriClosing";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { SeoLinkStrip } from "@/components/seo/SeoLinkStrip";

export default function PartneriPage() {
  return (
    <main data-v2>
      <PartneriHero scena={<Scena3D vid="integracii" razmer="golyama" className="vc-scena" />} />
      <PartneriServices />
      <PartneriProcess />
      <PartneriClosing scena={<Panel3D vid="sreshta" ton="noshtno" />} />
      <SeoLinkStrip />
    </main>
  );
}
