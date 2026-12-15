import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { eBot } from "@/lib/site/chastni-patishta";
import { partnerBySlug, showcaseByCode, touchShowcase } from "@/lib/partnyor/repository";
import { isValidCode, isValidSlug } from "@/lib/partnyor/rules";
import { otzivPoKey, type Karta } from "@/lib/site/otzivi-videa";
import { Vitrina } from "@/components/partnyor/Vitrina";

export const dynamic = "force-dynamic";

/** /t/<slug>/<code> — „Подбрано за <фирма>“: само избраните видеа. Гледането обновява броячите (без Telegram). */
export default async function ShowcasePage({ params }: { params: Promise<{ slug: string; code: string }> }) {
  const { slug, code } = await params;
  if (!isValidSlug(slug) || !isValidCode(code)) notFound();
  const partner = await partnerBySlug(slug);
  if (!partner) notFound();
  const s = await showcaseByCode(partner, code);
  if (!s) notFound();
  const karti = s.video_ids.map((k) => otzivPoKey(k)?.karta).filter((k): k is Karta => !!k);
  if (karti.length === 0) notFound();
  if (!eBot((await headers()).get("user-agent"))) await touchShowcase(partner, s);
  return (
    <Vitrina
      partner={partner}
      title={`Подбрано за ${s.title}`}
      sub="Няколко кратки видеа от наши клиенти, с техните думи. Натиснете ▶ и ги чуйте, със звука."
      karti={karti}
    />
  );
}
