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

import "../v2/v2-design.css";
import type { Metadata } from "next";
import Link from "next/link";
import { DemoViewTracker } from "@/components/tracking/DemoViewTracker";
import { OtzivKarta } from "@/components/site/OtzivKarta";
import { IVO, KATI, NELI_FIRMI, NELI_HORA, STROITEL, type Karta } from "@/lib/site/otzivi-videa";
import { SAIT_TEL_HREF, SAIT_TEL_INTL } from "@/lib/site/kontakt";

const TITLE = "Видео отзиви · истински хора, истински резултати";
const DESCRIPTION =
  "Видео отзиви от клиенти на ProMarketing: строител, кредитен консултант, основател на B2B платформа и терапевт, която прави видеата си с AI. С техните думи и числа.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/otzivi" },
  robots: { index: true, follow: true },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/otzivi",
    type: "website",
    images: [{ url: "/otzivi/email/ivo.jpg", width: 1040, height: 585 }],
  },
};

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
      label: "Избери си час · 45 минути",
      href: `/booking?v=${v}`,
      note: "Безплатен разговор за процесите във фирмата ти и какво от тях може да поеме AI.",
    },
  };
  const hora: Sekcia = {
    key: "hora",
    eyebrow: "🎓 За хора",
    title: "Хора без технически опит, които вече работят с AI",
    sub: "Менторската програма и обученията. Виждаш какво правят с AI и какво казват за работата с Ивайло. Доход не обещаваме на никого.",
    karti: [KATI, { ...NELI_HORA, id: programa ? "neli" : "neli-hora" }],
    cta: {
      label: "Избери си час за разговор",
      href: `/konsultacia?v=${v}`,
      note: "Оставяш име и телефон, екипът ти се обажда и уговаряте час за разговора.",
    },
  };
  const sekcii = programa ? [hora, firmi] : [firmi, hora];

  return (
    <div data-v2 className="v2-scope" style={{ background: "var(--v2-void)", minHeight: "100vh" }}>
      <DemoViewTracker />
      <header className="v2-wrap flex items-center justify-between gap-4 pt-6">
        <Link href="/" className="text-[15px] font-bold tracking-tight" style={{ color: "var(--v2-ink)" }}>
          ProMarketing <span style={{ color: "var(--v2-faint)", fontWeight: 500 }}>· Ивайло Петев</span>
        </Link>
        <a href={SAIT_TEL_HREF} className="v2-mono text-[13px]" style={{ color: "var(--v2-muted)" }}>
          {SAIT_TEL_INTL}
        </a>
      </header>

      <main>
        <section className="v2-section" style={{ paddingBlock: "clamp(32px, 6vw, 64px) clamp(8px, 2vw, 16px)" }}>
          <div className="v2-wrap">
            <p className="v2-eyebrow">📍 Реални кадри</p>
            <h1 className="v2-title mt-3" style={{ fontSize: "clamp(2rem, 6vw, 3.6rem)", lineHeight: 1.05 }}>
              Истински хора · истински резултати
            </h1>
            <p className="max-w-[60ch] text-[16px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              Клиентите ни разказват на видео какво се промени. Натисни ▶ и ги чуй сам, със звука.
            </p>
            <nav className="mt-6 flex flex-wrap gap-2" aria-label="Секции">
              {sekcii.map((s) => (
                <a key={s.key} href={`#za-${s.key}`} className="v2-btn" style={{ minHeight: 0, padding: "9px 16px", fontSize: 14 }}>
                  {s.eyebrow}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {sekcii.map((s) => (
          <section key={s.key} id={`za-${s.key}`} className="v2-section" style={{ paddingBlock: "clamp(32px, 5vw, 64px)", scrollMarginTop: 16 }}>
            <div className="v2-wrap">
              <div className="v2-head" style={{ marginBottom: "clamp(20px, 3vw, 32px)" }}>
                <p className="v2-eyebrow">{s.eyebrow}</p>
                <h2 className="v2-title-plain" style={{ fontSize: "clamp(1.6rem, 4vw, 2.6rem)" }}>{s.title}</h2>
                <p className="max-w-[62ch] text-[15px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{s.sub}</p>
              </div>

              <div className="flex flex-col gap-6">
                {s.karti.map((k) => (
                  <OtzivKarta key={k.id} k={k} />
                ))}
              </div>

              <div className="mt-8 flex flex-col items-start gap-3">
                <Link href={s.cta.href} className="v2-btn v2-btn-primary is-lg">
                  {s.cta.label} <span className="v2-arrow">→</span>
                </Link>
                <p className="max-w-[56ch] text-[14px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{s.cta.note}</p>
              </div>
            </div>
          </section>
        ))}
      </main>

      <footer className="v2-wrap pb-10 pt-6">
        <p className="v2-mono border-t pt-6 text-[13px]" style={{ borderColor: "var(--v2-line)", color: "var(--v2-faint)" }}>
          🌐{" "}
          <a href="https://petevai.com" style={{ color: "var(--v2-muted)" }}>
            petevai.com
          </a>{" "}
          ·{" "}
          <Link href="/" style={{ color: "var(--v2-muted)" }}>
            promarketing.pw
          </Link>
        </p>
      </footer>
    </div>
  );
}
