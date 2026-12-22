import { Glava3D } from "@/components/scena3d/Glava3D";
import Link from "next/link";
import { VSL_VIDEO_ID, VslStickyCta } from "@/components/vsl/VslPlayer";
import { LeadForma } from "./LeadForma";
import { ViewContentPixel } from "./ViewContentPixel";

const FORM_ID = "forma";

const VIDEA = [
  { src: "/konsultacia/d5.mp4", poster: "/konsultacia/d5-poster.jpg" },
  { src: "/konsultacia/k9.mp4", poster: "/konsultacia/k9-poster.jpg" },
];

const ZA_KOGO = [
  "Имаш стабилна работа и искаш нещо отгоре, което да расте",
  "Можеш да отделиш по час-два вечер, редовно",
  "Искаш умение, не схема",
];

/**
 * /konsultacia — къс лендинг от рекламата (03.12.2026): една цел — име, имейл и телефон.
 * Визуалният език е на VSL страниците (тъмно + жълто), но без 10-мин видео и
 * без въпроси: двете кратки видеа, „за кого е“ и формата. Лентата отдолу на
 * телефона (VslStickyCta) се появява, щом заглавието излезе от екрана.
 * Текстовете са окончателни (Ивайло) — не се пренаписват.
 */
export function KonsultaciaLanding() {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#0b0b0d] pb-24 text-[#f5f5f7] md:pb-0">
      <ViewContentPixel contentName="konsultacia" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[900px]"
        style={{
          background:
            "radial-gradient(ellipse at 20% 10%, rgba(250,204,21,0.10) 0%, transparent 55%), radial-gradient(ellipse at 90% 40%, rgba(250,204,21,0.05) 0%, transparent 50%)",
        }}
      />

      <header className="relative mx-auto flex max-w-5xl items-center justify-between px-4 pt-5 sm:px-6 md:pt-8">
        <Link href="/" className="font-display text-sm font-bold tracking-tight text-white/90">
          Pro<span className="text-[#facc15]">Marketing</span>
        </Link>
      </header>

      {/* Заглавието — id-то е за лентата отдолу: щом излезе от екрана, тя се показва. */}
      <section id={VSL_VIDEO_ID} className="relative mx-auto max-w-3xl px-4 pb-10 pt-8 text-center sm:px-6 md:pt-14">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[#facc15]">Безплатен стратегически разговор</p>
        <h1 className="font-display text-[clamp(30px,6.4vw,54px)] font-extrabold leading-[1.05] tracking-tight">
          Искаш втори доход, <span className="text-[#facc15]">но нямаш време</span> за втора работа?
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#c9c9d1] md:text-lg">
          Остави си име, имейл и телефон. Екипът ми ти звъни същия или следващия работен ден, говорите 10 минути и разбираш дали
          това е за теб. Безплатно е и не те задължава с нищо.
        </p>
        <a
          href={`#${FORM_ID}`}
          className="mt-7 inline-flex items-center justify-center rounded-full bg-[#facc15] px-7 py-3.5 text-base font-bold text-[#0b0b0d] transition hover:bg-[#fde047]"
        >
          Искам разговора ↓
        </a>
      </section>

      {/* Двете видеа: едно до друго на десктоп, едно под друго на телефон. Без autoplay — по клик. */}
      <section className="relative mx-auto max-w-4xl px-4 pb-12 sm:px-6">
        <Glava3D vid="video" ton="zlato">
          <h2 className="mb-5 text-center font-display text-xl font-bold md:text-2xl">Виж за какво става дума — минута на видео</h2>
        </Glava3D>
        <div className="mx-auto grid max-w-[360px] gap-5 md:max-w-none md:grid-cols-2">
          {VIDEA.map((v) => (
            <video
              key={v.src}
              src={v.src}
              poster={v.poster}
              preload="none"
              controls
              playsInline
              className="mx-auto aspect-[9/16] w-full max-w-[360px] rounded-2xl border border-white/10 bg-black object-cover"
            />
          ))}
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-base leading-relaxed text-[#e4e4e7]">
          Без да напускаш работата си, без да звъниш на непознати, без начален капитал за стока и склад.
        </p>
      </section>

      {/* За кого е */}
      <section className="relative mx-auto max-w-3xl px-4 pb-14 sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8">
          <Glava3D vid="spisak" ton="zlato" className="is-tesen">
            <h2 className="font-display text-xl font-bold md:text-2xl">За кого е</h2>
            <ul className="mt-5 space-y-2.5">
              {ZA_KOGO.map((p) => (
                <li key={p} className="flex gap-3 text-[15px] text-[#e4e4e7]">
                  <span className="text-[#4ade80]">✓</span>
                  {p}
                </li>
              ))}
            </ul>
            <h3 className="mt-7 text-sm font-semibold uppercase tracking-[0.15em] text-[#8f8f99]">За кого не е</h3>
          </Glava3D>
          <ul className="mt-3 space-y-2.5">
            <li className="flex gap-3 text-[15px] text-[#a1a1aa]">
              <span className="text-[#f87171]">✕</span>
              Търсиш бързи пари без усилие — това не е за теб
            </li>
          </ul>
        </div>
      </section>

      {/* Формата */}
      <section id={FORM_ID} className="relative mx-auto max-w-2xl scroll-mt-4 px-4 pb-16 sm:px-6">
        <Glava3D vid="obratno" ton="zlato">
          <div className="mb-8 text-center">
            <h2 className="font-display text-[clamp(26px,5vw,40px)] font-extrabold leading-tight">Запази си безплатния разговор</h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#c9c9d1]">
              Име, имейл и телефон. Звъним ти същия или следващия работен ден.
            </p>
          </div>
        </Glava3D>
        <LeadForma stranica="konsultacia" submitLabel="Искам разговора →" />
      </section>

      <footer className="relative border-t border-white/[0.06] px-4 py-8 text-center text-xs leading-relaxed text-[#6b6b74] sm:px-6">
        <p>🌐 petevai.com · promarketing.pw</p>
      </footer>

      <VslStickyCta label="Искам разговора" target={FORM_ID} />
    </main>
  );
}
