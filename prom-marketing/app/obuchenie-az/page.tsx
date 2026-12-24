/* ---------------------------------------------------------------------------
   /obuchenie-az — „AI обучение за екипа ти — платено от държавата“ (08.11.2026).

   Лендинг за платения трафик от Meta: проект „Специфични умения за работната
   сила“ на Агенцията по заетостта (ПРЧР 2021–2027), срок 16.11.2026, 16:00.
   Една цел — телефонът. Формата праща към /api/leads/obuchenie-az, картонът
   влиза в CRM-а с source „sait-obuchenie-az“ и Ели звъни до минути
   (профилът е в lib/voice/auto-call-rules.ts → FORM_PROFILES).

   Визуалният език е този на началната страница (app/v2/v2-design.css).
   Сървърен компонент; в браузъра тръгват само броячът и формата.
--------------------------------------------------------------------------- */
import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import type { Metadata } from "next";
import { Check, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/landing/Logo";
import { Countdown } from "@/components/obuchenie-az/Countdown";
import { ObuchenieAzForm } from "@/components/obuchenie-az/ObuchenieAzForm";
import { withSocial } from "@/lib/seo/social";
import { PageSchema } from "@/components/seo/PageSchema";

const TITLE = "AI обучение за фирми: курс по изкуствен интелект";
const DESCRIPTION =
  "AI обучение за екипа, платено от държавата: до 1 278,23 € на човек. Последният прием приключи на 16 ноември, остави телефон за следващия.";

export const metadata: Metadata = withSocial({
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/obuchenie-az" },
  openGraph: {
    title: "Държавата плаща 100 % AI обучението на екипа ти",
    description: DESCRIPTION,
    url: "/obuchenie-az",
    locale: "bg_BG",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Държавата плаща 100 % AI обучението на екипа ти", description: DESCRIPTION },
});

const STEPS = [
  "Оставяш телефон, звъним до минути и проверяваме допустимостта на фирмата (2 минути).",
  "Ние пишем цялото заявление и приложенията по длъжностите на твоите хора. Ти подписваш с КЕП и го пращаш през ССЕВ. Една стъпка.",
  "След одобрение от Агенцията: обучението на екипа ти (24 учебни часа, 4 на място + 20 онлайн на живо), сертификат за всеки, 100 % от сумата се възстановява на фирмата.",
];

const ELIGIBLE = [
  "Всяка фирма, ЕТ или самоосигуряващо се лице (и управител на ЕООД без служители)",
  "Служители на трудов договор от 4 часа нагоре или на договор за управление",
  "Без обучения с публични средства през 2026 г.",
];
const NOT_ELIGIBLE = "Не: общини, училища и университети, първично земеделие и рибарство; хора на граждански договор";

const MODULES = [
  { n: "01", t: "AI агент, който отговаря на клиентите", d: "по вашите процеси и вашите въпроси" },
  { n: "02", t: "Автоматизации вместо ръчна работа", d: "имейл, календар, формуляри, таблици, телефония" },
  { n: "03", t: "Данни, сигурност и EU AI Act", d: "какво може и какво не" },
  { n: "04", t: "Внедряване на работното място", d: "всеки си пуска своя агент и мери резултата" },
];

const FAQ = [
  {
    q: "Трябва ли фирмата да плаща нещо?",
    a: "Не. При одобрение Агенцията възстановява 100 % от стойността на обучението (до праговете). Фирмата плаща на обучителя след обучението и получава сумата обратно по искане за плащане.",
  },
  { q: "Може ли само аз, без служители?", a: "Да, самоосигуряващите се и управителите на договор за управление са допустими, до 1 278,23 €." },
  {
    q: "Какво ми трябва за заявлението?",
    a: "ЕИК, списък на хората с длъжности, длъжностните характеристики (подписани, с дата), КЕП и профил в ССЕВ. Всичко останало пишем ние.",
  },
  {
    q: "Къде и кога е обучението?",
    a: "Смесена форма: 4 учебни часа при вас (или в Русе), 20 часа онлайн на живо, в удобни за екипа дни, до лятото на 2027 г.",
  },
  {
    q: "Защо е „специфично“ обучение?",
    a: "Защото е по конкретните длъжности и процеси на фирмата, не общ курс по компютри: така го изисква проектът и така го пишем.",
  },
];

function Cta({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <a href="#forma" className="v2-btn v2-btn-primary is-lg w-full justify-center sm:w-auto">
        Провери дали фирмата ти е допустима
        <span aria-hidden className="v2-arrow">
          →
        </span>
      </a>
      <p className="mt-3 text-[15px] text-[var(--v2-faint)]">
        Звъним до минути в делник 10:00–18:00 <span className="hidden sm:inline">· </span>
        <br className="sm:hidden" />
        <a href="tel:+359877399963" className="pmA-vrazka inline-flex min-h-11 items-center">
          0877 399 963
        </a>
      </p>
    </div>
  );
}

export default function ObuchenieAzPage() {
  return (
    <div data-v2 className={PM_KLAS} style={{ overflowX: "clip" }}>
      <PageSchema path="/obuchenie-az" name={TITLE} description={DESCRIPTION} crumb="AI обучение за фирми" />
      {/* overflow-x: clip (не hidden от .v2-scope) — иначе лепкавата лента със срока не лепне. */}
      {/* v2-design.css слага overflow-x: hidden на html/body — това чупи лепкавата лента; clip пази същото без скрол контейнер. */}
      <style>{"html{scroll-behavior:smooth}html,body{overflow-x:clip}"}</style>

      <header className="pmA-lenta">
        <Countdown />
        <div className="v2-wrap flex items-center justify-between gap-3 py-3">
          <Link href="/" aria-label="ProMarketing — начало" className="inline-flex min-h-11 items-center">
            <Logo markId="pm-az" />
          </Link>
          <a href="#forma" className="v2-btn shrink-0">
            <span className="sm:hidden">Провери</span>
            <span className="hidden sm:inline">Провери допустимостта</span>
          </a>
        </div>
      </header>

      <main className="pmA">
        {/* ГЕРОЙ */}
        <section className="v2-section pmA-geroy pmA-meko is-kasa">
          <div className="v2-wrap grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
            <div>
              <p className="pmA-etiket">
                Проект „Специфични умения за работната сила“ · Агенция по заетостта · ПРЧР 2021–2027
              </p>
              <h1 className="pm-hero-h1" lang="bg">
                Държавата плаща <span className="v2-grad">100 %</span> AI обучението на екипа ти
              </h1>
              <p className="pm-hero-sub">
                До <strong className="text-[var(--v2-ink)]">1 278,23 € на човек</strong> и до{" "}
                <strong className="text-[var(--v2-ink)]">15 338,76 € на фирма</strong> се възстановяват изцяло. Ние подготвяме
                заявлението, ти само подписваш с КЕП.{" "}
                <strong className="text-[var(--v2-ink)]">Последният прием приключи на 16.11.2026.</strong> Остави телефон и ще
                ти звъннем, щом обявят нов.
              </p>
              <Cta className="mt-8" />
            </div>

            <div className="pmA-fakti">
              {[
                ["100 %", "възстановени на фирмата"],
                ["1 278,23 €", "на човек"],
                ["15 338,76 €", "на фирма"],
                ["16.11.2026", "приключи последният прием"],
              ].map(([big, small]) => (
                <div key={big}>
                  <p>{big}</p>
                  <p>{small}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* КАК СТАВА */}
        <section className="v2-section pm-tamno">
          <div className="v2-wrap">
            <Glava3D vid="spisak" ton="noshtno">
              <div className="v2-head">
                <p className="v2-eyebrow">3 стъпки</p>
                <h2 className="v2-title-plain">Как става</h2>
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
          </div>
        </section>

        {/* КОЙ Е ДОПУСТИМ */}
        <section className="v2-section">
          <div className="v2-wrap grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <Glava3D vid="klienti" className="is-kolona">
              <div className="v2-head !mb-0">
                <p className="v2-eyebrow">Допустимост</p>
                <h2 className="v2-title-plain">Кой е допустим</h2>
                <p className="v2-sub">Не си сигурен? Остави телефон и го проверяваме заедно за 2 минути.</p>
              </div>
            </Glava3D>
            <ul className="v2-card grid gap-4">
              {ELIGIBLE.map((t) => (
                <li key={t} className="flex items-start gap-3 text-[17px] leading-relaxed">
                  <Check className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--v2-mint)" }} aria-hidden />
                  <span>{t}</span>
                </li>
              ))}
              <li className="flex items-start gap-3 border-t border-[var(--v2-line)] pt-4 text-[17px] leading-relaxed text-[var(--v2-muted)]">
                <X className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--v2-err)" }} aria-hidden />
                <span>{NOT_ELIGIBLE}</span>
              </li>
            </ul>
          </div>
        </section>

        {/* КАКВО УЧИ ЕКИПЪТ */}
        <section className="v2-section pmA-meko">
          <div className="v2-wrap">
            <Glava3D vid="obuchenie">
              <div className="v2-head">
                <p className="v2-eyebrow">24 учебни часа</p>
                <h2 className="v2-title-plain">Какво учи екипът ти</h2>
              </div>
            </Glava3D>
            <div className="grid gap-4 sm:grid-cols-2">
              {MODULES.map((m) => (
                <div key={m.n} className="v2-card pmA-karta">
                  <p className="pmA-etiket">{m.n}</p>
                  <h3>{m.t}</h3>
                  <p>{m.d.charAt(0).toUpperCase() + m.d.slice(1)}</p>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[16px] text-[var(--v2-muted)]">Обучението е индивидуално за фирмата и длъжностите: така го изисква проектът.</p>
            <Cta className="mt-8" />
          </div>
        </section>

        {/* ЗАЩО PROMARKETING + ВАЖНО */}
        <section className="v2-section">
          <div className="v2-wrap grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="v2-card pmA-karta">
              <Glava3D vid="crm" className="is-kolona">
                <p className="pmA-etiket">Защо ProMarketing</p>
                <p className="!mt-0 !text-[19px] font-medium !text-[var(--v2-ink)]">
                  Строим AI системи за български фирми всеки ден: Ели звъни на новите клиенти до минути, CRM с автоматични отчети,
                  агенти за запитвания и оферти.
                </p>
                <p className="!mt-4">
                  Обучаваме върху реалните процеси на твоята фирма, не върху теория. Академията на Ивайло Петев: видео уроци и
                  групови сесии за хора, които строят AI системи.
                </p>
              </Glava3D>
            </div>
            <div className="v2-card pmA-karta !border-[var(--pm-g)]">
              <ShieldAlert className="mb-3 h-7 w-7 shrink-0 text-[var(--v2-cyan)]" aria-hidden />
              <h2 className="pm-h3">Важно</h2>
              <p>
                Одобрението е решение на Агенцията по заетостта, не го гарантираме. Парите се възстановяват на фирмата след
                проведеното обучение и отчета. Последният прием приключи на 16.11.2026. Заявления след срока не се разглеждат.
              </p>
            </div>
          </div>
        </section>

        {/* ФОРМАТА */}
        <section id="forma" className="v2-section pmA-meko scroll-mt-28">
          <div className="v2-wrap grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <Glava3D vid="obratno" className="is-kolona">
              <div className="v2-head !mb-0">
                <p className="v2-eyebrow">2 минути</p>
                <h2 className="v2-title-plain">
                  Провери дали фирмата ти е <span className="v2-grad">допустима</span>
                </h2>
                <p className="v2-sub">Оставяш телефон, звъним до минути, проверяваме допустимостта и ти казваме какво трябва за заявлението.</p>
              </div>
            </Glava3D>
            <ObuchenieAzForm />
          </div>
        </section>

        {/* ВЪПРОСИ */}
        <section className="v2-section">
          <div className="v2-wrap pmA-dva is-vaprosi">
            <Glava3D vid="vapros" className="is-kolona">
              <div>
                <p className="v2-eyebrow">Въпроси</p>
                <h2 className="v2-title-plain">Често питат</h2>
              </div>
            </Glava3D>
            <div className="pmA-vaprosi">
              {FAQ.map((x) => (
                <details key={x.q} className="v2-card pmA-vapros">
                  <summary>{x.q}</summary>
                  <p>{x.a}</p>
                </details>
              ))}
              <Cta className="mt-6" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--v2-line)] py-8">
        <div className="v2-wrap flex flex-col gap-2 text-sm text-[var(--v2-faint)] sm:flex-row sm:items-center sm:justify-between">
          <p>🌐 promarketing.pw · petevai.com · Pro Marketing LTD, Русе</p>
          <p>
            <Link href="/privacy" className="underline underline-offset-4 hover:text-[var(--v2-muted)]">
              Политика за поверителност
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
