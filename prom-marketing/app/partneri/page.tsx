import { PartneriHero } from "@/components/partneri/PartneriHero";
import { PartneriServices } from "@/components/partneri/PartneriServices";
import { PartneriProcess } from "@/components/partneri/PartneriProcess";
import { PartneriClosing } from "@/components/partneri/PartneriClosing";
import { SeoLinkStrip } from "@/components/seo/SeoLinkStrip";

export default function PartneriPage() {
  return (
    <main data-v2>
      <PartneriHero />
      <PartneriServices />
      <PartneriProcess />
      <PartneriClosing />
      <SeoLinkStrip />
    </main>
  );
}
