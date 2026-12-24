/* /otzivi — „Истински хора · истински резултати“ (11.12.2026).

   Страницата, към която водят видео картите в автоматичните писма
   (`otziviLink` + `videoCard` в lib/email/sequence-layout.ts): кадър с ▶ в
   писмото → тук, на котвата на видеото (#stroitel, #ivo, #neli, #kati).

   Две секции: 🏢 за фирми и 🎓 за хора. `?za=programa` (писмата за
   програмата) слага 🎓 отгоре. Нели е и в двете; котвата `neli` е на
   картата в горната секция, за да не скача страницата надолу.

   `?k=<8 знака>` = личният линк от писмото → „👀 Гледа отзивите“ в картона
   (DemoViewTracker → /api/tracking/demo-view, като демото).
   `?v=` (ключът на писмото) се подава към /booking и /konsultacia, за да се
   види кое писмо доведе часа. Без `v` бутоните слагат `v=otzivi`.

   ⛔ Само истински думи и числа от
   „Маркетинг/Имейл маркетинг/otzivi-i-istorii-za-imeili-2026-12-11.md“.
   Строителят: без име, град и фирма, само замъгленото видео (проверено кадър
   по кадър). Клиентът с хранителния магазин НЕ е тук (няма „да“ за отзив).
   🎓: никакви обещания за доход. Миниатюрите за писмата: public/otzivi/email/. */

import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import { PRIZIV } from "@/lib/site/priziv";
import Link from "next/link";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { DemoViewTracker } from "@/components/tracking/DemoViewTracker";
import { OtzivKarta } from "@/components/site/OtzivKarta";
import { OtzivVideo } from "./OtzivVideo";
import "@/app/v2/drugi.css";
import { JsonLd } from "@/components/seo/JsonLd";
import { graph, webPageSchema } from "@/lib/seo/schema";
import { videaOtOtzivi } from "@/lib/seo/videa";
import { withSocial } from "@/lib/seo/social";
import { IVO, KATI, NELI_FIRMI, NELI_HORA, STROITEL, type Karta } from "@/lib/site/otzivi-videa";

const TITLE = "Видео отзиви · истински хора и резултати";
const DESCRIPTION =
  "Видео отзиви от клиенти на ProMarketing: строител, кредитен консултант, основател на B2B платформа и терапевт, която прави видеата си с AI. С техните думи.";

export const metadata: Metadata = withSocial({
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/otzivi" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/otzivi",
    type: "website",
    images: [{ url: "/otzivi/email/ivo.jpg", width: 1040, height: 585 }],
  },
});

type Sekcia = {
  key: "firmi" | "hora";
  eyebrow: string;
  title: string;
  sub: string;
  karti: Karta[];
  cta: { label: string; href: string; note: string };
};

/** Ключът на писмото за записа (`raw_payload.v` / `v` в лийда): само безопасни знаци. */
function chistV(raw: string | string[] | undefined): string {
  const v = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  return /^[\w.:-]{1,64}$/.test(v) ? v : "otzivi";
}

export default async function OtziviPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const q = await searchParams;
  const programa = (Array.isArray(q.za) ? q.za[0] : q.za) === "programa";
  const v = encodeURIComponent(chistV(q.v));

  const firmi: Sekcia = {
    key: "firmi",
    eyebrow: "🏢 За фирми",
    title: "Собственици на бизнес за работата с нас",
    sub: "AI автоматизации, CRM, видеа и реклами. Числата в отзивите са по думите на клиентите. Където сме мерили ние, пише го отделно.",
    karti: [STROITEL, IVO, { ...NELI_FIRMI, id: programa ? "neli-firmi" : "neli" }],
    cta: {
      label: PRIZIV.buton,
      href: `/booking?v=${v}`,
      note: `${PRIZIV.obeshtanie}. Минаваме през процесите ти и казваме какво от тях може да поеме AI.`,
    },
  };
  const hora: Sekcia = {
    key: "hora",
    eyebrow: "🎓 За хора",
    title: "Хора без технически опит, които вече работят с AI",
    sub: "Менторската програма и обученията. Виждаш какво правят с AI и какво казват за работата с Ивайло. Доход не обещаваме на никого.",
    karti: [KATI, { ...NELI_HORA, id: programa ? "neli" : "neli-hora" }],
    cta: {
      label: PRIZIV.buton,
      href: `/konsultacia?v=${v}`,
      note: "Оставяш име и телефон, екипът ти се обажда и уговаряте час за разговора.",
    },
  };
  const sekcii = programa ? [hora, firmi] : [firmi, hora];

  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <DemoViewTracker />
      <JsonLd
        json={graph(
          webPageSchema({ path: "/otzivi", name: TITLE, description: DESCRIPTION, breadcrumbs: [{ name: "Видео отзиви", path: "/otzivi" }] }),
          videaOtOtzivi(sekcii.flatMap((s) => s.karti)),
        )}
      />
      <NavbarV2 light />

      <main data-v2>
        <section className="v2-section pm-meko pb-geroy">
          <div className="v2-wrap">
            <Glava3D vid="otziv" className="is-geroy is-samo-pk">
              <p className="v2-eyebrow">📍 Реални кадри</p>
              <h1 className="pm-hero-h1">
                {/* неделим интервал: точката не остава в началото на реда */}
                Истински хора{"\u00a0"}· истински резултати
              </h1>
              <p className="pm-hero-sub">
                Клиентите ни разказват на видео какво се промени. Натисни ▶ и ги чуй сам, със звука.
              </p>
              <nav className="pb-hapove mt-8" aria-label="Секции">
                {sekcii.map((s) => (
                  <a key={s.key} href={`#za-${s.key}`} className="pb-hap">
                    {s.eyebrow}
                  </a>
                ))}
              </nav>
            </Glava3D>
          </div>
        </section>

        {sekcii.map((s, i) => (
          <section key={s.key} id={`za-${s.key}`} className={`v2-section ${i % 2 ? "pm-meko" : ""}`}>
            <div className="v2-wrap">
              <Glava3D vid={s.key === "firmi" ? "klienti" : "obuchenie"}>
                <div className="v2-head">
                  <p className="v2-eyebrow">{s.eyebrow}</p>
                  <h2 className="v2-title-plain">{s.title}</h2>
                  <p className="v2-sub">{s.sub}</p>
                </div>
              </Glava3D>

              <div className="pb-otziv flex flex-col gap-6">
                {s.karti.map((k) => (
                  <OtzivKarta key={k.id} k={k} media={<OtzivVideo k={k} />} />
                ))}
              </div>

              <div className="mt-10 flex flex-col items-start gap-4">
                <Link href={s.cta.href} className="v2-btn v2-btn-primary is-lg max-sm:whitespace-nowrap max-sm:!px-3 max-[389px]:!text-[14px]">
                  {s.cta.label} <span className="v2-arrow max-sm:hidden">→</span>
                </Link>
                <p className="max-w-[56ch] text-[16px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{s.cta.note}</p>
              </div>
            </div>
          </section>
        ))}
      </main>

      <FooterV2 light />
    </div>
  );
}
