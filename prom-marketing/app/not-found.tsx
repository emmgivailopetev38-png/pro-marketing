import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { PRIZIV } from "@/lib/site/priziv";

// Next сам слага <meta name="robots" content="noindex"> на 404. `robots: null`
// маха наследения от корена „index, follow“, за да остане само този един.
export const metadata: Metadata = {
  title: "Страницата не е намерена",
  robots: null,
};

/* ⚠️ Next праща този файл с ВСЯКА страница на сайта, затова тук няма меню,
   футър, собствено CSS и шрифтове: само Tailwind от корена и обикновени връзки. */
const PATISHTA = [
  { href: "/ai-avtomatizacia", ime: "Услуги", opis: "агенти, чатбот, CRM, гласов агент" },
  { href: "/demo", ime: "Живо демо", opis: "пробвай системите сам" },
  { href: "/rakovodstva", ime: "Ръководства", opis: "цени, срокове, граници" },
  { href: "/video", ime: "Видео", opis: "AI върху истински задачи" },
];

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#10231a]">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center font-display text-lg font-bold text-[#0f4d2a]">
          ProMarketing
        </Link>
        <a href={SAIT_TEL_HREF} className="inline-flex min-h-11 items-center font-semibold text-[#0f4d2a] underline underline-offset-4">
          {SAIT_TEL_DISPLAY}
        </a>
      </header>
      <main className="mx-auto grid w-full max-w-[1200px] flex-1 items-center gap-8 px-5 pb-14 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <h1 className="text-balance font-display text-3xl font-bold leading-tight sm:text-4xl">Тази страница я няма</h1>
          <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-[#40554a]">
            Адресът е грешен или страницата е преместена. Най-търсеното е тук.
          </p>
          <ul className="mt-7 grid gap-x-6 border-t border-[#d5e3d8] sm:grid-cols-2">
            {PATISHTA.map((p) => (
              <li key={p.href} className="border-b border-[#d5e3d8]">
                <Link href={p.href} className="group block py-4">
                  <span className="block text-lg font-bold text-[#0f4d2a] group-hover:underline group-hover:underline-offset-4">{p.ime}</span>
                  <span className="block text-base text-[#40554a]">{p.opis}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="inline-flex min-h-12 items-center rounded-xl bg-[#0f4d2a] px-6 font-bold text-white hover:bg-[#0b3a20]">
              Към началото
            </Link>
            <Link href="/booking" className="inline-flex min-h-12 items-center rounded-xl border-2 border-[#0f4d2a] px-6 font-bold text-[#0f4d2a] hover:bg-[#eef6ef]">
              {PRIZIV.butonKas}
            </Link>
          </div>
        </div>
        <Image
          src="/demo-3d/parking.webp"
          alt="3D макет: паркинг с бариера, разпознаване на номера и таксова кабина"
          width={1200}
          height={900}
          sizes="(min-width: 1024px) 540px, 92vw"
          loading="lazy"
          className="order-first h-auto w-full rounded-2xl lg:order-none"
        />
      </main>
    </div>
  );
}
