import type { Metadata, Viewport } from "next";
import { PageSchema } from "@/components/seo/PageSchema";
import { OBSHTA_FIRMA } from "@/lib/protokol/firmi";
import { ProtokolStranitsa } from "./_ui/ProtokolStranitsa";
import { withSocial } from "@/lib/seo/social";

const TITLE = "Протокол за пожароизвестяване от телефона · демо";
const DESCRIPTION =
  "Техникът отмята проверките по EN 54-14 на телефона, клиентът подписва с пръст и PDF протоколът е готов на обекта. Пробвайте демото.";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/demo/protokol" },
  openGraph: { type: "website", locale: "bg_BG", url: "/demo/protokol", siteName: "ProMarketing", title: TITLE, description: DESCRIPTION },
});

export const viewport: Viewport = { themeColor: OBSHTA_FIRMA.tema.osnoven, colorScheme: "light" };

export default function ProtokolDemoPage() {
  return (
    <>
      <PageSchema path="/demo/protokol" name={TITLE} description={DESCRIPTION} crumb="Протокол за пожароизвестяване" />
      <ProtokolStranitsa firma={OBSHTA_FIRMA} />
    </>
  );
}
