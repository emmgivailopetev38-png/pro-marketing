/* /otzivi/sreshti — „Отзиви от срещите“ (15.12.2026): всички клипове по групи.
   Линкът се праща лично от екипа (📚 Материали → 🎬 Отзиви от срещите), най-често във Viber.
   Не е в sitemap, noindex. `?k=` → DemoViewTracker → „👀 Гледа отзивите“ в картона.
   Клип, чийто файл го няма в бъкета, не се показва. */
import { Glava3D } from "@/components/scena3d/Glava3D";
import type { Vid3D } from "@/components/scena3d/Scena3D";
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

/* 22.12.2026: макетът показва това, за което говорят хората в групата */
const MAKETI: Record<string, Vid3D> = {
  "krediten-konsultant": "chat",
  terapevt: "mrezhi",
  supermarketi: "smetka",
  "onlain-platforma": "sadarjanie",
  "onlain-magazini": "marketing",
  stroitel: "poshta",
  kursisti: "obuchenie",
  reakcii: "otziv",
  kolegi: "partnyor",
};

export default async function OtziviSreshtiPage() {
  const grupi = poGrupi(await nalichniKlipove());
  return (
    <Shell>
      <Glava title="Какво казват хората на среща с нас">
        <nav className="pb-hapove mt-8" aria-label="Групи">
          {grupi.map(({ grupa, klipove }) => (
            <a key={grupa.kluch} href={`#g-${grupa.kluch}`} className="pb-hap">
              {grupa.ime.split(" · ")[0]} · {klipove.length}
            </a>
          ))}
        </nav>
      </Glava>
      {grupi.map(({ grupa, klipove }, gi) => (
        <section key={grupa.kluch} id={`g-${grupa.kluch}`} className={`v2-section ${gi % 2 ? "pm-meko" : ""}`}>
          <div className="v2-wrap">
            <Glava3D vid={MAKETI[grupa.kluch] ?? "otziv"} className="is-tesen">
              <div className="v2-head pb-shirok">
                <h2 className="v2-title-plain">
                  {grupa.ime.replaceAll(" · ", "\u00a0· ")} <span style={{ color: "var(--v2-cyan)" }}>· {klipove.length}</span>
                </h2>
              </div>
            </Glava3D>
            <Mreja klipove={klipove} eagerPurvi={gi === 0 ? 2 : 0} />
          </div>
        </section>
      ))}
      <Zapishi />
    </Shell>
  );
}
