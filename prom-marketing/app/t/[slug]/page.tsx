import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { eBot } from "@/lib/site/chastni-patishta";
import { partnerBySlug, touchVitrina } from "@/lib/partnyor/repository";
import { isValidSlug } from "@/lib/partnyor/rules";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { Vitrina, type VitrinaGrupa } from "@/components/partnyor/Vitrina";
import { nalichniKlipove } from "@/lib/site/otzivi-sreshti-media";
import { VID_LABEL, kuka, patKorica, patLeko, patVideo, poGrupi } from "@/lib/site/otzivi-sreshti";

/** Групите от срещите, които не са клиенти, не влизат (колегите консултанти). */
const BEZ_GRUPI = new Set(["kolegi"]);

async function sreshtiGrupi(): Promise<VitrinaGrupa[]> {
  const klipove = await nalichniKlipove();
  return poGrupi(klipove)
    .filter((g) => !BEZ_GRUPI.has(g.grupa.kluch))
    .map((g) => ({
      ime: g.grupa.ime,
      klipove: g.klipove.map((k) => ({
        id: k.id,
        src: k.leko ? patLeko(k.id) : patVideo(k.id),
        korica: patKorica(k.id),
        opis: `${VID_LABEL[k.vid]}: ${k.etiket}`,
        kuka: kuka(k),
        etiket: `${VID_LABEL[k.vid]} · ${k.etiket}`,
      })),
    }));
}

export const dynamic = "force-dynamic";

/** /t/<slug> — „нейната страничка“: всички видео отзиви + обаждане към партньора. */
export default async function VitrinaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const partner = await partnerBySlug(slug);
  if (!partner) notFound();
  if (!eBot((await headers()).get("user-agent"))) await touchVitrina(partner);
  return (
    <Vitrina
      partner={partner}
      title="Истински хора · истински резултати"
      sub="Собственици на бизнес разказват на видео какво се промени, след като работим заедно. Натиснете ▶ и ги чуйте сами, със звука."
      karti={OTZIVI_VIDEA.map((v) => v.karta)}
      sreshti={await sreshtiGrupi()}
    />
  );
}
