/* /otzivi — „Истински хора · истински резултати“ (11.12.2026).

   Страницата, към която водят видео картите в автоматичните писма
   (`otziviLink` + `videoCard` в lib/email/sequence-layout.ts): кадър с ▶ в
   писмото → тук, на котвата на видеото (#stroitel, #ivo, #neli, #kati).

   Две секции: 🏢 за фирми и 🎓 за хора. `?za=programa` (писмата за
   програмата) слага 🎓 отгоре. Нели е и в двете; котвата `neli` е на
   картата в горната секция, за да не скача страницата надолу.

   `?k=<8 знака>` = личният линк от писмото → „👀 Гледа отзивите“ в картона
   (DemoViewTracker → /api/tracking/demo-view, като демото).
   `?v=` (ключът на писмото) се подава към /booking и /konsultacia, за да се
   види кое писмо доведе часа. Без `v` бутоните слагат `v=otzivi`.

   ⛔ Само истински думи и числа от
   „Маркетинг/Имейл маркетинг/otzivi-i-istorii-za-imeili-2026-12-11.md“.
   Строителят: без име, град и фирма, само замъгленото видео (проверено кадър
   по кадър). Клиентът с хранителния магазин НЕ е тук (няма „да“ за отзив).
   🎓: никакви обещания за доход. Миниатюрите за писмата: public/otzivi/email/. */

import "../v2/v2-design.css";
import type { Metadata } from "next";
import Link from "next/link";
import { DemoViewTracker } from "@/components/tracking/DemoViewTracker";

const TITLE = "Видео отзиви · истински хора, истински резултати";
const DESCRIPTION =
  "Видео отзиви от клиенти на ProMarketing: строител, кредитен консултант, основател на B2B платформа и терапевт, която прави видеата си с AI. С техните думи и числа.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/otzivi" },
  robots: { index: true, follow: true },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/otzivi",
    type: "website",
    images: [{ url: "/otzivi/email/ivo.jpg", width: 1040, height: 585 }],
  },
};

type Karta = {
  /** котвата и името на миниатюрата в public/otzivi/email/ */
  id: string;
  video: string;
  poster: string;
  /** продължителност, за етикета */
  len: string;
  who: string;
  role: string;
  /** дословно */
  quote: string;
  /** откъде е цитатът, ако не е в самото видео на картата */
  cite?: string;
  rezultat: string;
  napravihme?: string;
};

const STROITEL: Karta = {
  id: "stroitel",
  video: "/otzivi/video/stroitel.mp4",
  poster: "/otzivi/video/stroitel.jpg",
  len: "1:15",
  who: "Клиент от строителството",
  role: "строи еднофамилни къщи · лицето е скрито по негово желание",
  quote: "За месец имам 50–60 запитвания. Допреди това получавах 3–4 на месец.",
  rezultat: "От 3–4 на 50–60 запитвания на месец, по неговите думи.",
  napravihme: "Видеа и реклами с AI за месец напред. За 6 седмици (22.09–03.11) одобри 107 видеа и реклами (по CRM).",
};

const IVO: Karta = {
  id: "ivo",
  video: "/otzivi/video/ivo.mp4",
  poster: "/otzivi/video/ivo.jpg",
  len: "1:21",
  who: "Иво",
  role: "кредитен консултант, Плевен",
  quote: "В момента времето е сведено до под две минути.",
  rezultat: "Договор с клиент за под 2 минути, по неговите думи.",
  napravihme: "AI система (CRM) за заявките, документите и договорите. В нея работят 8 автоматизации: 539 изпълнения от 26.10 до 04.12 (по базата му).",
};

const NELI_FIRMI: Karta = {
  id: "neli",
  video: "/otzivi/video/neli.mp4",
  poster: "/otzivi/video/neli.jpg",
  len: "1:25",
  who: "Нели",
  role: "основател на B2B платформа",
  quote: "Определено много по-бързо стават нещата.",
  rezultat: "Много по-бързо, по нейните думи. Колко часа спестява, не сме мерили.",
  napravihme: "AI асистент за търсенето на специалисти, имейлите и статиите. Беше готов за 3–4 работни дни.",
};

