import { Glava3D } from "@/components/scena3d/Glava3D";
import Link from "next/link";
import { Check } from "lucide-react";
import { Scena3D } from "@/components/scena3d/Scena3D";

const MODULES = [
  {
    n: "Месец 1",
    title: "AI Основи",
    body: "От нулата до увереност с AI — без блокажи.",
    bullets: [
      "Как мислят моделите (ChatGPT, Claude, Gemini) — на разговорен език",
      "Prompt engineering · техники, които работят в реална работа",
      "Какво е AI агент и кога има смисъл да го използваш",
      "Първи practical workflow в края на месеца",
    ],
  },
  {
    n: "Месец 2",
    title: "Автоматизация · n8n, Make, OpenAI",
    body: "Спираш да правиш ръчно това, което може да тече само.",
    bullets: [
      "n8n · self-hosted безкрайни workflow-и (любимият ми инструмент)",
      "Make.com · кога е по-добрият избор и защо",
      "API интеграции · OpenAI, webhooks, Google Sheets, Telegram",
      "Реален пример: авто-обработка на лидове от форма до CRM",
    ],
  },
  {
    n: "Месец 3",
    title: "CRM + Маркетинг с AI",
    body: "От лид до клиент — автоматично и измеримо.",
    bullets: [
      "Как се изгражда CRM (Supabase или готов) с твоите процеси",
      "Lead generation · Meta форми, lead magnets, AI scoring",
      "Имейл sequences с AI · drafts, follow-ups, персонализация",
      "Meta Ads + AI · оптимизация на креативи и публики",
    ],
  },
  {
    n: "Месец 4",
    title: "Твой AI бизнес или внедряване",
    body: "Прилагаш всичко — или вътре във фирмата си, или като собствен AI бизнес.",
    bullets: [
      "Позициониране · какво продаваш и на кого",
      "Оферта и цена · как ги пишеш да привличат правилните клиенти",
      "Outreach стратегия за първите 3 реални проекта",
      "Capstone проект · реална система, която работи в края на месеца",
    ],
  },
];

const INCLUDED = [
  "16 × 60 мин 1-на-1 сесии онлайн (Google Meet)",
  "Личен ментор · аз, не асистент",
  "Достъп до моите prompt библиотеки и n8n workflow templates",
  "Telegram канал за въпроси между сесиите",
  "Записи на сесиите · за повторен преглед",
  "Преглед на твоите реални проекти и код",
  "Сертификат за завършена програма",
];

const FOR_WHO = [
  {
    title: "За собственици на малък/среден бизнес",
    body: "Искаш да внедриш AI в твоята фирма — CRM, маркетинг, обслужване — без да наемаш отдел.",
  },
  {
    title: "За маркетолози и фрийлансъри",
    body: "Искаш да добавиш AI услуги в портфолиото си — реални workflow-и, които можеш да продаваш.",
  },
  {
    title: "За хора в кариерен преход",
    body: "Виждаш накъде отива работата и искаш да си в правилната половина — тази, която строи AI системите.",
  },
];

const FAQ = [
  {
    q: "Колко предварителни знания трябват?",
    a: "Никакви технически. Ако можеш да използваш ChatGPT и Excel — стартираме оттам. Build-up е постепенен.",
  },
  {
    q: "Какво ако пропусна сесия?",
    a: "Сесиите се записват и са твои. Можем да преместим в рамките на седмицата. Гъвкав съм с графика.",
  },
  {
    q: "Какво след 4-те месеца?",
    a: "Завършваш с реален проект и умение да изграждаш още. Поддържам връзка — повечето менторирани остават приятели.",
  },
];

