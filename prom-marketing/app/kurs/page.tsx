import { Glava3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock3, ShieldCheck } from "lucide-react";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { CheckoutButton } from "@/components/webinar/CheckoutButton";
import { OFFERS } from "@/lib/webinar/config";

import { PageSchema } from "@/components/seo/PageSchema";
import { withSocial } from "@/lib/seo/social";
export const metadata: Metadata = withSocial({
  alternates: { canonical: "/kurs" },
  title: `${OFFERS.course.name} — 30-дневен курс`,
  description:
    "Изгради сам своята AI система за клиенти: реклами, фуния, AI агенти и автоматични продажби — за 30 дни, с шаблоните, които използваме на клиенти.",
});

const MODULES = [
  {
    n: "Седмица 1",
    title: "Основата: оферта и фуния",
    points: [
      "Офертата, на която се казва „да” — позициониране и цена",
      "Лендинг страница с една цел (шаблонът ни, готов за копиране)",
      "Lead magnet, който събира правилните хора",
    ],
  },
  {
    n: "Седмица 2",
    title: "Реклами, които се плащат сами",
    points: [
      "Meta Ads от нулата: кампания, публики, бюджет",
      "AI креативи и текстове за минути — с нашите промптове",
      "Как да четеш числата: кога да спреш и кога да наливаш",
    ],
  },
  {
    n: "Седмица 3",
    title: "AI агентите: отговор за секунди",
    points: [
      "AI чат на сайта и в Messenger/Instagram — стъпка по стъпка",
      "Автоматична квалификация и запис на срещи",
      "Follow-up машината: ден 2, 5, 10 — до „да” или „не”",
    ],
  },
  {
    n: "Седмица 4",
    title: "Автоматични продажби и мащаб",
    points: [
      "Плащания с 1 линк (Stripe) и автоматичен онбординг",
      "CRM-ът, който се попълва сам — виждаш всичко в едно",
      "Скалиране: от първата продажба към предвидим поток",
    ],
  },
];

const INCLUDED = [
  "4 модула · 20+ видео урока на български",
  "Всички шаблони: лендинг, реклами, промптове, follow-up",
  "Живи Q&A сесии всяка седмица по време на курса",
  "Общност на участниците — въпроси и отговори всеки ден",
  "Достъп завинаги + всички бъдещи обновявания",
  "Сертификат за завършен курс",
];

export default function KursPage() {
  const c = OFFERS.course;
  const m = OFFERS.mentorship;
  return (
    <>
      <PageSchema path="/kurs" name="30-дневен курс за AI продажбена машина" description="Курс за собственици: как се строи система, която води клиенти и ги затваря." crumb="Курс" />
      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />
        <main data-v2>
          {/* HERO */}
          <section className="v2-section vc-geroy vc-meko">
            <div className="v2-wrap vc-dva">
              <div>
                <span className="v2-eyebrow">30-дневен курс · на български</span>
                <h1 className="pm-hero-h1">{c.name}</h1>
                <p className="pm-hero-sub font-semibold !text-[var(--pm-ink)]">{c.tagline}</p>
                <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-[var(--pm-mut)]">
                  Същата система, която внедряваме на клиенти — разглобена на стъпки, с всички шаблони,
                  за да я изградиш сам за 30 дни.
                </p>
                <div className="mt-8">
                  <CheckoutButton product="course">Запиши се</CheckoutButton>
                  <p className="mt-4 flex items-start gap-2.5 text-[16px] leading-snug text-[var(--pm-ink)]">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--pm-g)]" aria-hidden /> 14-дневна гаранция: не ти хареса — връщаме парите.
                  </p>
                </div>
              </div>
              {/* 22.12.2026 — това, което се строи в курса: реклама → фуния → клиенти */}
              <Scena3D vid="marketing" razmer="golyama" className="vc-scena" />
            </div>
          </section>

          {/* МОДУЛИ */}
          <section className="v2-section">
            <div className="v2-wrap">
              <Glava3D vid="obuchenie">
                <div className="v2-head">
                  <h2 className="v2-title-plain">
                    30 дни · 4 модула · <span className="v2-grad"><span className="whitespace-nowrap">1 работеща</span> система</span>
                  </h2>
                </div>
              </Glava3D>
              <div className="vc-r2">
                {MODULES.map((mod) => (
                  <div key={mod.n} className="v2-card vc-karta">
                    <p className="vc-etiket !mt-0">{mod.n}</p>
                    <h3 className="!text-[22px]">{mod.title}</h3>
                    <ul className="vc-spisak">
                      {mod.points.map((p) => (
                        <li key={p}>
                          <Check aria-hidden />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* КАКВО ВКЛЮЧВА + ДОСТЪП */}
          <section className="v2-section vc-meko">
            <div className="v2-wrap grid gap-5 lg:grid-cols-[1.2fr_1fr]">
              <div className="v2-card vc-karta">
                <Glava3D vid="video" className="is-tesen">
                  <h2 className="v2-title-plain !mt-0 !text-[clamp(24px,1.4vw+16px,32px)]">Какво получаваш</h2>
                </Glava3D>
                <ul className="vc-spisak !mt-6">
                  {INCLUDED.map((i) => (
                    <li key={i}>
                      <Check aria-hidden />
                      <span>{i}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pm-tamno flex flex-col justify-between gap-8 rounded-[14px] p-[clamp(22px,2vw+12px,36px)]">
                <div>
                  <p className="vc-etiket">Достъп</p>
                  <p className="text-[clamp(22px,1.2vw+15px,28px)] font-extrabold leading-tight text-[var(--v2-ink)]">
                    Еднократно · достъп завинаги.
                  </p>
                  <p className="mt-4 flex items-start gap-2.5 text-[17px] leading-normal text-[var(--v2-muted)]">
                    <Clock3 className="mt-[3px] h-5 w-5 shrink-0 text-[var(--v2-cyan)]" aria-hidden /> Една спестена оперативна седмица покрива курса.
                  </p>
                </div>
                <CheckoutButton product="course">Купи курса</CheckoutButton>
              </div>
            </div>
          </section>

          {/* СЛЕДВАЩО СТЪПАЛО */}
          <section className="v2-section">
            <div className="v2-wrap">
              <div className="v2-card vc-dva p-[clamp(22px,3vw,44px)]">
                <div>
                  <h2 className="v2-title-plain !mt-0">Искаш да не си сам в изграждането?</h2>
                  <p className="v2-sub mt-4">
                    „{m.name}” — {m.tagline} Купилите курса получават кредит и доплащат само разликата.
                  </p>
                  <Link href="/mentor" className="pm-btn-sec mt-7 !min-h-[56px] max-[559px]:w-full">
                    Виж програмата →
                  </Link>
                </div>
                <Scena3D vid="ekspert" razmer="karta" />
              </div>
              <p className="vc-malki mt-8 text-center">
                ProMarketing · promarketing.pw · <Link href="/usloviya-kursove">Условия за курсове</Link> ·{" "}
                <Link href="/terms">Общи условия</Link> · <Link href="/privacy">Поверителност</Link>
              </p>
            </div>
          </section>
        </main>
        <FooterV2 light />
      </div>
    </>
  );
}
