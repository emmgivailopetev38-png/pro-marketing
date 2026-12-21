/* /otzivi/sreshti/<клип> — един клип голям + „виж и останалите“ (15.12.2026). */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  PAT_VSICHKI,
  SRESHTI_KLIPOVE,
  VID_LABEL,
  klipoveNaGrupa,
  kuka,
  nameriGrupa,
  nameriKlip,
  patGrupa,
  patKlip,
  patKorica,
  patVideo,
  vreme,
} from "@/lib/site/otzivi-sreshti";
import { nalichniKlipove } from "@/lib/site/otzivi-sreshti-media";
import { KlipVideo } from "../KlipVideo";
import { Glava, Mreja, NOINDEX, Shell, Zapishi, ogKorica } from "../SreshtiUi";

export const revalidate = 600;
export const dynamicParams = false;

type Params = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return SRESHTI_KLIPOVE.map((k) => ({ id: k.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const k = nameriKlip((await params).id);
  if (!k) return { robots: NOINDEX };
  const title = `${VID_LABEL[k.vid].replace(/^\S+\s/, "")} · ${k.etiket}`;
  const description = `„${kuka(k)}“`;
  return {
    title,
    description,
    robots: NOINDEX,
    openGraph: { title, description, url: patKlip(k.id), type: "video.other", images: ogKorica(k.id) },
  };
}

export default async function OtziviSreshtiKlipPage({ params }: Params) {
  const k = nameriKlip((await params).id);
  if (!k) notFound();
  const nalichni = await nalichniKlipove();
  if (!nalichni.some((n) => n.id === k.id)) notFound();
  const g = nameriGrupa(k.grupa);
  const oshte = klipoveNaGrupa(k.grupa, nalichni).filter((x) => x.id !== k.id).slice(0, 6);

  return (
    <Shell>
      <Glava title={k.etiket} />
      <section className="v2-section" style={{ paddingBlock: "clamp(12px, 3vw, 32px)" }}>
        <div className="v2-wrap grid gap-6 md:grid-cols-[380px_1fr] md:gap-10">
          <div className="mx-auto w-full max-w-[380px]">
            <KlipVideo src={patVideo(k.id)} korica={patKorica(k.id)} opis={`${VID_LABEL[k.vid]}: ${k.etiket}`} eager />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <p className="v2-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--v2-mint)" }}>
              {VID_LABEL[k.vid]} · {vreme(k.sek)}
            </p>
            <blockquote
              className="border-l-2 pl-4 text-[clamp(1.15rem,2.4vw,1.45rem)] font-semibold leading-snug"
              style={{ borderColor: "var(--v2-cyan)", color: "var(--v2-ink)" }}
            >
              „{kuka(k)}“
            </blockquote>
            {g && <p className="text-[14px]" style={{ color: "var(--v2-muted)" }}>{g.ime}</p>}
          </div>
        </div>
      </section>
      <Zapishi />
      {oshte.length > 0 && (
        <section className="v2-section" style={{ paddingBlock: "clamp(20px, 4vw, 40px)" }}>
          <div className="v2-wrap">
            <h2 className="v2-title-plain mb-4" style={{ fontSize: "clamp(1.3rem, 3.5vw, 2rem)" }}>
              Виж и останалите
            </h2>
            <Mreja klipove={oshte} />
            <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              {g && (
                <Link href={patGrupa(g.kluch)} style={{ color: "var(--v2-cyan)" }} className="font-semibold underline-offset-2 hover:underline">
                  Цялата група · {klipoveNaGrupa(g.kluch, nalichni).length} →
                </Link>
              )}
              <Link href={PAT_VSICHKI} style={{ color: "var(--v2-cyan)" }} className="font-semibold underline-offset-2 hover:underline">
                Всички {nalichni.length} клипа →
              </Link>
            </p>
          </div>
        </section>
      )}
    </Shell>
  );
}
