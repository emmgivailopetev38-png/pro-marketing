import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { partnerBySlug } from "@/lib/partnyor/repository";
import { demoMayak } from "@/lib/partnyor/demo-mayak";
import { isValidSlug, pyrvoIme, telE164, telZaPokaz, viberChat, viberForward } from "@/lib/partnyor/rules";
import { ImotiDemo } from "./ImotiDemo";
import { display, tekst } from "./shriftove";

/**
 * /t/kamelia/demo/imotite: личното демо за агенция за имоти в Русе, лийд на Камелия.
 * Само за слъга „kamelia“. Маякът: ?k=<код> на нейната витрина → броячът в портала ѝ,
 * само за хора (не за ботове) и само с валиден код. Нищо друго не се записва и не се праща.
 */
export const dynamic = "force-dynamic";

const SLUG = "kamelia";
const URL = "https://promarketing.pw/t/kamelia/demo/imotite";
const OG_TITLE = "Демо · обявите на агенцията в собствен сайт";
const OG_DESCRIPTION = "Пращате обявата и тя излиза подредена в сайта и във Facebook. На купувачите отговаря AI асистент.";
const PREPRATI_TEKST = `Вижте как всяка обява на агенцията излиза в собствен сайт и във Facebook: ${URL}`;

export const metadata: Metadata = {
  title: { absolute: "Демо · обявите на агенцията в собствен сайт" },
  description: OG_DESCRIPTION,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
  openGraph: { type: "website", locale: "bg_BG", url: URL, title: OG_TITLE, description: OG_DESCRIPTION },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#f6f3ec",
  colorScheme: "light",
};

export default async function ImotiteDemoStranitsa({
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
      <ImotiDemo kontakt={kontakt} preprati={viberForward(PREPRATI_TEKST)} />
    </div>
  );
}
