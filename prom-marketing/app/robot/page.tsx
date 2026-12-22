import { Glava3D } from "@/components/scena3d/Glava3D";
import { PM_KLAS } from "@/app/v2/pm";
import dynamic from "next/dynamic";
import { BookOpen, MessageCircle, Inbox, Package } from "lucide-react";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { RobotSilhouette } from "@/components/robot/RobotSilhouette";
import { RobotWaitlistForm } from "@/components/robot/RobotWaitlistForm";

const FooterV2 = dynamic(() =>
  import("@/components/landing/v2/FooterV2").then((m) => ({ default: m.FooterV2 }))
);

/* =====================================================================
   /robot — „Поръчай робот · скоро". Тийзър с една цел: човек да се
   запише в списъка. Роботът още е „под покривалото" — силует, какво ще
   прави (работник: физическа работа + разговор на български) и формата.
   Без цени (Ивайло: „никъде цени") и без дата — записаните научават първи.
   ===================================================================== */

const CAN = [
  {
    icon: Package,
    title: "Върши физическа работа",
    body: "Ще носи, подрежда и разнася — работата с ръце, която изяжда часовете на екипа. Работник, не украса.",
  },
  {
    icon: MessageCircle,
    title: "Говори на български",
    body: "Поздравява, отговаря, шегува се — с име и характер, които избираш ти. Хората си говорят с него, а не само го снимат.",
  },
  {
    icon: BookOpen,
    title: "Знае твоя бизнес",
    body: "Какво предлагаш, кога работиш, какво питат хората. Отговаря като човек от екипа, не като рекламна табела.",
  },
  {
    icon: Inbox,
    title: "Приема запитвания",
    body: "Записва телефона на всеки, който се заинтересува, и го праща в CRM-а. Нищо не остава на салфетка.",
  },
];

const WHERE = ["Складове", "Магазини", "Ресторанти и хотели", "Събития", "Офиси"];

const FAQ = [
  { q: "Кога?", a: "Скоро. Записаните в списъка научават датата преди всички." },
  { q: "Каква работа ще върши?", a: "Физическа работа и разговор с хората: носи, подрежда, разнася, посреща и отговаря. Какво точно ще прави при теб, решаваме заедно — записаните научават подробностите първи." },
  { q: "Защо точно на български?", a: "Защото фабричният глас на робота не го говори, а хората искат да си говорят с него на своя език. Това е причината да го правим." },
];

export default function RobotPage() {
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <NavbarV2 light />
      <main data-v2>
        <section className="v2-section pm-meko pb-geroy" aria-labelledby="robot-title">
          <div className="v2-wrap grid items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-14">
            <div className="min-w-0">
              <p className="v2-eyebrow">Поръчки · скоро</p>
              <h1 id="robot-title" className="pm-hero-h1">
                <span className="whitespace-nowrap">Робот-работник,</span> който <span className="v2-grad">говори български</span>
              </h1>
              <p className="pm-hero-sub">
                Хуманоиден робот с нашия AI. Ще върши физическа работа — носи, подрежда, разнася — и ще
                разговаря с хората на техния език. Още е под покривалото.
              </p>

              <div id="spisak" className="v2-card mt-9 max-w-[520px] scroll-mt-28" style={{ transform: "none" }}>
                <p className="pm-h3 mb-5">
                  Списък за поръчка
                </p>
                <RobotWaitlistForm location="robot_page" />
              </div>
            </div>

            <div className="pb-scena">
              <RobotSilhouette id="rp" className="block h-auto w-full" />
              <span
                className="pb-etiket absolute left-4 top-4 rounded-full px-4 py-1.5"
                style={{ background: "#ffffff", border: "1px solid var(--pm-line)" }}
              >
                Скоро
              </span>
            </div>
          </div>
        </section>

        <section className="v2-section" aria-labelledby="robot-can">
          <div className="v2-wrap">
            <Glava3D vid="spisak">
              <div className="v2-head">
                <p className="v2-eyebrow">Какво ще може</p>
                <h2 id="robot-can" className="v2-title-plain">
                  Не играчка за снимка — <span className="v2-grad">работник в екипа ти</span>
                </h2>
              </div>
            </Glava3D>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CAN.map(({ icon: Icon, title, body }) => (
                <div key={title} className="v2-card">
                  <span
                    className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{ background: "var(--pm-soft)", border: "1px solid var(--pm-line)" }}
                  >
                    <Icon className="h-5 w-5" style={{ color: "var(--v2-cyan)" }} aria-hidden />
                  </span>
                  <h3 className="text-[19px]" style={{ color: "var(--v2-ink)" }}>
                    {title}
                  </h3>
                  <p className="mt-2 text-[16px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                    {body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-2">
              <span className="pb-etiket mr-2">
                Къде
              </span>
              {WHERE.map((w) => (
                <span
                  key={w}
                  className="pb-hap e-stat"
                >
                  {w}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="v2-section pm-meko" aria-labelledby="robot-faq">
          <div className="v2-wrap grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <Glava3D vid="vapros" className="is-kolona">
              <h2 id="robot-faq" className="v2-title-plain">
                Въпросите, които всички задават
              </h2>
            </Glava3D>
            <div>
            <dl className="flex flex-col gap-4">
              {FAQ.map(({ q, a }) => (
                <div key={q} className="v2-card">
                  <dt className="text-[18px] font-bold" style={{ color: "var(--v2-ink)" }}>
                    {q}
                  </dt>
                  <dd className="mt-1.5 text-[16px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
                    {a}
                  </dd>
                </div>
              ))}
            </dl>
            <a href="#spisak" className="v2-btn v2-btn-primary mt-8">
              Запиши се първи
              <span aria-hidden className="v2-arrow">→</span>
            </a>
            </div>
          </div>
        </section>
      </main>
      <FooterV2 light />
    </div>
  );
}
