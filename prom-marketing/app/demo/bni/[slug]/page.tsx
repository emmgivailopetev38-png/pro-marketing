import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { HORA } from "../hora";
import { BniStranica } from "../BniStranica";
import { withSocial } from "@/lib/seo/social";

/**
 * Личните страници за хората от коледната среща на BNI Растеж (17.12.2026).
 * Една страница на човек: 4 идеи за бизнеса му, примерен разговор или отчет, демота и видео отзиви.
 * Линкът се праща с ?k=<първите 8 знака от картона> (маякът в app/demo/layout.tsx). Не влиза в индекса.
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return HORA.map((c) => ({ slug: c.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = HORA.find((x) => x.slug === slug);
  if (!c) return {};
  const title = `Идеи за ${c.firma} · AI автоматизации · ProMarketing`;
  const description = c.h1;
  const url = `/demo/bni/${c.slug}`;
  return withSocial({
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    openGraph: { type: "website", locale: "bg_BG", url, siteName: "ProMarketing", title, description },
    twitter: { card: "summary_large_image", title, description },
  });
}

export const viewport: Viewport = { themeColor: "#f6f5f2", colorScheme: "light" };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const c = HORA.find((x) => x.slug === slug);
  if (!c) notFound();
  return <BniStranica c={c} />;
}
