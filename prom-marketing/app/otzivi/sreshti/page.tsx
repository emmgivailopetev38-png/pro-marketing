/* /otzivi/sreshti — „Отзиви от срещите“ (15.12.2026): всички клипове по групи.
   Линкът се праща лично от екипа (📚 Материали → 🎬 Отзиви от срещите), най-често във Viber.
   Не е в sitemap, noindex. `?k=` → DemoViewTracker → „👀 Гледа отзивите“ в картона.
   Клип, чийто файл го няма в бъкета, не се показва. */
import { Glava3D } from "@/components/scena3d/Glava3D";
import type { Vid3D } from "@/components/scena3d/Scena3D";
import type { Metadata } from "next";
import { CHESTEN_RED, PAT_VSICHKI, RED_HORA, RED_PODBOR, TOP_6, poGrupi, patKorica } from "@/lib/site/otzivi-sreshti";
import { nalichniKlipove } from "@/lib/site/otzivi-sreshti-media";
import { ButonZapishi, Glava, Mreja, NOINDEX, Shell, Zapishi } from "./SreshtiUi";

export const revalidate = 600;

const TITLE = `Отзиви от срещите · ${RED_HORA}`;

export const metadata: Metadata = {
  title: TITLE,
  description: CHESTEN_RED,
  robots: NOINDEX,
  openGraph: {
    title: TITLE,
    description: CHESTEN_RED,
    url: PAT_VSICHKI,
    type: "website",
    images: [{ url: patKorica(TOP_6[0]), width: 540, height: 960 }],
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
  const nalichni = await nalichniKlipove();
  const grupi = poGrupi(nalichni);
  const top = TOP_6.flatMap((id) => nalichni.filter((k) => k.id === id));
  return (
    <Shell>
      <Glava title="Какво казват хората на среща с нас">
        <p className="mt-6 text-[17px] font-semibold" style={{ color: "var(--v2-ink)" }}>{RED_HORA}</p>
        <p className="mt-2 text-[15px]" style={{ color: "var(--v2-muted)" }}>
          <strong>Как са подбрани:</strong> {RED_PODBOR}
        </p>
      </Glava>
      <section id="top" className="v2-section">
        <div className="v2-wrap">
          {top.length > 0 && (
            <>
              <div className="v2-head pb-shirok">
                <h2 className="v2-title-plain">Започни с тези {top.length}</h2>
              </div>
              <Mreja klipove={top} eagerPurvi={2} bezKotva />
            </>
          )}
          <p className="mt-10">
            <ButonZapishi tekst="Запиши си безплатна консултация" />
          </p>
          <nav className="pb-hapove mt-10" aria-label="Групи">
            {grupi.map(({ grupa, klipove }) => (
              <a key={grupa.kluch} href={`#g-${grupa.kluch}`} className="pb-hap">
                {grupa.ime.split(" · ")[0]} · {klipove.length}
              </a>
            ))}
          </nav>
        </div>
      </section>
      {grupi.map(({ grupa, klipove }, gi) => (
        <section key={grupa.kluch} id={`g-${grupa.kluch}`} className={`v2-section ${gi % 2 ? "" : "pm-meko"}`}>
          <div className="v2-wrap">
            <Glava3D vid={MAKETI[grupa.kluch] ?? "otziv"} className="is-tesen">
              <div className="v2-head pb-shirok">
                <h2 className="v2-title-plain">
                  {grupa.ime.replaceAll(" · ", "\u00a0· ")} <span style={{ color: "var(--v2-cyan)" }}>· {klipove.length}</span>
                </h2>
              </div>
            </Glava3D>
            <Mreja klipove={klipove} />
          </div>
        </section>
      ))}
      <Zapishi />
    </Shell>
  );
}
