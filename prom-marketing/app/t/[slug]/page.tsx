import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { eBot } from "@/lib/site/chastni-patishta";
import { partnerBySlug, touchVitrina } from "@/lib/partnyor/repository";
import { isValidSlug } from "@/lib/partnyor/rules";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { Vitrina } from "@/components/partnyor/Vitrina";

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
    />
  );
}
