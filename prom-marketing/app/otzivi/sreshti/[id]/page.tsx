/* /otzivi/sreshti/<клип> — един клип голям + „виж и останалите“ (15.12.2026). */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  PAT_VSICHKI,
  SRESHTI_VSICHKI,
  VID_LABEL,
  klipoveNaGrupa,
  kuka,
  nameriGrupa,
  nameriKlip,
  patGrupa,
  patKlip,
  patKorica,
  patLeko,
  patVideo,
  vreme,
} from "@/lib/site/otzivi-sreshti";
import { nalichenKlip, nalichniKlipove } from "@/lib/site/otzivi-sreshti-media";
import { KlipVideo } from "../KlipVideo";
import { Glava, Mreja, NOINDEX, Shell, Zapishi, ogKorica } from "../SreshtiUi";

export const revalidate = 600;
export const dynamicParams = false;

type Params = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return SRESHTI_VSICHKI.map((k) => ({ id: k.id }));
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
  // и скрит клип: старите линкове във Viber работят
  const k = await nalichenKlip((await params).id);
  if (!k) notFound();
  const nalichni = await nalichniKlipove();
  const g = nameriGrupa(k.grupa);
  const oshte = klipoveNaGrupa(k.grupa, nalichni).filter((x) => x.id !== k.id).slice(0, 6);

  return (
    <Shell>
      <Glava title={k.etiket} />
      <section className="v2-section">
        <div className="v2-wrap grid items-center gap-8 md:grid-cols-[380px_1fr] md:gap-16">
          <div className="mx-auto w-full max-w-[380px]">
            <KlipVideo src={patVideo(k.id)} srcLeko={k.leko ? patLeko(k.id) : undefined} korica={patKorica(k.id)} opis={`${VID_LABEL[k.vid]}: ${k.etiket}`} eager />
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <p className="text-[16px] font-semibold" style={{ color: "var(--v2-mint)" }}>
              {VID_LABEL[k.vid]} · {vreme(k.sek)}
            </p>
            <blockquote
              className="border-l-[3px] pl-5 text-[clamp(22px,1.8vw+14px,36px)] font-semibold leading-snug"
              style={{ borderColor: "var(--v2-cyan)", color: "var(--v2-ink)" }}
            >
              „{kuka(k)}“
            </blockquote>
            {g && <p className="text-[16px]" style={{ color: "var(--v2-muted)" }}>{g.ime}</p>}
          </div>
        </div>
      </section>
      <Zapishi />
      {oshte.length > 0 && (
        <section className="v2-section pm-meko">
          <div className="v2-wrap">
            <div className="v2-head">
              <h2 className="v2-title-plain">Виж и останалите</h2>
            </div>
            <Mreja klipove={oshte} />
            <p className="mt-10 flex flex-wrap gap-x-8 gap-y-2">
              {g && (
                <Link href={patGrupa(g.kluch)} className="pm-link">
                  Цялата група · {klipoveNaGrupa(g.kluch, nalichni).length} →
                </Link>
              )}
              <Link href={PAT_VSICHKI} className="pm-link">
                Всички {nalichni.length} клипа →
              </Link>
            </p>
          </div>
        </section>
      )}
    </Shell>
  );
}
