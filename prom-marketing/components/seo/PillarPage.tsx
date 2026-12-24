import { PRIZIV } from "@/lib/site/priziv";
import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import Link from "next/link";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { ORG } from "@/lib/seo/site";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { Scena3D, type Vid3D } from "@/components/scena3d/Scena3D";

/* =====================================================================
   PillarPage — общият скелет на страниците, писани за търсене.

   Три решения в него са чисто SEO, не дизайн:

   1. **Кратък отговор** веднага под H1. Google взима откъс за featured
      snippet и за AI Overviews почти винаги от първите 40-60 думи след
      заглавието, когато те отговарят пряко на въпроса. Затова тук стои
      готов отговор, а не въведение.

   2. **FAQ през <details>, не през JavaScript акордеон.** Съдържанието
      излиза в първоначалния HTML. Роботите, които не пускат скриптове —
      а това са почти всички AI търсачки — виждат целите отговори.

   3. **Трохи и вътрешни връзки във всяка страница.** Стълбовете се сочат
      помежду си; така авторитетът тече из целия клъстер, вместо да
      застива в началната страница.
   ===================================================================== */

export type PillarSection = {
  h2: string;
  lead?: string;
  paragraphs?: string[];
  bullets?: { title: string; text: string }[];
  steps?: { name: string; text: string }[];
};

export type PillarPageProps = {
  breadcrumb: string;
  eyebrow: string;
  h1: React.ReactNode;
  /** Прекият отговор — 40-60 думи, пише се да може да бъде цитиран сам. */
  answer: string;
  intro: string;
  sections: PillarSection[];
  faq: { q: string; a: string }[];
  related: { href: string; title: string; text: string }[];
  ctaTitle: string;
  ctaText: string;
  /** 20.12.2026 — 3D сцената в героя (components/scena3d). */
  scena?: Vid3D;
  /** „lenta" = широка ивица под бутоните (за дълги процеси); иначе вдясно. */
  scenaRazmer?: "golyama" | "lenta";
  /** 3D сцена за всяка секция по ред; undefined = без сцена. */
  sceniSekcii?: (Vid3D | undefined)[];
};

