import type { Metadata } from "next";
import { PRIZIV } from "@/lib/site/priziv";
import Link from "next/link";
import {
  Bot,
  Calendar,
  GraduationCap,
  Headphones,
  LineChart,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { CheckoutButton } from "@/components/webinar/CheckoutButton";
import { SectionReveal } from "@/components/effects/SectionReveal";
import { AgentChatViz, DashboardViz } from "@/components/store/StoreViz";
import { OrderDialog } from "@/components/store/OrderDialog";
import { Scena3D, type Vid3D } from "@/components/scena3d/Scena3D";
import { OFFERS } from "@/lib/webinar/config";

import { PageSchema } from "@/components/seo/PageSchema";
import { withSocial } from "@/lib/seo/social";
import { Stalba } from "./Stalba";
import "@/app/v2/drugi.css";
export const metadata: Metadata = withSocial({
  alternates: { canonical: "/ai-reshenia" },
  // Страницата се казваше „Магазин" — неточно име за нещо, което продава
  // услуги и обучения, а не стоки. „AI решения" е и вярното описание, и
  // реална търсена заявка на български („AI решения за бизнес"), по която
  // вече се класират ai-masters.bg, flowexai.bg и aiconsult.digital.
  // absolute: без него шаблонът лепи марката и заглавието минава 60 знака.
  title: { absolute: "Изкуствен интелект за бизнеса: AI агенти и решения" },
  description:
    "AI чат и гласови агенти, CRM системи на нива, пакети сайт + CRM + реклами, обучения и абонаментна поддръжка. Подредени по нива.",
});

/**
 * /ai-reshenia — каталогът на ProMarketing: услугите, системите и обученията,
 * подредени по нива. 4 категории: Обучения (директна покупка през Stripe) · AI Агенти ·
 * Системи на нива (CRM достъпи) · Пакети по бизнес (с живи демота).
 * Цените с котва идват от /plan; ориентировъчните са маркирани изрично.
 */

const AGENTS = [
  {
    icon: Bot,
    name: "AI Чат Агент",
    desc: "Отговаря на клиентите ти в сайта, Messenger и Instagram за секунди — 24/7, на естествен български. Внедряване до 7 дни.",
  },
  {
    icon: Headphones,
    name: "AI Гласов Агент",
    desc: "Поема обаждания и гласови съобщения: отговаря, записва часове, потвърждава поръчки и звъни за напомняния — с човешки глас.",
  },
  {
    icon: LineChart,
    name: "Трейдинг Агент · обучение 1-на-1",
    buy: "trading-mentorship" as const,
    desc: "4 месеца, 16 лични сесии: стратегия, правила, бектест, демо — собствен агент, който разбираш и притежаваш.",
  },
];

const VERTICALS = [
  {
    icon: Star,
    name: "За инфлуенсъри и лични марки",
    demo: "/demo/influencer",
    desc: "Фуния за продажба на курсове, консултации и мърч + AI отговори на съобщенията + съдържание на автопилот.",
  },
  {
    icon: ShoppingBag,
    name: "За онлайн магазини",
    demo: "/demo/shop",
    desc: "Реклами + изоставени колички + AI обслужване + CRM — машината за поръчки на магазина ти.",
  },
  {
    icon: Users,
    name: "За B2B и услуги",
    demo: "/demo/b2b",
    desc: "Лийдове от реклами и сайта → AI квалификация → оферти → follow-up до затваряне. Нищо не се губи.",
  },
];

const SUPPORT = [
  { name: "Поддръжка S", desc: "Мониторинг, дребни корекции, месечен отчет." },
  { name: "Поддръжка M", desc: "S + нови автоматизации всеки месец + приоритет." },
  { name: "Поддръжка L", desc: "M + управление на рекламите + тримесечна стратегия." },
];

/** Зеленият плътен бутон: червеният остава един на ред. */
const ZELEN = "pm-btn dr-zelen max-[559px]:w-full disabled:opacity-60";

function CategoryHead({ n, title, sub, scena }: { n: string; title: string; sub: string; scena?: Vid3D }) {
  return (
    <SectionReveal>
      <div className={scena ? "mb-9 pm3d-kat" : "mb-9"}>
        <div className="min-w-0">
          <p className="v2-eyebrow">{n}</p>
          <h2 className="v2-title-plain">{title}</h2>
          <p className="v2-sub mt-4">{sub}</p>
        </div>
        {/* 20.12.2026 — 3D сцена на категорията (components/scena3d) */}
        {scena ? <Scena3D vid={scena} razmer="karta" /> : null}
      </div>
    </SectionReveal>
  );
}

export default function MagazinPage() {
  const c = OFFERS.course;
  const m = OFFERS.mentorship;

  return (
    <>
      <PageSchema path="/ai-reshenia" name="AI решения за бизнес — системи, агенти и обучения" description="AI чат и гласови агенти, CRM системи на нива, пакети сайт + CRM + реклами, обучения и абонаментна поддръжка." crumb="AI решения" />
      <div data-v2 className={PM_KLAS}>
        <NavbarV2 light />
        <main data-v2>
          {/* HERO */}
          <section className="v2-section vc-geroy vc-meko">
            <div className="v2-wrap vc-dva">
              <div>
                <span className="v2-eyebrow">AI решенията на ProMarketing</span>
                <h1 className="pm-hero-h1">
                  Агенти, обучения и системи — <span className="v2-grad">избери своето ниво.</span>
                </h1>
                <p className="pm-hero-sub">
                  Учиш се сам, работиш с ментор — или ние строим вместо теб. Директна покупка със
                  Stripe за обученията; системите тръгват от безплатен{" "}
                  <span className="whitespace-nowrap">60-минутен</span> разговор.
                </p>
              </div>
              {/* 20.12.2026 — 3D: трите нива (учиш се, с ментор, ние строим) като стъпала */}
              <Scena3D vid="niva" razmer="golyama" className="vc-scena" />
            </div>
          </section>

          {/* ① ОБУЧЕНИЯ */}
          <section className="v2-section">
            <div className="v2-wrap">
              <CategoryHead
                n="① Обучения · директна покупка"
                scena="softuer"
                title="Научи се да строиш агенти и системи"
                sub="Започваш веднага след плащане. 14-дневна гаранция „връщане на парите” за курсовете."
              />
              <div className="vc-r2">
                <SectionReveal delay={80}>
                  <div className="v2-card vc-karta">
                    <span className="vc-ikona"><GraduationCap aria-hidden /></span>
                    <h3 className="!text-[22px]">{c.name}</h3>
                    <p>
                      30-дневен курс: оферта, фуния, реклами, AI агенти, автоматични продажби — с всички
                      наши шаблони и живи Q&A сесии.
                    </p>
                    <p className="font-bold !text-[var(--pm-g)]">Еднократно · достъп завинаги</p>
                    <div className="mt-auto pt-6">
                      <CheckoutButton product="course">Купи курса →</CheckoutButton>
                    </div>
                  </div>
                </SectionReveal>

                <SectionReveal delay={160}>
                  <div className="v2-card vc-karta">
                    <span className="vc-ikona"><Sparkles aria-hidden /></span>
                    <h3 className="!text-[22px]">{m.name}</h3>
                    <p>{m.tagline} Изграждаме твоята AI система за клиенти заедно — до резултат.</p>
                    <p className="font-bold !text-[var(--pm-g)]">4 месеца · 16 сесии</p>
                    <div className="mt-auto pt-6">
                      <CheckoutButton product="mentorship" className={ZELEN}>Запази мястото си →</CheckoutButton>
                    </div>
                  </div>
                </SectionReveal>
              </div>
            </div>
          </section>

          {/* ② AI АГЕНТИ */}
          <section className="v2-section vc-meko">
            <div className="v2-wrap">
              <CategoryHead
                n="② AI Агенти · внедряваме или те учим"
                scena="chat"
                title="Работници, които не спят"
                sub="Чат, глас и трейдинг — агентът поема повтарящата се работа. Обхвата уточняваме заедно, според обема."
              />
              <SectionReveal>
                <div className="vc-r2 mb-5">
                  <AgentChatViz />
                  <DashboardViz />
                </div>
              </SectionReveal>
              <div className="vc-r3">
                {AGENTS.map((a, i) => (
                  <SectionReveal key={a.name} delay={i * 80}>
                    <div className="v2-card vc-karta">
                      <span className="vc-ikona"><a.icon aria-hidden /></span>
                      <h3>{a.name}</h3>
                      <p>{a.desc}</p>
                      <div className="vc-dolu">
                        {"buy" in a && a.buy ? (
                          <CheckoutButton product={a.buy} className={ZELEN}>Запази мястото си →</CheckoutButton>
                        ) : (
                          <>
                            <OrderDialog service={a.name} className={i === 0 ? undefined : "pm-btn dr-zelen w-full"} />
                            <Link href="/booking" className="pm-btn-sec">
                              {PRIZIV.butonKas}
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>

          {/* ③ СИСТЕМИ НА НИВА */}
          <section className="v2-section">
            <div className="v2-wrap">
              <CategoryHead
                n="③ Системи · CRM достъпи на нива"
                scena="crm"
                title="Ние строим — ти управляваш"
                sub="Всяко ниво надгражда предишното. Започваш откъдето ти трябва; детайлите са на /plan."
              />
              <Stalba />
              <SectionReveal delay={120}>
                <p className="mt-5 rounded-[14px] border border-[var(--pm-line)] bg-[var(--pm-soft)] px-6 py-5 text-center text-[17px] leading-relaxed text-[var(--pm-mut)]">
                  Искаш само <strong className="text-[var(--pm-ink)]">уебсайт + CRM</strong> без рекламите?{" "}
                  Кажи го на <strong className="text-[var(--pm-g)]">безплатния разговор</strong> — правим и само това.
                </p>
              </SectionReveal>
            </div>
          </section>

          {/* ④ ПАКЕТИ ПО БИЗНЕС + ДЕМО */}
          <section className="v2-section vc-meko">
            <div className="v2-wrap">
              <CategoryHead
                n="④ Пакети по бизнес · виж живото демо"
                scena="integracii"
                title="Готови машини за твоя бранш"
                sub="Кликни демото — виждаш системата, която ще получиш, още преди да сме говорили."
              />
              <div className="vc-r3">
                {VERTICALS.map((v, i) => (
                  <SectionReveal key={v.name} delay={i * 80}>
                    <div className="v2-card vc-karta">
                      <span className="vc-ikona"><v.icon aria-hidden /></span>
                      <h3>{v.name}</h3>
                      <p>{v.desc}</p>
                      <div className="vc-dolu">
                        <Link href={v.demo} className="pm-btn dr-zelen">
                          Виж живото демо →
                        </Link>
                        <OrderDialog service={v.name} buttonLabel="Поръчай пакета" className="pm-btn-sec cursor-pointer" />
                      </div>
                    </div>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>

          {/* АБОНАМЕНТИ */}
          <section className="v2-section">
            <div className="v2-wrap">
              <CategoryHead
                n="⑤ Абонаменти"
                scena="marketing"
                title="Системата жива — всеки месец"
                sub="След изграждането: поддръжка, нови автоматизации и управление на рекламите."
              />
              <div className="vc-r3">
                {SUPPORT.map((s, i) => (
                  <SectionReveal key={s.name} delay={i * 70}>
                    <div className="v2-card vc-karta">
                      <h3>{s.name}</h3>
                      <p>{s.desc}</p>
                    </div>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>

          {/* ФИНАЛ */}
          <section className="v2-section pm-tamno">
            <div className="v2-wrap text-center">
              <SectionReveal>
                <h2 className="v2-title-plain !mt-0">Не си сигурен кое ниво е за теб?</h2>
                <p className="v2-sub mx-auto mt-4">
                  60 минути разговор — казваме ти честно откъде да започнеш (често отговорът е
                  безплатното обучение).
                </p>
                <Link href="/booking" className="pm-btn mt-8 max-sm:whitespace-nowrap max-sm:!px-3 max-[389px]:!text-[14px]">
                  <Calendar className="h-5 w-5 max-sm:hidden" aria-hidden /> {PRIZIV.buton}
                </Link>
                <p className="v2-sub mx-auto mt-4 !text-[16px]">{PRIZIV.obeshtanie}</p>
              </SectionReveal>
              <p className="mt-9 text-[16px] leading-relaxed text-[var(--v2-muted)]">
                <ShieldCheck className="mr-2 inline-block h-5 w-5 align-[-4px] text-[var(--v2-cyan)]" aria-hidden />
                Плащане със Stripe · 14-дневна гаранция за курсовете · фактура за всяка покупка
              </p>
              <p className="vc-malki mt-3">
                <Link href="/usloviya-kursove">Условия за курсове</Link> · <Link href="/terms">Общи условия</Link> ·{" "}
                <Link href="/privacy">Поверителност</Link>
              </p>
            </div>
          </section>
        </main>
        <FooterV2 light />
      </div>
    </>
  );
}
