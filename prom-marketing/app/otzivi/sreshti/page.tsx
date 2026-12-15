/* /otzivi/sreshti — „Отзиви от срещите“ (15.12.2026): всички клипове по групи.
   Линкът се праща лично от екипа (📚 Материали → 🎬 Отзиви от срещите), най-често във Viber.
   Не е в sitemap, noindex. `?k=` → DemoViewTracker → „👀 Гледа отзивите“ в картона.
   Клип, чийто файл го няма в бъкета, не се показва. */
import type { Metadata } from "next";
import { CHESTEN_RED, PAT_VSICHKI, poGrupi, samoOtzivi, SRESHTI_KLIPOVE, patKorica } from "@/lib/site/otzivi-sreshti";
import { nalichniKlipove } from "@/lib/site/otzivi-sreshti-media";
import { Glava, Mreja, NOINDEX, Shell, Zapishi } from "./SreshtiUi";

export const revalidate = 600;

const TITLE = `Отзиви от срещите · ${SRESHTI_KLIPOVE.length} кратки видеа`;
const PARVI = samoOtzivi()[0]?.id ?? SRESHTI_KLIPOVE[0].id;

export const metadata: Metadata = {
  title: TITLE,
  description: CHESTEN_RED,
  robots: NOINDEX,
  openGraph: {
    title: TITLE,
    description: CHESTEN_RED,
    url: PAT_VSICHKI,
    type: "website",
    images: [{ url: patKorica(PARVI), width: 540, height: 960 }],
  },
};

export default async function OtziviSreshtiPage() {
  const grupi = poGrupi(await nalichniKlipove());
  return (
    <Shell>
      <Glava title="Какво казват хората на среща с нас">
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="Групи">
          {grupi.map(({ grupa, klipove }) => (
            <a key={grupa.kluch} href={`#g-${grupa.kluch}`} className="v2-btn" style={{ minHeight: 0, padding: "8px 14px", fontSize: 13 }}>
              {grupa.ime.split(" · ")[0]} · {klipove.length}
            </a>
          ))}
        </nav>
      </Glava>
      {grupi.map(({ grupa, klipove }, gi) => (
        <section key={grupa.kluch} id={`g-${grupa.kluch}`} className="v2-section" style={{ paddingBlock: "clamp(20px, 4vw, 40px)", scrollMarginTop: 16 }}>
          <div className="v2-wrap">
            <h2 className="v2-title-plain mb-4" style={{ fontSize: "clamp(1.3rem, 3.5vw, 2rem)" }}>
              {grupa.ime} <span style={{ color: "var(--v2-faint)", fontWeight: 500 }}>· {klipove.length}</span>
            </h2>
            <Mreja klipove={klipove} eagerPurvi={gi === 0 ? 2 : 0} />
          </div>
        </section>
      ))}
      <Zapishi />
    </Shell>
  );
}
