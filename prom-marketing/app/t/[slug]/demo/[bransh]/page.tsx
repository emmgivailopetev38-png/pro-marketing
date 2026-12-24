import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { partnerBySlug } from "@/lib/partnyor/repository";
import { isValidSlug, pyrvoIme, telE164, telZaPokaz, viberChat } from "@/lib/partnyor/rules";
import { DemoShell } from "@/app/demo/demo-shell";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { VerticalDemo } from "@/app/demo/vertical-demo";
import { VERTICALS, VERTICAL_ORDER, type Vertical } from "@/app/demo/verticals";
import { ProtokolStranitsa } from "@/app/demo/protokol/_ui/ProtokolStranitsa";
import { OBSHTA_FIRMA } from "@/lib/protokol/firmi";

/**
 * /t/<slug>/demo/<бранш>: общото демо във версията на търговеца.
 * Същото демо като /demo/<бранш>, но бутоните звънят на търговеца, а линковете водят
 * само към неговите страници. Без записването и модела на екипа, без следене от екипа.
 */
export const dynamic = "force-dynamic";

const PROTOKOL = "protokol";

function eBransh(b: string): b is Vertical {
  return (VERTICAL_ORDER as string[]).includes(b);
}

/** Прегледът на линка във Viber: демото, без картинката и текста на витрината. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string; bransh: string }> }): Promise<Metadata> {
  const { bransh } = await params;
  const ime = bransh === PROTOKOL ? "Протокол от телефона" : eBransh(bransh) ? VERTICALS[bransh].name : "AI система";
  const title = `Демо: ${ime}`;
  const description = "Натиснете бутоните и вижте как работи AI системата. Данните в демото са примерни.";
  return {
    title,
    description,
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    referrer: "no-referrer",
    openGraph: { type: "website", locale: "bg_BG", title, description },
    twitter: { card: "summary", title, description },
  };
}

export default async function DemoNaTargovec({ params }: { params: Promise<{ slug: string; bransh: string }> }) {
  const { slug, bransh } = await params;
  if (!isValidSlug(slug) || !(bransh === PROTOKOL || eBransh(bransh))) notFound();
  const partner = await partnerBySlug(slug);
  const tel = partner ? telE164(partner.phone) : null;
  if (!partner || !tel) notFound();

  const kontakt: DemoKontakt = {
    ime: pyrvoIme(partner.full_name),
    telefon: telZaPokaz(partner.phone),
    tel,
    viber: viberChat(partner.phone),
    slug: partner.slug,
  };

  return (
    <DemoShell>
      {bransh === PROTOKOL ? (
        <ProtokolStranitsa firma={OBSHTA_FIRMA} kontakt={kontakt} />
      ) : (
        <main id="top">
          <h1 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Демо: {VERTICALS[bransh].name}</h1>
          <VerticalDemo vertical={bransh} kontakt={kontakt} />
        </main>
      )}
    </DemoShell>
  );
}
