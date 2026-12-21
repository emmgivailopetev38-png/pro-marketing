import type { Metadata } from "next";
import Image from "next/image";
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
    <>
    <main className="relative min-h-screen overflow-hidden bg-[#030308] text-[#f5f7ff]">
      {/* Subtle grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(6, 182, 212, 1) 1px, transparent 1px), linear-gradient(90deg, rgba(6, 182, 212, 1) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 15% 20%, rgba(6, 182, 212, 0.10) 0%, transparent 50%), radial-gradient(ellipse at 85% 80%, rgba(124, 58, 237, 0.08) 0%, transparent 45%)",
        }}
      />

      <div className="relative mx-auto max-w-5xl px-6 py-20 md:px-12 md:py-28">
        <div className="mb-12 text-center">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.4em] text-cyan-300">
            Резервация
          </p>
          <h1 className="font-display text-[clamp(36px,7vw,72px)] font-extrabold leading-[0.95]">
            Запази <span className="text-cyan-300">60 мин</span> консултация с екипа на Ивайло
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#a5b0c8] md:text-lg">
            Без презентации. Без обещания на калпак. Обсъждаме процесите ви, болезнените места и
            конкретно какво AI автоматизация може да направи за вашия бизнес. Излизаш с план.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-500/15 bg-[#0a0a1f]/60 p-2 md:p-4">
          {/* Кой е насреща — като шапката на събитие в Cal.com. */}
          <div className="flex items-center gap-4 border-b border-cyan-500/10 px-3 pb-4 pt-3 md:px-6">
            <Image
              src="/images/ivailo/IMG_7318.jpeg"
              alt={IVAILO}
              width={112}
              height={112}
              className="h-14 w-14 shrink-0 rounded-full border-2 border-cyan-300/60 object-cover object-top"
            />
            <div className="text-left">
              <p className="font-display text-lg font-bold leading-tight text-[#f5f7ff]">Консултация с екипа на {IVAILO}</p>
              <p className="mt-1 text-sm text-[#a5b0c8]">60 минути · онлайн (Google Meet) · безплатно</p>
            </div>
          </div>
          <RazgovorPicker closers={closers} host={HOST} ti />
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          <Card title="60 минути" body="Достатъчно за дълбок разговор, не за повърхностно представяне." />
          <Card title="Без презентации" body="Не сме тук да продаваме. Тук сме да разберем дали ще си помогнем." />
          <Card title="Конкретен план" body="След разговора получаваш писмен план — какво, кога, на каква стойност." />
        </div>

        <div className="mt-16 border-t border-cyan-500/10 pt-10 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#5a6480]">
            Не намираш подходящ час?
          </p>
          <p className="mt-3 text-sm text-[#a5b0c8]">
            Пиши на{" "}
            <a
              href="mailto:emmgivailopetev38@gmail.com"
              className="text-cyan-300 hover:underline"
            >
              emmgivailopetev38@gmail.com
            </a>{" "}
            или се обади на{" "}
            <a href={SAIT_TEL_HREF} className="text-cyan-300 hover:underline">
              {SAIT_TEL_INTL}
            </a>
            .
          </p>
        </div>
      </div>
    </main>
      <ConversionSeoBlock
        path="/booking"
        crumb="Резервация"
        schemaName="Консултация с екипа на Ивайло Петев за AI автоматизация (60 минути)"
        schemaDescription="Безплатна 60-минутна консултация: минаваме през процесите на бизнеса и излиза списък кои си струва да се автоматизират първи."
        h2="Какво се случва в тези 60 минути"
        intro="Разговорът не е представяне на услуги. Той е разбор на твоите процеси — какво се повтаря всяка седмица, колко часа изяжда и кое от него може да върви само. Излизаш със списък, подреден по това колко време връща всяко нещо, и този списък остава при теб независимо дали ще работим заедно."
        steps={[
          { name: "Първите 5 минути — какво прави бизнесът", text: "Какво продаваш, откъде идват клиентите и колко запитвания влизат месечно. Кратко, за да има контекст." },
          { name: "Следващите 15 — къде изтича времето", text: "Тук е същинската работа. Изваждаме процесите, които се повтарят: отговаряне, оферти, вписване, проследяване, документи. Всеки с приблизителен брой часове." },
          { name: "Следващите 5 — кое си струва", text: "Подреждаме списъка по печалба, не по това кое е най-лесно за правене. Обикновено първите две неща изненадват." },
          { name: "Последните 5 — има ли смисъл", text: "Казваме честно кое си струва да се автоматизира и кое не. Ако отговорът е „още не“, ще го чуеш — това пести пари и на двете страни." },
        ]}
        faq={[
          { q: "Разговорът наистина ли е безплатен?", a: "Да, и няма условие. Половин час е достатъчен, за да си направим представа един за друг. Ако след него решиш да работиш сам или с друг, списъкът с процесите пак остава при теб." },
          { q: "Как да се подготвя?", a: "Помисли за три неща, които правиш всяка седмица и които те дразнят. Ако имаш приблизителен брой запитвания месечно и колко от тях стават клиенти — още по-добре. Нищо друго не е нужно." },
          { q: "Ще ми продавате ли на разговора?", a: "Ще ти кажем какво бихме направили и колко приблизително струва, ако попиташ. Оферта се праща след разговора, писмено, за да я гледаш спокойно." },
          { q: "Кой ще е насреща?", a: "Консултант от екипа на Ивайло Петев. Той минава с теб през процесите и подготвя плана. Системата после я строят Ивайло и екипът." },
          { q: "На живо ли е или по видео?", a: "По видео, освен ако не си в Пловдив или региона — тогава можем и на живо." },
        ]}
      />
    </>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-cyan-500/10 bg-[#0a0a1f]/40 p-6">
      <h3 className="mb-2 font-display text-lg font-bold text-[#f5f7ff]">{title}</h3>
      <p className="text-sm leading-relaxed text-[#a5b0c8]">{body}</p>
    </div>
  );
}