const KATI: Karta = {
  id: "kati",
  video: "/otzivi/video/kati.mp4",
  poster: "/otzivi/video/kati.jpg",
  len: "1:45",
  who: "Кати",
  role: "терапевт и психолог, Пловдив · менторска програма",
  quote: "Направих някакви 300 хиляди гледания близо… на един клип във Фейсбук!",
  rezultat: "278 000 гледания на един клип във Facebook (по скрийншота ѝ от 19.11). Клипът е направен с AI, без платена реклама.",
  napravihme: "Менторска програма. Сама прави видеата и профилите си с AI, а ние я водим.",
};

const NELI_HORA: Karta = {
  id: "neli",
  video: "/ivailo/viber/0412-v-otziv-neli.mp4",
  poster: "/otzivi/video/30s/neli.jpg",
  len: "0:23",
  who: "Нели",
  role: "основател на B2B платформа",
  quote: "Обясняваш го дори за лаици като мен.",
  cite: "от пълния запис на срещата, 25.11",
  rezultat: "AI асистентът ѝ беше готов за 3–4 работни дни. „Определено много по-бързо стават нещата“, казва тя във видеото.",
};

type Sekcia = {
  key: "firmi" | "hora";
  eyebrow: string;
  title: string;
  sub: string;
  karti: Karta[];
  cta: { label: string; href: string; note: string };
};

/** Ключът на писмото за записа (`raw_payload.v` / `v` в лийда): само безопасни знаци. */
function chistV(raw: string | string[] | undefined): string {
  const v = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  return /^[\w.:-]{1,64}$/.test(v) ? v : "otzivi";
}

