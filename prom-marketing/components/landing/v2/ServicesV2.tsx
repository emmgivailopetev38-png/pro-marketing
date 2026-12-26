import { Panel3D } from "@/components/scena3d/Glava3D";
import type { CSSProperties } from "react";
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
  LifeBuoy,
  ShieldCheck,
  Check,
  type LucideIcon,
} from "lucide-react";
import { KameriDemo, type KameriVideo } from "./KameriDemo";
import { Razgarni, RazgarniButon } from "./Razgarni";
import st from "./ServicesV2.module.css";
import { nb } from "@/lib/site/tipografia";
import { Scena3D, type Vid3D } from "@/components/scena3d/Scena3D";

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

/* 20.12.2026 — „по-малко за четене, повече за гледане": всяка карта е най-вече
   3D сцена (vid), която показва какво прави услугата; под нея заглавие и един
   кратък ред (kratko). Пълният текст (body) остава за екранните четци. */
type Service = { icon: LucideIcon; title: string; body: string; kratko: string; vid: Vid3D };

const SERVICES: Service[] = [
  {
    icon: Bot,
    title: "AI чат агенти",
    body: "Поддръжка, продажби и квалификация на запитванията по Messenger, Viber, Instagram и сайта, денонощно.",
    kratko: "Отговаря в Messenger, Viber, Instagram и сайта. Денонощно.",
    vid: "chat",
  },
  {
    icon: Mic,
    title: "Гласови AI агенти",
    body: "Входящи и изходящи обаждания на естествен български: потвърждения, заявки, проследяване.",
    kratko: "Вдига и звъни сам, на естествен български.",
    vid: "glas",
  },
  {
    icon: LayoutDashboard,
    title: "AI CRM",
    body: "Личен CRM с AI агент. Преглежда запитванията, праща оферти и следи договорите. Таблото е на твоя домейн.",
    kratko: "Запитвания, оферти и договори на едно табло.",
    vid: "crm",
  },
  {
    icon: Code2,
    title: "AI софтуер по поръчка",
    body: "AI инструменти за конкретен процес в бизнеса ти, от сметки и оферти до планиране и анализи.",
    kratko: "AI инструмент точно за твоя процес.",
    vid: "softuer",
  },
  {
    icon: Mail,
    title: "Имейл и SMS автоматизация",
    body: "Писма и съобщения, които тръгват сами и навреме, според това какво е направил клиентът.",
    kratko: "Писмата и съобщенията тръгват сами, навреме.",
    vid: "poshta",
  },
  {
    icon: ShieldCheck,
    title: "Киберсигурност",
    body: "Проверяваме за ключове и пароли, останали в кода, за остарял софтуер, слаб вход и липсващо резервно копие. Затваряме пропуските и ти пращаме отчет какво е намерено.",
    kratko: "Намираме пропуските в сайта и системата ти и ги затваряме.",
    vid: "zashtita",
  },
  {
    icon: LifeBuoy,
    title: "Поддръжка с киберсигурност",
    body: "Месечен абонамент след изработката на системата. Излезе ли по-добър AI модел, минаваме на него. Следим процесите да работят, поправяме бъгове и оправяме това, което бави системата. Пакетът киберсигурност е вътре. Всеки месец получаваш отчет.",
    kratko: "Системата ти е обновена и под грижа, с отчет всеки месец.",
    vid: "poddrazhka",
  },
  {
    icon: Database,
    title: "CRM интеграции",
    body: "Свързваме Salesforce, HubSpot, Pipedrive и Bitrix със системите ти и записите се попълват сами.",
    kratko: "Системите ти са свързани и записите се попълват сами.",
    vid: "integracii",
  },
  {
    icon: Filter,
    title: "Квалификация на запитванията",
    body: "AI оценява и подрежда контактите, за да звъниш първо на най-горещите.",
    kratko: "Звъниш първо на най-горещите.",
    vid: "filtar",
  },
  {
    icon: Sparkles,
    title: "Генериране на съдържание",
    body: "Постове, статии и описания на продукти, написани с твоя глас.",
    kratko: "Постове и статии с твоя глас.",
    vid: "sadarjanie",
  },
  {
    icon: Megaphone,
    title: "Маркетинг",
    body: "Meta и Google реклами, фунии за продажби и месечен отчет за това колко клиенти дойдоха.",
    kratko: "Реклами, фунии и отчет колко клиенти дойдоха.",
    vid: "marketing",
  },
  {
    icon: Globe,
    title: "Изработка на уебсайт",
    body: "Бърз сайт с вградени форми и CRM, в който всяко запитване отива при теб.",
    kratko: "Всяко запитване от сайта отива при теб.",
    vid: "sait",
  },
];

/* Демо клиповете на услугата с камерите (20.12.2026): стоков кадър от магазин
   (Pexels) + нашият AI анализ върху него, без звук. Празен масив → блокът изчезва
   (без празно място). На телефон касата е вертикална, на компютър 16:9. */
