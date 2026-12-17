import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { partnerBySlug, showcaseByCode, touchShowcase } from "@/lib/partnyor/repository";
import { isValidCode, isValidSlug, pyrvoIme, telE164, telZaPokaz, viberChat, viberForward } from "@/lib/partnyor/rules";
import { eBot } from "@/lib/site/chastni-patishta";
import { NishDemo } from "./NishDemo";
import { display, tekst } from "./shriftove";

/**
 * /t/kamelia/demo/nish: личното демо за детски център в Русе, лийд на Камелия.
 * Само за слъга „kamelia“. Маякът: ?k=<код> на нейната витрина → броячът в портала ѝ,
 * само за хора (не за ботове) и само с валиден код. Нищо друго не се записва и не се праща.
 */
export const dynamic = "force-dynamic";

const SLUG = "kamelia";
const URL = "https://promarketing.pw/t/kamelia/demo/nish";
const OG_TITLE = "Демо · записване на часове за детски център";
const OG_DESCRIPTION = "Родителите си записват час сами, а целият екип е в един график.";
const PREPRATI_TEKST = `Вижте как родителите си записват час сами, а целият екип е в един график: ${URL}`;

export const metadata: Metadata = {
  title: { absolute: "Демо · онлайн записване за детски център" },
  description: OG_DESCRIPTION,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
  openGraph: { type: "website", locale: "bg_BG", url: URL, title: OG_TITLE, description: OG_DESCRIPTION },
  twitter: { card: "summary_large_image", title: OG_TITLE, description: OG_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#4a2346",
  colorScheme: "light",
};

export default async function NishDemoStranitsa({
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
  const { k } = await searchParams;
  const kod = typeof k === "string" ? k : null;
  if (kod && isValidCode(kod) && !eBot((await headers()).get("user-agent"))) {
    const s = await showcaseByCode(partner, kod);
    if (s) await touchShowcase(partner, s);
  }

  const kontakt: DemoKontakt = {
    ime: pyrvoIme(partner.full_name),
    telefon: telZaPokaz(partner.phone),
    tel,
    viber: viberChat(partner.phone),
    slug: partner.slug,
  };

  return (
    <div className={`${display.variable} ${tekst.variable}`}>
      <NishDemo kontakt={kontakt} celoIme={partner.full_name} preprati={viberForward(PREPRATI_TEKST)} />
    </div>
  );
}