export default async function OtziviPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const q = await searchParams;
  const programa = (Array.isArray(q.za) ? q.za[0] : q.za) === "programa";
  const v = encodeURIComponent(chistV(q.v));

  const firmi: Sekcia = {
    key: "firmi",
    eyebrow: "🏢 За фирми",
    title: "Собственици на бизнес за работата с нас",
    sub: "AI автоматизации, CRM, видеа и реклами. Числата в отзивите са по думите на клиентите. Където сме мерили ние, пише го отделно.",
    karti: [STROITEL, IVO, { ...NELI_FIRMI, id: programa ? "neli-firmi" : "neli" }],
    cta: {
      label: "Избери си час · 45 минути",
      href: `/booking?v=${v}`,
      note: "Безплатен разговор за процесите във фирмата ти и какво от тях може да поеме AI.",
    },
  };
  const hora: Sekcia = {
    key: "hora",
    eyebrow: "🎓 За хора",
    title: "Хора без технически опит, които вече работят с AI",
    sub: "Менторската програма и обученията. Виждаш какво правят с AI и какво казват за работата с Ивайло. Доход не обещаваме на никого.",
    karti: [KATI, { ...NELI_HORA, id: programa ? "neli" : "neli-hora" }],
    cta: {
      label: "Избери си час за разговор",
      href: `/konsultacia?v=${v}`,
      note: "Оставяш име и телефон, екипът ти се обажда и уговаряте час за разговора.",
    },
  };
  const sekcii = programa ? [hora, firmi] : [firmi, hora];

  return (
    <div data-v2 className="v2-scope" style={{ background: "var(--v2-void)", minHeight: "100vh" }}>
      <DemoViewTracker />
      <header className="v2-wrap flex items-center justify-between gap-4 pt-6">
        <Link href="/" className="text-[15px] font-bold tracking-tight" style={{ color: "var(--v2-ink)" }}>
          ProMarketing <span style={{ color: "var(--v2-faint)", fontWeight: 500 }}>· Ивайло Петев</span>
        </Link>
        <a href="tel:+359877399963" className="v2-mono text-[13px]" style={{ color: "var(--v2-muted)" }}>
          +359 877 399 963
        </a>
      </header>

      <main>
        <section className="v2-section" style={{ paddingBlock: "clamp(32px, 6vw, 64px) clamp(8px, 2vw, 16px)" }}>
          <div className="v2-wrap">
            <p className="v2-eyebrow">📍 Реални кадри</p>
            <h1 className="v2-title mt-3" style={{ fontSize: "clamp(2rem, 6vw, 3.6rem)", lineHeight: 1.05 }}>
              Истински хора · истински резултати
            </h1>
            <p className="max-w-[60ch] text-[16px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>
              Клиентите ни разказват на видео какво се промени. Натисни ▶ и ги чуй сам, със звука.
            </p>
            <nav className="mt-6 flex flex-wrap gap-2" aria-label="Секции">
              {sekcii.map((s) => (
                <a key={s.key} href={`#za-${s.key}`} className="v2-btn" style={{ minHeight: 0, padding: "9px 16px", fontSize: 14 }}>
                  {s.eyebrow}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {sekcii.map((s) => (
          <section key={s.key} id={`za-${s.key}`} className="v2-section" style={{ paddingBlock: "clamp(32px, 5vw, 64px)", scrollMarginTop: 16 }}>
            <div className="v2-wrap">
              <div className="v2-head" style={{ marginBottom: "clamp(20px, 3vw, 32px)" }}>
                <p className="v2-eyebrow">{s.eyebrow}</p>
                <h2 className="v2-title-plain" style={{ fontSize: "clamp(1.6rem, 4vw, 2.6rem)" }}>{s.title}</h2>
                <p className="max-w-[62ch] text-[15px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{s.sub}</p>
              </div>

              <div className="flex flex-col gap-6">
                {s.karti.map((k) => (
                  <OtzivKarta key={k.id} k={k} />
                ))}
              </div>

              <div className="mt-8 flex flex-col items-start gap-3">
                <Link href={s.cta.href} className="v2-btn v2-btn-primary is-lg">
                  {s.cta.label} <span className="v2-arrow">→</span>
                </Link>
                <p className="max-w-[56ch] text-[14px] leading-relaxed" style={{ color: "var(--v2-muted)" }}>{s.cta.note}</p>
              </div>
            </div>
          </section>
        ))}
      </main>

      <footer className="v2-wrap pb-10 pt-6">
        <p className="v2-mono border-t pt-6 text-[13px]" style={{ borderColor: "var(--v2-line)", color: "var(--v2-faint)" }}>
          🌐{" "}
          <a href="https://petevai.com" style={{ color: "var(--v2-muted)" }}>
            petevai.com
          </a>{" "}
          ·{" "}
          <Link href="/" style={{ color: "var(--v2-muted)" }}>
            promarketing.pw
          </Link>
        </p>
      </footer>
    </div>
  );
}

function OtzivKarta({ k }: { k: Karta }) {
  return (
    <article
      id={k.id}
      className="v2-card grid gap-5 md:grid-cols-[300px_1fr] md:gap-8"
      style={{ scrollMarginTop: 16, transform: "none" }}
    >
      <div className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-xl md:max-w-none" style={{ aspectRatio: "9 / 16", background: "#000" }}>
        <video
          controls
          playsInline
          preload="metadata"
          poster={k.poster}
          className="h-full w-full object-cover"
          aria-label={`Видео отзив: ${k.who}, ${k.role}`}
        >
          <source src={k.video} type="video/mp4" />
        </video>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <p className="v2-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--v2-mint)" }}>
          📍 Реален кадър · {k.len}
        </p>
        <div>
          <p className="text-[18px] font-bold leading-snug" style={{ color: "var(--v2-ink)" }}>{k.who}</p>
          <p className="text-[14px]" style={{ color: "var(--v2-muted)" }}>{k.role}</p>
        </div>
        <blockquote
          className="border-l-2 pl-4 text-[clamp(1.15rem,2.4vw,1.45rem)] font-semibold leading-snug"
          style={{ borderColor: "var(--v2-cyan)", color: "var(--v2-ink)" }}
        >
          „{k.quote}“
          {k.cite && (
            <span className="mt-1 block text-[13px] font-normal" style={{ color: "var(--v2-faint)" }}>
              {k.cite}
            </span>
          )}
        </blockquote>
        <dl className="grid gap-3 text-[15px] leading-relaxed">
          <div>
            <dt className="v2-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--v2-faint)" }}>Резултатът</dt>
            <dd style={{ color: "var(--v2-ink)" }}>{k.rezultat}</dd>
          </div>
          {k.napravihme && (
            <div>
              <dt className="v2-mono text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--v2-faint)" }}>Какво направихме</dt>
              <dd style={{ color: "var(--v2-muted)" }}>{k.napravihme}</dd>
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}
