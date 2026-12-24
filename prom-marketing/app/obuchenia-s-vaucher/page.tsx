/* ---------------------------------------------------------------------------
   /obuchenia-s-vaucher — „Обучения с ваучер от Агенцията по заетостта“ (18.11.2026).

   Страницата, която Агенцията по заетостта иска от всеки доставчик на обучение
   (ДОб) по ключови компетентности: работещ сайт с актуална информация за
   обученията с ваучери (Указания за ДОб, РД-01-256/14.08.2025). Линкът влиза в
   регистрацията на training.az.government.bg.

   Честно: докато Агенцията не ни впише, пише „кандидатстваме за вписване“.
   След одобрението — сменя се STATUS (и датата).
   Визуалният език е този на началната страница (app/v2/v2-design.css). Сървърен компонент.
--------------------------------------------------------------------------- */
import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import Link from "next/link";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { withSocial } from "@/lib/seo/social";
import { PageSchema } from "@/components/seo/PageSchema";

const TITLE = "Обучения с ваучери за заети лица: AI и цифрови умения";
const DESCRIPTION =
  "Обучения с ваучер от Агенцията по заетостта: „Изкуствен интелект в работата“ и „Цифрова компетентност“ по DigComp, онлайн на живо, с изпит.";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/obuchenia-s-vaucher" },
  openGraph: { title: "Обучения с ваучер — изкуствен интелект и цифрови умения", description: DESCRIPTION, url: "/obuchenia-s-vaucher", locale: "bg_BG", type: "website" },
});

/** Сменя се, когато Агенцията ни впише в списъка на доставчиците. */
const STATUS =
  "ПроМаркетинг ЕООД кандидатства за вписване в списъка на доставчиците на обучение по ключови компетентности на Агенцията по заетостта. След вписването ще можете да изберете нас за обучението по вашия ваучер.";

const COURSES = [
  {
    kk: "Ключова компетентност 3",
    title: "Изкуствен интелект в работата: данни, автоматизация и решения, основани на факти",
    hours: "30 учебни часа",
    points: [
      "ИИ асистенти за писма, обобщения, отчети и решаване на проблеми, с проверка на резултата",
      "Анализ на таблици и данни с ИИ: проценти, тенденции, графики",
      "Автоматизация на рутинни задачи и сметка колко време спестява",
      "Лични данни (GDPR) и Регламентът на ЕС за изкуствения интелект",
    ],
    exam: "Писмен изпит (тест и практическа задача) и документ за придобита ключова компетентност.",
  },
  {
    kk: "Ключова компетентност 4",
    title: "Цифрова компетентност по Европейската рамка DigComp, нива базово, средно, напреднало и високоспециализирано",
    hours: "по утвърдените програми за всяко ниво",
    points: [
      "Информация и данни, комуникация и сътрудничество",
      "Създаване на цифрово съдържание, включително основи на програмирането",
      "Безопасност и киберсигурност, решаване на проблеми",
    ],
    exam: "Изпит в Единния сертификационен център за цифрова компетентност и сертификат за придобито ниво.",
  },
];

const STEPS = [
  "Подаваш заявление за ваучер в портала на Агенцията по заетостта: за заети по трудово или служебно правоотношение и за самостоятелно заети лица.",
  "След одобрението избираш доставчик на обучение от списъка на Агенцията и сключваш договор за обучението.",
  "Учиш онлайн на живо с преподавател, полагаш изпита и получаваш документ. Обучението е безплатно за теб, плаща се с ваучера.",
];

const HOW = [
  "Онлайн в реално време (синхронно) с преподавател през лицензирана видеоконферентна платформа",
  "Учебни материали и задачи в електронната учебна платформа на ПроМаркетинг",
  "Групи до 20 души, по 3–4 учебни часа на ден, в удобно за работещите време",
  "Присъствието се отчита по протокола на платформата; документ след успешен изпит",
];

