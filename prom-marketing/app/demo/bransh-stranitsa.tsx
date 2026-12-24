import type { ReactNode } from "react";
import { PM_KLAS } from "@/app/v2/pm";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { VerticalDemo } from "./vertical-demo";
import { VerticalSeo } from "./vertical-seo";
import type { Vertical } from "./verticals";

/** Зелената обвивка на сайта около менюто и футъра (демото си носи своя). */
const Zelena = ({ children }: { children: ReactNode }) => (
  <div data-v2 className={PM_KLAS} style={{ minHeight: 0 }}>
    {children}
  </div>
);

/**
 * Цялата страница /demo/<бранш>: меню, демо, текст, футър, в този ред и в HTML-а.
 * Демото и текстът са в един <main>, за да ги четат заедно екранните четци и
 * седмичната проверка (scripts/seo/decay.py). Менюто е фиксирано горе; .vd-sait
 * оставя място за него.
 */
export function BranshStranitsa({ slug }: { slug: Vertical }) {
  return (
    <>
      <Zelena>
        <NavbarV2 light />
      </Zelena>
      <main id="top">
        <VerticalDemo vertical={slug} />
        <VerticalSeo slug={slug} />
      </main>
      <Zelena>
        <FooterV2 light />
      </Zelena>
    </>
  );
}
