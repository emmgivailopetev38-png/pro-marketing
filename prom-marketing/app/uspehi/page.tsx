/* /uspehi — „Успехи, видеа и зад кадър" (03.11.2026, Ивайло: „всички наши успехи…
   галерия… да качим на уебсайта за по-високо доверие… видео съдържание").
   Данните: lib/site/uspehi.ts (числа с дата, видеа с AI етикет, истински кадри). */

import type { Vid3D } from "@/components/scena3d/Scena3D";
import { Glava3D, Panel3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";

import { JsonLd } from "@/components/seo/JsonLd";
import { graph, webPageSchema } from "@/lib/seo/schema";
import { videaOtSistemata } from "@/lib/seo/videa";
import { withSocial } from "@/lib/seo/social";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { ChislaRed } from "@/components/landing/v2/UspehiV3";
import { DovolniKlientiV3 } from "@/components/landing/v2/DovolniKlientiV3";
import { ClientsV2 } from "@/components/landing/v2/ClientsV2";
import { PrizivVrazka } from "@/components/landing/v2/PrizivRed";
import { PRIZIV } from "@/lib/site/priziv";
import { VideoKarta } from "@/components/uspehi/VideoKarta";
import { Galeria } from "@/components/uspehi/Galeria";
import { GALERIA, SABITIA, VIDEA, redChisla } from "@/lib/site/uspehi";
import { CRM, REZ_KAM } from "@/lib/site/rezultati";
import "@/app/v2/drugi.css";

const FooterV2 = dynamic(() => import("@/components/landing/v2/FooterV2").then((m) => ({ default: m.FooterV2 })));

const TITLE = "Успехи с AI: видеа от системата и зад кадър";
// Без година в описанието (наръчникът); датата на числата с година стои на самата страница.
const DESCRIPTION = `${CRM.sreshti} проведени срещи от 21 август и ${CRM.klienti} клиента (CRM, ${REZ_KAM.replace(/ \d{4}$/, "")}). Видеа как AI отговаря, звъни и пуска отчет, и кадри зад кадър с Ивайло Петев.`;

export const metadata: Metadata = withSocial({
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/uspehi" },
  openGraph: { title: "Успехи, видеа и зад кадър · ProMarketing", description: "Резултати от нашия CRM, видеа от системата и кадри зад кадър.", images: ["/videa/komanden-centar.jpg"] },
});

const Sekcia = ({ vid, id, eyebrow, title, sub, fon = "", children }: { vid: Vid3D; id: string; fon?: string; eyebrow: string; title: string; sub?: string; children: React.ReactNode }) => (
  <section id={id} className={`v2-section ${fon}`}>
    <div className="v2-wrap">
      <Glava3D vid={vid}>
        <div className="v2-head">
          <p className="v2-eyebrow">{eyebrow}</p>
          <h2 className="v2-title-plain">{title}</h2>
          {sub && <p className="v2-sub">{sub}</p>}
        </div>
      </Glava3D>
      {children}
    </div>
  </section>
);

export default function UspehiPage() {
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <JsonLd
        json={graph(
          webPageSchema({ path: "/uspehi", name: TITLE, description: DESCRIPTION, breadcrumbs: [{ name: "Успехи", path: "/uspehi" }] }),
          videaOtSistemata(VIDEA),
        )}
      />
      <NavbarV2 light />
      <main data-v2>
        <section className="v2-section pm-meko pb-geroy">
          <div className="v2-wrap">
            <Glava3D vid="uspeh" className="is-geroy is-samo-pk">
              <p className="v2-eyebrow">Успехи · към {redChisla().split("към ")[1]}</p>
              <h1 className="pm-hero-h1">
                Не обещания. <span className="v2-grad">Резултати, които се виждат.</span>
              </h1>
              <p className="pm-hero-sub">
                Числата са от нашия CRM и рекламния ни акаунт. Видеата са заснети от мен, с истинските екрани и гласовете на системата. Кадрите са зад кадър — от колата, на път, между срещите. Работата ни за клиенти —{" "}
                <Link href="/portfolio" className="text-[var(--v2-cyan)] underline decoration-[var(--v2-cyan)]/40 underline-offset-4">в портфолиото</Link>.
              </p>
            </Glava3D>
            <div className="mt-10"><ChislaRed /></div>
            <p className="pb-izt mt-4">{redChisla()}</p>
          </div>
        </section>

        {/* 22.12.2026: заглавието стои до двете видеа 4:5, под тях са трите 9:16; така редовете са пълни */}
        <section id="videa" className="v2-section">
          <div className="v2-wrap pb-video-red">
            <div className="pb-video-glava">
              <p className="v2-eyebrow">Видеа</p>
              <h2 className="v2-title-plain">Системата в действие</h2>
              <p className="v2-sub">Как AI отговаря на клиентите ти, звъни на новото запитване до минути и ти дава пълен отчет — с глас. Видеата с AI глас са обозначени в самото видео.</p>
              <Panel3D vid="video" className="!mt-6 max-[899px]:!hidden" />
            </div>
            <div className="pb-red dr-red">
              {[...VIDEA].sort((a, b) => a.format.localeCompare(b.format)).map((v) => (
                <div key={v.slug} className={`dr-video is-${v.format}`}>
                  <VideoKarta v={v} kade="uspehi" />
                </div>
              ))}
            </div>
            <Panel3D vid="video" className="is-samo-tel" />
          </div>
        </section>

        <Sekcia id="zad-kadar" vid="lichnost" fon="pm-meko" eyebrow="Зад кадър" title="Как изглежда денят ми" sub="Истински кадри — без стокови снимки. Плюс слайдовете от презентацията, която показвам на срещите (таблата в нея са с демо данни).">
          <Galeria snimki={GALERIA} />
        </Sekcia>

        {SABITIA.length > 0 && (
          <Sekcia id="sabitia" vid="klienti" eyebrow="Конференции и събития" title="Там, където се говори за AI и маркетинг">
            {SABITIA.map((s) => (
              <div key={s.ime} className="mb-10">
                <h3 className="mb-4 text-lg font-bold" style={{ color: "var(--v2-ink)" }}>{s.ime} <span className="v2-mono text-[12px] font-normal" style={{ color: "var(--v2-faint)" }}>· {s.data} · {s.myasto}</span></h3>
                <Galeria snimki={s.snimki} />
              </div>
            ))}
          </Sekcia>
        )}

        <DovolniKlientiV3 />
        <ClientsV2 />

        <section className="v2-section">
          <div className="v2-wrap">
            <div className="pm-tamno pb-panel">
              <Glava3D vid="sreshta" ton="noshtno" className="is-krai">
                <p className="v2-eyebrow">Следващата стъпка</p>
                <h2 className="v2-title-plain">Безплатна консултация и демо за фирмата ти</h2>
                <p className="v2-sub">
                  За 60 минути онлайн намираме какво да поеме AI във фирмата ти: отговорите на клиенти, обажданията, рекламите или отчетите. После ти правим безплатно демо.
                </p>
                <PrizivVrazka
                  location="uspehi"
                  adres="/booking?utm_source=site&utm_medium=uspehi"
                  className="v2-btn v2-btn-primary is-lg justify-center text-center min-[390px]:whitespace-nowrap max-sm:!px-1 max-sm:!text-[14px]"
                >
                  {PRIZIV.buton} <span className="v2-arrow max-sm:hidden" aria-hidden>→</span>
                </PrizivVrazka>
              </Glava3D>
            </div>
          </div>
        </section>
      </main>
      <FooterV2 light />
    </div>
  );
}
