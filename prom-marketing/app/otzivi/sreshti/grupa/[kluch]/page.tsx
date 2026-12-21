/* /otzivi/sreshti/grupa/<група> — само една група от „Отзиви от срещите“ (15.12.2026). */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CHESTEN_RED, PAT_VSICHKI, SRESHTI_GRUPI, klipoveNaGrupa, nameriGrupa, patGrupa } from "@/lib/site/otzivi-sreshti";
import { nalichniKlipove } from "@/lib/site/otzivi-sreshti-media";
import { Glava, Mreja, NOINDEX, Shell, Zapishi, ogKorica } from "../../SreshtiUi";

export const revalidate = 600;
export const dynamicParams = false;

type Params = { params: Promise<{ kluch: string }> };

export function generateStaticParams() {
  return SRESHTI_GRUPI.map((g) => ({ kluch: g.kluch }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const g = nameriGrupa((await params).kluch);
  if (!g) return { robots: NOINDEX };
  const title = `Отзиви от срещите · ${g.ime}`;
  const parvi = klipoveNaGrupa(g.kluch)[0];
  return {
    title,
    description: CHESTEN_RED,
    robots: NOINDEX,
    openGraph: { title, description: CHESTEN_RED, url: patGrupa(g.kluch), type: "website", images: parvi ? ogKorica(parvi.id) : undefined },
  };
}

export default async function OtziviSreshtiGrupaPage({ params }: Params) {
  const g = nameriGrupa((await params).kluch);
  if (!g) notFound();
  const nalichni = await nalichniKlipove();
  const klipove = klipoveNaGrupa(g.kluch, nalichni);
  return (
    <Shell>
      <Glava title={g.ime} />
      <section className="v2-section" style={{ paddingBlock: "clamp(16px, 3vw, 32px)" }}>
        <div className="v2-wrap">
          <Mreja klipove={klipove} eagerPurvi={2} />
          <p className="mt-8 text-[15px]">
            <Link href={PAT_VSICHKI} style={{ color: "var(--v2-cyan)" }} className="font-semibold underline-offset-2 hover:underline">
              Виж всички {nalichni.length} клипа →
            </Link>
          </p>
        </div>
      </section>
      <Zapishi />
    </Shell>
  );
}