const KAMERI_DEMO: KameriVideo[] = [
  {
    src: "/videa/ai-kameri-opashka.mp4",
    poster: "/videa/ai-kameri-opashka.jpg",
    format: "16x9",
    opisanie: "Демо: AI вижда опашка на касата и праща известие „Отвори втора каса“",
    len: "0:12",
  },
  {
    src: "/videa/ai-kameri-kasa.mp4",
    poster: "/videa/ai-kameri-kasa.jpg",
    format: "16x9",
    opisanie: "Демо: AI следи касата",
    len: "0:10",
    vidimo: "kompyutar",
  },
  {
    src: "/videa/ai-kameri-kasa-9x16.mp4",
    poster: "/videa/ai-kameri-kasa-9x16.jpg",
    format: "9x16",
    opisanie: "Демо: AI следи касата",
    len: "0:10",
    vidimo: "telefon",
  },
];

/* 24.12.2026 — на телефон (под 640 px) секцията е свита: виждат се първите неща, останалите
   се отварят с бутон (Razgarni.tsx + ServicesV2.module.css). Всичко е в HTML-а. */
const KAMERI_VIDIMI = 2;
const USLUGI_VIDIMI = 4;
const skrito = (i: number, vidimi: number) =>
  i < vidimi ? {} : { "data-skrito": "", style: { "--red": i - vidimi } as CSSProperties };

const KAMERI = [
  "Сверява касата с видеото: сторно, анулирани бележки, отстъпки и отворено чекмедже без продажба.",
  "Хваща подозрително поведение и възможни кражби в залата.",
  "Казва ти, когато на касата се събира опашка или рафт остане празен.",
  "Клипът от момента идва на телефона ти, във Viber или Telegram.",
  "Вечерта получаваш кратък отчет за деня.",
];

export function ServicesV2({ kameriKlipove = KAMERI_DEMO }: { kameriKlipove?: KameriVideo[] } = {}) {
  return (
    <section id="services" className="v2-section">
      <div className="v2-wrap">
        <div className="pm-usl-glava">
          <div className="v2-head">
            <span className="v2-eyebrow">Услуги</span>
            <h2 className="v2-title" lang="bg">
              {nb("Какво поема AI във фирмата ти")}
            </h2>
            <p className="v2-sub">
              От готови чат агенти до <strong className="font-semibold text-[var(--pm-ink)]">собствен AI CRM</strong> и
              софтуер по поръчка. Правим точно това, което трябва на бизнеса ти.
            </p>
          </div>

          {/* 20.12.2026 — целият път в 3D: запитване → AI агент → CRM → записана среща */}
          <Scena3D vid="protses" razmer="lenta" className="pm-usl-protses" />
        </div>

        {/* Новата услуга: AI за камерите и касата */}
        <Razgarni kato="article" id="kameri" className="pm-nova scroll-mt-24" aria-labelledby="kameri-title">
          <div>
            <span className="pm-pill">Ново · за магазини</span>
            <h3 id="kameri-title">
              {nb("AI, който гледа камерите и касата в магазина")}
            </h3>
            <p className="mt-4">
              {nb("Записите от камерите се трупат и никой не ги гледа, а касата показва само какво е маркирано. Свързваме изкуствен интелект към двете и той следи вместо теб.")}
            </p>
            <p className="pm-nova-note mt-4">
              Настройваме системата съобразно правилата за видеонаблюдение и лични данни (GDPR).
            </p>
            <Panel3D vid="kameri" ton="noshtno" className={`mt-6 ${st.samoPk}`} />
          </div>
          <div>
            <ul id="kameri-spisak">
              {KAMERI.map((t, i) => (
                <li key={t} className={i < KAMERI_VIDIMI ? undefined : st.skrito} {...skrito(i, KAMERI_VIDIMI)}>
                  <Check aria-hidden className="h-5 w-5" />
                  <span>{nb(t)}</span>
                </li>
              ))}
            </ul>
            <RazgarniButon
              ton="tamno"
              pokazhi="Виж всичко"
              skriy="Покажи по-малко"
              oshte={KAMERI.length - KAMERI_VIDIMI}
              upravlyava="kameri-spisak"
            />
          </div>
          {kameriKlipove.length > 0 && (
            <div className={st.demo} style={{ gridColumn: "1 / -1" }}>
              <KameriDemo klipove={kameriKlipove} />
            </div>
          )}
        </Razgarni>

        <Razgarni>
          <div className="pm-usl-grid" id="uslugi-spisak">
            {SERVICES.map((s, i) => {
              const Icon = s.icon;
              return (
                <article
                  key={s.title}
                  id={`usluga-${s.vid}`}
                  className={`pm-usl pm-usl-3d scroll-mt-24 ${i < USLUGI_VIDIMI ? "" : st.skrito}`}
                  data-zh-tilt="4"
                  {...skrito(i, USLUGI_VIDIMI)}
                >
                  <span aria-hidden className="pm-zh-blyasak" />
                  <Scena3D vid={s.vid} razmer="karta" className="pm-usl-scena" />
                  <div className="pm-usl-red">
                    <span aria-hidden className="pm-usl-ikona">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3>{nb(s.title)}</h3>
                  </div>
                  <p aria-hidden>{nb(s.kratko)}</p>
                  <p className="sr-only">{s.body}</p>
                </article>
              );
            })}
          </div>
          <RazgarniButon
            pokazhi="Покажи всички услуги"
            skriy="Покажи по-малко услуги"
            oshte={SERVICES.length - USLUGI_VIDIMI}
            upravlyava="uslugi-spisak"
          />
        </Razgarni>
      </div>
    </section>
  );
}
