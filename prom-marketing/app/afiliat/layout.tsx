import type { Metadata } from "next";
import "@/app/v2/v2-design.css";
import "./pisane.css";
import { Rama } from "@/components/afiliat/Rama";
import { segashen } from "@/lib/afiliat/baza";

/* /afiliat · афилиейт програмата (22.12.2026): профил, препоръчани клиенти, линкове,
   материали и комисионни. Частна страница: без тракери (chastni-patishta) и без индекс. */

const OPISANIE = "Запиши клиент или пусни своя линк. Ние затваряме сделката, ти взимаш 10 %.";

export const metadata: Metadata = {
  title: "Афилиейт програма · 10 % от всяка сделка",
  description: OPISANIE,
  alternates: { canonical: "/afiliat" },
  robots: { index: false, follow: false },
  openGraph: {
    title: "Афилиейт програма: 10 % от всяка сделка",
    description: OPISANIE,
    url: "/afiliat",
    locale: "bg_BG",
    type: "website",
    images: [{ url: "/targovci/og.jpg", width: 1200, height: 630, alt: "10 % от всяка сделка" }],
  },
};

export default async function AfiliatLayout({ children }: { children: React.ReactNode }) {
  const a = await segashen();
  return <Rama vlyazal={!!a}>{children}</Rama>;
}
