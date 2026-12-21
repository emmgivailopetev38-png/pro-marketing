import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { FIRMI } from "@/lib/protokol/firmi";
import { znakDataUrl, znakNaFirma } from "@/lib/protokol/logo";
import { ProtokolStranitsa } from "../_ui/ProtokolStranitsa";
import { withSocial } from "@/lib/seo/social";

/**
 * Персонализираното демо за една фирма (/demo/protokol/tisoft). Фирмите са в
 * lib/protokol/firmi.ts; непознат адрес → 404. Не влиза в индекса.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(FIRMI).map((firma) => ({ firma }));
}

type Props = { params: Promise<{ firma: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = FIRMI[(await params).firma];
  if (!f) return {};
  const title = `${f.kratko} · Протоколи`;
  const description = `Протоколи за абонаментно обслужване на пожароизвестителни системи за ${f.ime}: попълване на телефона, подпис с пръст, PDF на обекта.`;
  return withSocial({
    title: { absolute: title },
    description,
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    icons: { icon: [{ url: znakDataUrl(znakNaFirma(f)), type: "image/svg+xml" }] },
    openGraph: { type: "website", locale: "bg_BG", title, description, siteName: f.kratko },
  });
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const f = FIRMI[(await params).firma];
  return { themeColor: f?.tema.osnoven ?? "#1F2937", colorScheme: "light" };
}

export default async function FirmaProtokolPage({ params }: Props) {
  const f = FIRMI[(await params).firma];
  if (!f) notFound();
  return <ProtokolStranitsa firma={f} />;
}
