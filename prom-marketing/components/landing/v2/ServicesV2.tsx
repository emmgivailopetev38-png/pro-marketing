import {
  Bot,
  Mail,
  Database,
  Mic,
  Filter,
  Sparkles,
  LayoutDashboard,
  Code2,
  Megaphone,
  Globe,
  Check,
  type LucideIcon,
} from "lucide-react";
import { KameriDemo, type KameriVideo } from "./KameriDemo";

/* =====================================================================
   ServicesV2 — услугите на началната страница.

   20.12.2026 — редизайн в гамата на ivailopetev.com (app/v2/zeleno.css):
   светли карти с тънка рамка, без неон и без анимирани ядра. Новата
   услуга (AI за камерите и касата в магазина) стои първа, в тъмнозелен
   блок. Списъкът за структурираните данни е в lib/seo/home-content.ts
   (HOME_SERVICES) — пази двете места в синхрон.

   ⛔ Текстът за камерите: без числа, клиенти, проценти и „гарантирано“;
   законността не се обещава (казваме само, че настройваме системата по
   правилата за видеонаблюдение и лични данни).
   ===================================================================== */

type Service = { icon: LucideIcon; title: string; body: string };

const SERVICES: Service[] = [
  {
    icon: Bot,
    title: "AI чат агенти",
    body: "Поддръжка, продажби и квалификация на запитванията по Messenger, Viber, Instagram и сайта, денонощно.",
  },
  {
    icon: Mic,
    title: "Гласови AI агенти",
    body: "Входящи и изходящи обаждания на естествен български: потвърждения, заявки, проследяване.",
  },
  {
    icon: LayoutDashboard,
    title: "AI CRM",
    body: "Личен CRM с AI агент. Преглежда запитванията, праща оферти и следи договорите. Таблото е на твоя домейн.",
  },
  {
    icon: Code2,
    title: "AI софтуер по поръчка",
    body: "AI инструменти за конкретен процес в бизнеса ти, от сметки и оферти до планиране и анализи.",
  },
  {
    icon: Mail,
    title: "Имейл и SMS автоматизация",
    body: "Писма и съобщения, които тръгват сами и навреме, според това какво е направил клиентът.",
  },
  {
    icon: Database,
    title: "CRM интеграции",
    body: "Свързваме Salesforce, HubSpot, Pipedrive и Bitrix със системите ти и записите се попълват сами.",
  },
  {
    icon: Filter,
    title: "Квалификация на запитванията",
    body: "AI оценява и подрежда контактите, за да звъниш първо на най-горещите.",
  },
  {
    icon: Sparkles,
    title: "Генериране на съдържание",
    body: "Постове, статии и описания на продукти, написани с твоя глас.",
  },
  {
    icon: Megaphone,
    title: "Маркетинг",
    body: "Meta и Google реклами, фунии за продажби и месечен отчет за това колко клиенти дойдоха.",
  },
  {
    icon: Globe,
    title: "Изработка на уебсайт",
    body: "Бърз сайт с вградени форми и CRM, в който всяко запитване отива при теб.",
  },
];

/* Демо видеото на услугата с камерите. Докато е null, блокът не се показва
   (без празно място и без заместител). Когато нашият клип е готов, сложи го в
   public/videa/ и попълни, напр.:
   { src: "/videa/kameri-demo.mp4", poster: "/videa/kameri-demo.jpg", format: "16x9",
     opisanie: "Демо: AI сверява касата с камерата", len: "0:40" } */
const KAMERI_DEMO: KameriVideo | null = null;

const KAMERI = [
  "Сверява касата с видеото: сторно, анулирани бележки, отстъпки и отворено чекмедже без продажба.",
  "Хваща подозрително поведение и възможни кражби в залата.",
  "Казва ти, когато на касата се събира опашка или рафт остане празен.",
  "Клипът от момента идва на телефона ти, във Viber или Telegram.",
  "Вечерта получаваш кратък отчет за деня.",
];

export function ServicesV2({ kameriVideo = KAMERI_DEMO }: { kameriVideo?: KameriVideo | null } = {}) {
  return (
    <section id="services" className="v2-section">
      <div className="v2-wrap">
        <div className="v2-head">
          <span className="v2-eyebrow">Услуги</span>
          <h2 className="v2-title" lang="bg">
            Какво поема AI във фирмата ти
          </h2>
          <p className="v2-sub">
            От готови чат агенти до <strong className="font-semibold text-[var(--pm-ink)]">собствен AI CRM</strong> и
            софтуер по поръчка. Правим точно това, което трябва на бизнеса ти.
          </p>
        </div>

        {/* Новата услуга: AI за камерите и касата */}
        <article id="kameri" className="pm-nova scroll-mt-24" aria-labelledby="kameri-title">
          <div>
            <span className="pm-pill">Ново · за магазини</span>
            <h3 id="kameri-title">
              AI, който гледа камерите и касата в магазина
            </h3>
            <p className="mt-4">
              Записите от камерите се трупат и никой не ги гледа, а касата показва само какво е маркирано. Свързваме
              изкуствен интелект към двете и той следи вместо теб.
            </p>
            <p className="pm-nova-note mt-4">
              Настройваме системата съобразно правилата за видеонаблюдение и лични данни (GDPR).
            </p>
          </div>
          <div className="grid gap-6">
            <ul>
              {KAMERI.map((t) => (
                <li key={t}>
                  <Check aria-hidden className="h-5 w-5" strokeWidth={3} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            {kameriVideo && <KameriDemo v={kameriVideo} />}
          </div>
        </article>

        <div className="pm-usl-grid">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <article key={s.title} className="pm-usl">
                <span aria-hidden className="pm-usl-ikona">
                  <Icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