export default function ObucheniaSVaucherPage() {
  return (
    <div data-v2 className={PM_KLAS}>
      <PageSchema path="/obuchenia-s-vaucher" name={TITLE} description={DESCRIPTION} crumb="Обучения с ваучер" />
      <NavbarV2 light />

      <main className="pmA">
        <section className="v2-section pmA-geroy pmA-meko is-dalgo">
          <div className="v2-wrap pmA-dva is-geroy">
            <div>
              <nav aria-label="Трохи" className="pmA-trohi">
                <Link href="/">Начало</Link>
                <span aria-hidden>/</span>
                <span>Обучения с ваучер</span>
              </nav>
              <p className="pmA-etiket">
                Ваучери за обучение · Агенция по заетостта · Програма „Развитие на човешките ресурси“ 2021–2027
              </p>
              <h1 className="pm-hero-h1" lang="bg">
                Обучения по <span className="v2-grad">изкуствен интелект</span> и цифрови умения с ваучер
              </h1>
              <p className="pm-hero-sub">
                Безплатно за обучаемия, плаща се с ваучер от Агенцията по заетостта. Онлайн на живо, с изпит и документ.
              </p>
            </div>
            <Scena3D vid="vaucher" razmer="golyama" className="pmA-panel" />
          </div>
          <div className="v2-wrap">
            <p className="v2-card pmA-status">
              <strong>Статус · ноември 2026:</strong> {STATUS}
            </p>
          </div>
        </section>

        <section className="v2-section">
          <div className="v2-wrap">
            <Glava3D vid="obuchenie">
              <div className="v2-head">
                <p className="v2-eyebrow">Обученията</p>
                <h2 className="v2-title-plain">Какво предлагаме</h2>
              </div>
            </Glava3D>
            <div className="grid gap-5 lg:grid-cols-2">
              {COURSES.map((c) => (
                <article key={c.kk} className="v2-card pmA-karta">
                  <p className="pmA-etiket">{c.kk} · {c.hours}</p>
                  <h3 className="pm-h3">{c.title}</h3>
                  <ul className="mt-4 grid gap-2.5">
                    {c.points.map((p) => (
                      <li key={p} className="flex items-start gap-3 text-[17px] leading-relaxed">
                        <Check className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--v2-mint)" }} aria-hidden />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-5"><p className="border-t border-[var(--v2-line)] pt-4">{c.exam}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="v2-section pm-tamno">
          <div className="v2-wrap">
            <Glava3D vid="spisak" ton="noshtno">
              <div className="v2-head">
                <p className="v2-eyebrow">3 стъпки</p>
                <h2 className="v2-title-plain">Как става с ваучер</h2>
              </div>
            </Glava3D>
            <ol className="pmA-mreja k3 !mt-0">
              {STEPS.map((s, i) => (
                <li key={i} className="v2-card pmA-karta">
                  <span className="pmA-nomer">{i + 1}</span>
                  <p className="!mt-0">{s}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-[15.5px] text-[var(--v2-muted)]">
              Повече за ваучерите:{" "}
              <a href="https://az.government.bg/pages/kvalifikacija-umenija-i-karierno-razvitie-na-zaeti-lica/" target="_blank" rel="noopener noreferrer" className="pmA-vrazka">
                страницата на Агенцията по заетостта
              </a>
              .
            </p>
          </div>
        </section>

        <section className="v2-section">
          <div className="v2-wrap grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <Glava3D vid="ekspert" className="is-kolona">
              <div className="v2-head !mb-0">
                <p className="v2-eyebrow">Организация</p>
                <h2 className="v2-title-plain">Как се провежда</h2>
                <p className="v2-sub">Преподавател: Ивайло Петев, практик по внедряване на изкуствен интелект, автоматизации и CRM системи за малки и средни фирми.</p>
              </div>
            </Glava3D>
            <ul className="v2-card grid gap-4">
              {HOW.map((t) => (
                <li key={t} className="flex items-start gap-3 text-[17px] leading-relaxed">
                  <Check className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--v2-mint)" }} aria-hidden />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="kontakti" className="v2-section">
          <div className="v2-wrap">
            <Glava3D vid="obratno" ton="noshtno" className="is-krai">
              <div className="grid gap-3">
                <p className="v2-eyebrow">Контакти</p>
                <h2 className="v2-title-plain">ПроМаркетинг ЕООД</h2>
                <p className="text-[var(--v2-muted)]">ЕИК 207223552 · гр. Русе 7000, ул. „Цар Асен I-ви“ № 31</p>
                <p>
                  <a href="tel:+359877399963" className="pmA-vrazka">0877 399 963</a>
                  {" · "}
                  <a href="mailto:emmgivailopetev38@gmail.com" className="pmA-vrazka">emmgivailopetev38@gmail.com</a>
                </p>
              </div>
            </Glava3D>
          </div>
        </section>
      </main>

      <FooterV2 light />
    </div>
  );
}