export default function MentorPage() {
  return (
    <main data-v2>
      {/* HERO */}
      <section className="v2-section vc-geroy vc-meko">
        <div className="v2-wrap vc-dva">
          <div>
            <span className="v2-eyebrow">Менторска програма · 1-на-1</span>
            <h1 className="pm-hero-h1">
              4 месеца до <span className="v2-grad">AI системи</span> в реалния ти живот.
            </h1>
            <p className="mt-5 text-[17px] font-bold text-[var(--pm-g)]">🧠 AI · автоматизация · CRM маркетинг</p>
            <p className="pm-hero-sub !mt-4">
              16 седмични 1-на-1 сесии. Аз и ти. Изграждаш{" "}
              <strong className="text-[var(--pm-ink)]">реални AI системи</strong> — за твоя бизнес или като нов
              твой бизнес. Без теория без приложение.
            </p>

            <div className="vc-butoni">
              <a href="#usloviya" className="pm-btn">
                💎 Виж условията <span aria-hidden>↓</span>
              </a>
              <a href="#modules" className="pm-btn-sec">
                📚 4 месеца · 16 сесии
              </a>
            </div>
            <Link href="/booking" className="pm-link mt-4">
              Запази безплатен разговор&nbsp;<span aria-hidden>→</span>
            </Link>
            <p className="vc-pod !mt-3">С Ивайло Петев · „ПроМаркетинг&quot; ЕООД</p>
          </div>

          {/* 22.12.2026 — стъпалата на уменията: маркетинг → реклами → имейли → CRM → AI агенти */}
          <Scena3D vid="ekspert" razmer="golyama" className="vc-scena" />
        </div>
      </section>

      {/* FOR WHO */}
      <section className="v2-section">
        <div className="v2-wrap">
          <Glava3D vid="klienti">
            <div className="v2-head">
              <span className="v2-eyebrow">За кого е програмата</span>
              <h2 className="v2-title-plain">
                Подходяща ли е <span className="v2-grad">за теб</span>?
              </h2>
            </div>
          </Glava3D>
          <div className="vc-r3">
            {FOR_WHO.map((f, i) => (
              <div key={i} className="v2-card vc-karta">
                <p className="vc-etiket !mt-0">0{i + 1}</p>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MODULES */}
      <section id="modules" className="v2-section vc-meko scroll-mt-20">
        <div className="v2-wrap">
          <Glava3D vid="obuchenie">
            <div className="v2-head">
              <span className="v2-eyebrow">Структура · 4 месеца</span>
              <h2 className="v2-title-plain">
                16 сесии. От нулата до <span className="v2-grad">работещ AI продукт</span>.
              </h2>
              <p className="v2-sub">
                Седмично по 60 минути в Google Meet. Между сесиите — Telegram канал за бързи въпроси и
                преглед на това, което изграждаш.
              </p>
            </div>
          </Glava3D>

          <div className="vc-r2">
            {MODULES.map((m, i) => (
              <div key={i} className="v2-card vc-karta">
                <p className="vc-etiket !mt-0">{m.n}</p>
                <h3 className="!text-[22px]">{m.title}</h3>
                <p>{m.body}</p>
                <ul className="vc-spisak">
                  {m.bullets.map((b, j) => (
                    <li key={j}>
                      <Check aria-hidden />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INCLUDED */}
      <section className="v2-section">
        <div className="v2-wrap">
          <Glava3D vid="podarak">
            <div className="v2-head">
              <span className="v2-eyebrow">Какво получаваш</span>
              <h2 className="v2-title-plain">
                Не само сесии. <span className="v2-grad">Цяла екосистема</span>.
              </h2>
            </div>
          </Glava3D>

          <ul className="vc-r2 !gap-3">
            {INCLUDED.map((item, i) => (
              <li key={i} className="v2-card flex items-start gap-3.5 !px-5 !py-4 text-[17px] leading-normal text-[var(--pm-ink)]">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pm-g)]" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* УСЛОВИЯ — без цена: сайтът не показва цени (04.10.2026).
          Условията се уговарят на безплатния разговор. */}
      <section id="usloviya" className="v2-section pm-tamno scroll-mt-20">
        <div className="v2-wrap">
          <Glava3D vid="sreshta" ton="noshtno">
            <div className="v2-head is-center">
              <span className="v2-eyebrow">Условия</span>
              <h2 className="v2-title-plain">
                <span className="v2-grad">4 месеца</span>, лично с мен.
              </h2>
            </div>
          </Glava3D>

          <div className="vc-r2 mx-auto max-w-[920px]">
            <div className="v2-card vc-karta justify-center text-center">
              <p className="!mt-0 !text-[clamp(40px,3vw+20px,60px)] !leading-none font-extrabold !text-[var(--v2-ink)] [font-family:var(--pm-display)]">
                16 сесии
              </p>
              <p className="!mt-4">1-на-1 · онлайн · за цялата <span className="whitespace-nowrap">4-месечна</span> програма</p>
            </div>
            <div className="v2-card vc-karta justify-center text-center">
              <p className="vc-etiket !mt-0">Как започваме</p>
              <h3 className="!text-[24px]">Безплатен <span className="whitespace-nowrap">60-мин</span> разговор</h3>
              <p>Ако усетим, че си пасваме — уговаряме условията и датата на старта.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="v2-section">
        <div className="v2-wrap">
          <Glava3D vid="vapros">
            <div className="v2-head">
              <span className="v2-eyebrow">Често задавани въпроси</span>
              <h2 className="v2-title-plain">
                Каквото <span className="v2-grad">хората питат</span>.
              </h2>
            </div>
          </Glava3D>

          <div className="grid gap-3">
            {FAQ.map((f, i) => (
              <details key={i} className="v2-card vc-vapros">
                <summary>
                  {f.q}
                  <span aria-hidden>+</span>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING CTA */}
      <section className="v2-section vc-meko">
        <div className="v2-wrap text-center">
          <Glava3D vid="obratno" className="is-krai">
            <span className="v2-eyebrow">Следваща стъпка</span>
            <h2 className="v2-title-plain">
              Безплатен <span className="whitespace-nowrap">60-мин</span> разговор. <br />
              <span className="v2-grad">Виж дали си пасваме.</span>
            </h2>
            <p className="v2-sub mx-auto mt-5">
              Запазваш разговор. Питаш каквото искаш. Ако усетим връзка — стартираме. Ако не — поне си
              тръгваш с ясни идеи накъде да гледаш.
            </p>

            <div className="vc-butoni justify-center">
              <Link href="/booking" className="pm-btn">
                📅 Запази разговор <span aria-hidden className="pm-strelka">→</span>
              </Link>
              <a href="mailto:emmgivailopetev38@gmail.com" className="pm-btn-sec">
                ✉️ Пиши директно
              </a>
            </div>

            <p className="vc-pod !mt-9">Ивайло Петев · ProMarketing ЕООД · Пловдив, България</p>
          </Glava3D>
        </div>
      </section>
    </main>
  );
}
