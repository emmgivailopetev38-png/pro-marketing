import { Glava3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";
import Image from "next/image";
import { Mail, Phone } from "lucide-react";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import { publicCloserSlots } from "@/lib/team/public-booking";
import { ConversionSeoBlock } from "@/components/seo/ConversionSeoBlock";
import { SAIT_TEL_HREF, SAIT_TEL_INTL } from "@/lib/site/kontakt";

/**
 * /booking (04.12.2026, Ивайло): „на сайта да пише, че консултацията е с мен,
 * а реално календарът да препраща 50/50 към Тео и към Георги — там нататък те
 * хващат клиента“.
 *
 * Един календар без имена на консултанти: общите свободни часове на всички
 * клоузъри с график в CRM-а (Георги + Теодор, по 60 мин). При записа системата
 * избира наслуки от свободните в този час → при двама свободни е 50/50, а ако е
 * свободен само единият, отива при него. Картонът, срещата и Meet линкът са на
 * клоузъра (bookWithCloser), поканата до човека е „Среща с ProMarketing ·
 * Ивайло Петев“. Cal.com (konsultacia-georgi, consultation) вече не е тук.
 * Часовете са живи, затова страницата не се кешира.
 *
 * 15.12.2026 (Теодор: „да не подведем някой клиент“; Ивайло: „ще го променим с екипа“):
 * страницата казва истината. Консултацията е с консултант от екипа на Ивайло Петев,
 * системата после я строят Ивайло и екипът.
 */
export const dynamic = "force-dynamic";
const IVAILO = "Ивайло Петев";
/** Как се казва консултацията навсякъде на страницата: шапката, формата, потвърждението. */
const HOST = "консултант от екипа на Ивайло Петев";

export const metadata: Metadata = {
  alternates: { canonical: "/booking" },
  title: "Консултация с екипа на Ивайло Петев",
  description:
    "Запази 60-минутна консултация с консултант от екипа на Ивайло Петев. Обсъждаме процесите ви и какво AI автоматизация може да направи за бизнеса ви.",
};

export default async function BookingPage() {
  // Грешка тук никога не чупи страницата — календарът показва „пиши ни“ и долу стоят имейлът и телефонът.
  const closers = (await publicCloserSlots(undefined, { all: true }).catch(() => [])).filter((c) => c.slots.length > 0);
  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light />
      <main data-v2>
        <section className="v2-section vc-geroy vc-meko">
          <div className="v2-wrap">
            <Glava3D vid="sreshta" className="is-geroy is-samo-pk">
              <span className="v2-eyebrow">Резервация</span>
              <h1 className="pm-hero-h1 max-w-[19ch] md:max-w-[24ch]">
                Запази <span className="v2-grad">60 мин</span> консултация с екипа на Ивайло
              </h1>
              <p className="pm-hero-sub max-w-3xl">
                Без презентации. Без обещания на калпак. Обсъждаме процесите ви, болезнените места и
                конкретно какво AI автоматизация може да направи за вашия бизнес. Излизаш с план.
              </p>
            </Glava3D>

            <div className="vc-kal mt-9">
              <div className="v2-card flex flex-col overflow-hidden !p-0">
                {/* Кой е насреща — като шапката на събитие в Cal.com. */}
                <div className="vc-kal-shapka">
                  <Image
                    src="/images/ivailo/IMG_7318.jpeg"
                    alt={IVAILO}
                    width={128}
                    height={128}
                    className="h-16 w-16 shrink-0 rounded-full border-2 border-[var(--pm-line)] object-cover object-top"
                  />
                  <div className="min-w-0">
                    <p className="text-[19px] font-extrabold leading-tight text-[var(--pm-ink)]">Консултация с екипа на {IVAILO}</p>
                    <p className="mt-1.5 text-[16px] leading-snug text-[var(--pm-mut)]">60 минути · онлайн (Google Meet) · безплатно</p>
                  </div>
                </div>
                <RazgovorPicker
                  closers={closers}
                  host={HOST}
                  ti
                  svetla
                  prazno={
                    <div className="vc-butoni !mt-7 justify-center">
                      <a href={SAIT_TEL_HREF} className="pm-btn">
                        <Phone className="h-5 w-5" aria-hidden /> {SAIT_TEL_INTL}
                      </a>
                      <a href="mailto:emmgivailopetev38@gmail.com" className="pm-btn-sec">
                        <Mail className="h-5 w-5" aria-hidden /> Пиши ни
                      </a>
                    </div>
                  }
                />
              </div>

              <aside className="vc-stranich" aria-label="За консултацията">
                <Card title="60 минути" body="Достатъчно за дълбок разговор, не за повърхностно представяне." />
                <Card title="Без презентация" body="Не сме тук да продаваме. Тук сме да разберем дали ще си помогнем." />
                <Card title="Конкретен план" body="След разговора получаваш писмен план — какво, кога, на каква стойност." />
                <div className="v2-card vc-karta">
                  <p className="vc-etiket">Не намираш подходящ час?</p>
                  <p className="!mt-0">
                    Пиши на{" "}
                    <a href="mailto:emmgivailopetev38@gmail.com" className="vc-vrazka [overflow-wrap:anywhere]">
                      emmgivailopetev38@gmail.com
                    </a>{" "}
                    или се обади на{" "}
                    <a href={SAIT_TEL_HREF} className="vc-vrazka whitespace-nowrap">
                      {SAIT_TEL_INTL}
                    </a>
                    .
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </main>
      <ConversionSeoBlock
        path="/booking"
        scena="spisak"
        crumb="Резервация"
        schemaName="Консултация с екипа на Ивайло Петев за AI автоматизация (60 минути)"
        schemaDescription="Безплатна 60-минутна консултация: минаваме през процесите на бизнеса и излиза списък кои си струва да се автоматизират първи."
        h2="Какво се случва в тези 60 минути"
        intro="Разговорът не е представяне на услуги. Той е разбор на твоите процеси — какво се повтаря всяка седмица, колко часа изяжда и кое от него може да върви само. Излизаш със списък, подреден по това колко време връща всяко нещо, и този списък остава при теб независимо дали ще работим заедно."
        steps={[
          { name: "Първите 10 минути — какво прави бизнесът", text: "Какво продаваш, откъде идват клиентите и колко запитвания влизат месечно. Кратко, за да има контекст." },
          { name: "Следващите 30 — къде изтича времето", text: "Тук е същинската работа. Изваждаме процесите, които се повтарят: отговаряне, оферти, вписване, проследяване, документи. Всеки с приблизителен брой часове." },
          { name: "Следващите 10 — кое си струва", text: "Подреждаме списъка по печалба, не по това кое е най-лесно за правене. Обикновено първите две неща изненадват." },
          { name: "Последните 10 — има ли смисъл", text: "Казваме честно кое си струва да се автоматизира и кое не. Ако отговорът е „още не“, ще го чуеш — това пести пари и на двете страни." },
        ]}
        faq={[
          { q: "Разговорът наистина ли е безплатен?", a: "Да, и няма условие. Един час е достатъчен, за да си направим представа един за друг. Ако след него решиш да работиш сам или с друг, списъкът с процесите пак остава при теб." },
          { q: "Как да се подготвя?", a: "Помисли за три неща, които правиш всяка седмица и които те дразнят. Ако имаш приблизителен брой запитвания месечно и колко от тях стават клиенти — още по-добре. Нищо друго не е нужно." },
          { q: "Ще ми продавате ли на разговора?", a: "Ще ти кажем какво бихме направили и колко приблизително струва, ако попиташ. Оферта се праща след разговора, писмено, за да я гледаш спокойно." },
          { q: "Кой ще е насреща?", a: "Консултант от екипа на Ивайло Петев. Той минава с теб през процесите и подготвя плана. Системата после я строят Ивайло и екипът." },
          { q: "На живо ли е или по видео?", a: "По видео, освен ако не си в Пловдив или региона — тогава можем и на живо." },
        ]}
      />
      <FooterV2 light />
    </div>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="v2-card vc-karta">
      <h3>{title}</h3>
      <p className="!mt-2">{body}</p>
    </div>
  );
}