export function PillarPage({
  breadcrumb,
  eyebrow,
  h1,
  answer,
  intro,
  sections,
  faq,
  related,
  ctaTitle,
  ctaText,
  scena,
  scenaRazmer = "golyama",
  sceniSekcii,
}: PillarPageProps) {
  /* 22.12.2026: една тъмнозелена ивица на страница (стъпките, а без стъпки: втората секция);
     останалите се редуват бяло и светлозелено, като на началната. */
  const stapki = sections.findIndex((s) => s.steps?.length);
  const tamna = stapki >= 0 ? stapki : 1;
  // героят е светлозелен, затова първата светла секция след него е бяла
  const fon = (nomer: number) => (nomer % 2 === 1 ? "pmA-meko" : "");
  const fonove = sections.map((_, i) => (i === tamna ? "pm-tamno" : fon(i > tamna ? i - 1 : i)));
  const svetli = sections.length - (tamna < sections.length ? 1 : 0);
  const fonVaprosi = fon(svetli);
  const fonSvarzano = fon(svetli + 1);
  const fonPriziv = fon(svetli + 2);

  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light />

      <main data-v2 id="top" className="pmA">
        {/* ── Заглавие ─────────────────────────────────────────────── */}
        <section className="v2-section pmA-geroy pmA-meko">
          <div className="v2-wrap">
            <div className={scena && scenaRazmer === "golyama" ? "pmA-dva is-geroy" : ""}>
              <div>
                <nav aria-label="Трохи" className="pmA-trohi">
                  <Link href="/">Начало</Link>
                  <span aria-hidden>/</span>
                  <span>{breadcrumb}</span>
                </nav>
                <span className="v2-eyebrow">{eyebrow}</span>
                <h1 className="pm-hero-h1" lang="bg">
                  {h1}
                </h1>

                {/* Прекият отговор. Стои сам, за да може да се цитира сам. */}
                <div className="pmA-nakratko max-w-3xl">
                  <p className="pmA-etiket">Накратко</p>
                  <p>{answer}</p>
                </div>

                <div className="pmA-butoni">
                  <Link href="/booking" className="pm-btn">
                    {PRIZIV.buton}
                  </Link>
                  <a href={SAIT_TEL_HREF} className="pm-btn-sec pm-btn-tel">
                    Обади се · {SAIT_TEL_DISPLAY}
                  </a>
                </div>
              </div>
              {scena ? (
                <Scena3D vid={scena} razmer={scenaRazmer} className="pmA-panel" />
              ) : null}
            </div>
            <p className="pmA-tekst mt-10">{intro}</p>
          </div>
        </section>

        {/* ── Съдържание ───────────────────────────────────────────── */}
        {sections.map((s, si) => {
          const vid = sceniSekcii?.[si];
          // С 3D сцена дългото обяснение се свива: първият абзац остава, останалите са под „Прочети още“.
          const svito = Boolean(vid) && (s.paragraphs?.length ?? 0) >= 3;
          const pokazani = svito ? s.paragraphs!.slice(0, 1) : (s.paragraphs ?? []);
          const skriti = svito ? s.paragraphs!.slice(1) : [];
          const abzaci = (
            <>
              {pokazani.map((p) => (
                <p key={p.slice(0, 40)} className="pmA-tekst">
                  {p}
                </p>
              ))}
              {skriti.length ? (
                <details className="pmA-oshte">
                  <summary>Прочети още</summary>
                  {skriti.map((p) => (
                    <p key={p.slice(0, 40)} className="pmA-tekst mt-3">
                      {p}
                    </p>
                  ))}
                </details>
              ) : null}
            </>
          );
          const samoTekst = !vid && pokazani.length > 0;
          const karti = s.bullets ?? s.steps?.map((st) => ({ title: st.name, text: st.text }));
          const Spisak = s.bullets ? "ul" : "ol";
          return (
            <section key={s.h2} className={`v2-section ${fonove[si]}`}>
              <div className="v2-wrap">
                <div className={vid ? "pmA-dva" : samoTekst ? "pmA-dva is-gore" : ""}>
                  <div>
                    <h2 className="v2-title-plain">{s.h2}</h2>
                    {s.lead ? <p className="pmA-lead">{s.lead}</p> : null}
                    {vid ? abzaci : null}
                  </div>
                  {vid ? (
                    <Scena3D
                      vid={vid}
                      razmer={vid === "protses" ? "lenta" : "karta"}
                      ton={si === tamna ? "noshtno" : "zeleno"}
                      className="pmA-panel"
                    />
                  ) : samoTekst ? (
                    <div>{abzaci}</div>
                  ) : null}
                </div>

                {karti?.length ? (
                  <Spisak className={`pmA-mreja${karti.length === 4 ? "" : " k3"}`}>
                    {karti.map((b, i) => (
                      <li key={b.title} className="v2-card pmA-karta">
                        {s.bullets ? null : <span className="pmA-nomer">{i + 1}</span>}
                        <h3>{b.title}</h3>
                        <p>{b.text}</p>
                      </li>
                    ))}
                  </Spisak>
                ) : null}
              </div>
            </section>
          );
        })}

        {/* ── Въпроси ──────────────────────────────────────────────── */}
        <section className={`v2-section ${fonVaprosi}`} id="vaprosi">
          <div className="v2-wrap pmA-dva is-vaprosi">
            <Glava3D vid="vapros" className="is-kolona">
              <div>
                <span className="v2-eyebrow">ЧЕСТИ ВЪПРОСИ</span>
                <h2 className="v2-title-plain">Това, което питат преди да започнем</h2>
              </div>
            </Glava3D>
            <div className="pmA-vaprosi">
              {faq.map((item) => (
                <details key={item.q} className="v2-card pmA-vapros">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── Свързани услуги — вътрешните връзки, които местят авторитет ── */}
        <section className={`v2-section ${fonSvarzano}`}>
          <div className="v2-wrap">
            <span className="v2-eyebrow">СВЪРЗАНО</span>
            <h2 className="v2-title-plain">Останалото от системата</h2>
            <div className={`pmA-mreja${related.length === 4 ? "" : " k3"}`}>
              {related.map((r) => (
                <Link key={r.href} href={r.href} className="v2-card pmA-karta">
                  <h3>{r.title}</h3>
                  <p>{r.text}</p>
                  <span className="pmA-vizh">Виж →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Призив ───────────────────────────────────────────────── */}
        <section className={`v2-section ${fonPriziv}`}>
          <div className="v2-wrap text-center">
            <Glava3D vid="sreshta" className="is-krai">
              <h2 className="v2-title-plain">{ctaTitle}</h2>
              <p className="pmA-tekst mx-auto">{ctaText}</p>
              <div className="pmA-butoni is-sreda">
                <Link href="/booking" className="pm-btn">
                  {PRIZIV.buton}
                </Link>
                <Link href="/demo" className="pm-btn-sec">
                  Виж живото демо
                </Link>
              </div>
              <p className="pmA-malko">{ORG.city}, България · отговор в рамките на деня</p>
            </Glava3D>
          </div>
        </section>
      </main>

      <FooterV2 light />
    </div>
  );
}
