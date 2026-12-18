import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { partnerBySlug } from "@/lib/partnyor/repository";
import { demoMayak } from "@/lib/partnyor/demo-mayak";
import { isValidSlug, pyrvoIme, telE164, telZaPokaz, viberChat, viberForward } from "@/lib/partnyor/rules";
import { BulstroyDemo } from "./BulstroyDemo";
import { display, tekst } from "./shriftove";

/**
 * /t/kamelia/demo/bulstroy: личното демо за строителна фирма в Русе (покриви + нова жилищна сграда), лийд на Камелия.
 * Само за слъга „kamelia“. Маякът: ?k=<код> на нейната витрина → броячът в портала ѝ,
 * само за хора (не за ботове) и само с валиден код. Нищо друго не се записва и не се праща.
 */
export const dynamic = "force-dynamic";

const SLUG = "kamelia";
const URL = "https://promarketing.pw/t/kamelia/demo/bulstroy";
const OG_TITLE = "Демо · сайт с цени, оферти и поръчки";
const OG_DESCRIPTION = "Запитването от сайта става оферта по Вашите цени за минути. Плюс страница за новата жилищна сграда.";
const PREPRATI_TEKST = `Виж как би изглеждал сайтът на фирмата: цени, оферти, поръчки и страница за новата сграда: ${URL}`;

export const metadata: Metadata = {
  title: { absolute: "Демо · сайт с цени, оферти и поръчки" },
  description: OG_DESCRIPTION,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
  openGraph: { type: "website", locale: "bg_BG", url: URL, title: OG_TITLE, description: OG_DESCRIPTION },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#f3f1ec",
  colorScheme: "light",
};

export default async function BulstroyDemoStranitsa({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ k?: string | string[] }>;
}) {
  const { slug } = await params;
  if (slug !== SLUG || !isValidSlug(slug)) notFound();
  const partner = await partnerBySlug(slug);
  const tel = partner ? telE164(partner.phone) : null;
  if (!partner || !tel) notFound();

  /* Маякът: само валиден код на нейна витрина и само човек. */
  await demoMayak(partner, (await searchParams).k);

  const kontakt: DemoKontakt = {
    ime: pyrvoIme(partner.full_name),
    telefon: telZaPokaz(partner.phone),
    tel,
    viber: viberChat(partner.phone),
    slug: partner.slug,
  };

  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <BulstroyDemo kontakt={kontakt} preprati={viberForward(PREPRATI_TEKST)} />
    </div>
  );
}
