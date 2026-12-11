import type { Metadata, Viewport } from "next";
import { BANI, VAPROSI, VARIANTI } from "./danni";
import { InteriorDemo } from "./InteriorDemo";
import { NACHALEN_VHOD, type Vhod } from "./tipove";

/**
 * Лична страница „демо“ за KK Homes (апартаменти до ключ, Пловдив): AI агентът,
 * който от размерите на апартамента прави 3 интериора в 3D, сметка за
 * материалите и лист за клиента. Примерен апартамент.
 * Отваря се и от входа за клиента (./klient) с параметри в адреса:
 * ?ot=klient&variant=A|B|C&banya=...&gotvene=...&gosti=...&kuche=...
 * Невалидна или липсваща стойност = началната (NACHALEN_VHOD).
 * Лично демо: не влиза в индекса.
 */

const TITLE = "Демо за KK Homes · AI агент за апартаменти до ключ · ProMarketing";
const DESCRIPTION =
  "Даваш размерите и AI агентът прави 3 интериора в 3D, сметка за материалите и лист за клиента. Демо с примерен апартамент.";
const OG_TITLE = "3 интериора в 3D от размерите · демо";
const OG_DESCRIPTION =
  "Разходка в 3 варианта, сметка за материалите и лист за клиента. Примерен апартамент.";
const URL = "https://promarketing.pw/demo/interior/kk-homes";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: URL,
    siteName: "ProMarketing",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: OG_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f5f2",
  colorScheme: "light",
};

type Parametri = { [k: string]: string | string[] | undefined };

// Само стойност, която я има в danni.ts; иначе началната.
function izberi<T extends string>(sega: string | string[] | undefined, dopustimi: readonly T[], rezerva: T): T {
  const s = Array.isArray(sega) ? sega[0] : sega;
  return dopustimi.find((x) => x === s) ?? rezerva;
}

function vhodOtAdresa(p: Parametri): Vhod {
  return {
    ...NACHALEN_VHOD,
    variant: izberi(p.variant, VARIANTI.map((x) => x.id), NACHALEN_VHOD.variant),
    banya: izberi(p.banya, BANI.map((x) => x.id), NACHALEN_VHOD.banya),
    gotvene: izberi(p.gotvene, VAPROSI.gotvene.otgovori.map((x) => x.id), NACHALEN_VHOD.gotvene),
    gosti: izberi(p.gosti, VAPROSI.gosti.otgovori.map((x) => x.id), NACHALEN_VHOD.gosti),
    kuche: izberi(p.kuche, VAPROSI.kuche.otgovori.map((x) => x.id), NACHALEN_VHOD.kuche),
  };
}

export default async function KkHomesInteriorPage({
  searchParams,
}: {
  searchParams: Promise<Parametri>;
}) {
  const p = await searchParams;
  const otKlient = (Array.isArray(p.ot) ? p.ot[0] : p.ot) === "klient";
  const vhod = vhodOtAdresa(p);
  return (
    <InteriorDemo
      key={`${otKlient}|${JSON.stringify(vhod)}`}
      nachalenVhod={vhod}
      otKlient={otKlient}
    />
  );
}
