/* /prezentacia (27.12.2026): презентацията, която партньорите от /afiliat пращат на човек с интерес.
   Ивайло: „да си имат линк с презентация собствен, но от него хората пак максимално да си записват
   телефона и лийда“. Личният линк /r/<код> води тук. Човекът оставя телефон, екипът му звъни.
   ⛔ Тук няма календар, линк към /booking, цена, гаранция и число на тестовия период. Затова и
   шапката и долният край са свои: общото меню води към календара.
   Данните са тези от сайта: targovci-klienti.ts, otzivi-videa.ts, rezultati.ts. */

import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { OtzivVideo } from "@/app/otzivi/OtzivVideo";
import { PM_KLAS } from "@/app/v2/pm";
import { CookieSettingsItem } from "@/components/effects/CookieSettingsItem";
import { Logo } from "@/components/landing/Logo";
import { FormaPrezentacia } from "@/components/prezentacia/FormaPrezentacia";
import { parvoIme } from "@/components/prezentacia/ime";
import { LepkavTelefon } from "@/components/prezentacia/LepkavTelefon";
import s from "@/components/prezentacia/prezentacia.module.css";
import { Glava3D } from "@/components/scena3d/Glava3D";
import type { Vid3D } from "@/components/scena3d/Scena3D";
import { linkPoKod } from "@/lib/afiliat/baza";
import { REF_COOKIE } from "@/lib/afiliat/zakachi";
import { withSocial } from "@/lib/seo/social";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { CRM, REKLAMI, REZ_KAM, bgChislo } from "@/lib/site/rezultati";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";

export const metadata: Metadata = withSocial({
  title: "AI системи за малки и средни фирми",
  description: "Виж какво правим и остави телефона си. Звъним ти в работен ден за безплатна консултация.",
  alternates: { canonical: "/prezentacia" },
  robots: { index: false, follow: false },
});

const PRAVIM = [
  { z: "🤖 AI автоматизация на бизнеса", t: "За 2 месеца правим системата на фирмата ти и слагаме AI на компютрите. Обучаваме теб и екипа ти да работите с нея." },
  { z: "📣 Маркетинг с AI", t: "Пращаш клип или снимка и AI прави готов пост с текст и корица. Ти само одобряваш. AI асистент отговаря на съобщенията във Facebook и Instagram, а сериозните запитвания идват при теб." },
  { z: "🎓 AI обучение", t: "За хора, които искат да ползват AI в работата си. На български е, стъпка по стъпка." },
];

const STAPKI = [
  { z: "Оставяш телефона си", t: "Формата е на тази страница." },
  { z: "Звъним ти", t: "В работен ден, между 12 и 18 ч." },
  { z: "Безплатна консултация и демо", t: "Консултацията е онлайн. Разказваш какво ти отнема време, а после правим безплатно демо за твоята фирма." },
  { z: "Тестов период", t: "Пробваш системата във фирмата си." },
];

const BRANSHOVE = KLIENTI_BRANSHOVE.filter((b) => b.nie === "klient");
const VIDEA = OTZIVI_VIDEA.filter((v) => v.key !== "neli-kratko").map((v) => v.karta);
const CHISLA = [
  [bgChislo(CRM.klienti), "фирми и хора станаха наши клиенти"],
  [bgChislo(CRM.sreshti), "проведени срещи от 21 август"],
  [bgChislo(REKLAMI.zapitvania), "запитвания от рекламите, които пуснахме"],
];

/** Кой праща презентацията. Без бисквитка, при спрян или пробен профил и при паднала база: никой. */
async function koyPrashta(): Promise<string | null> {
  const kod = (await cookies()).get(REF_COOKIE)?.value;
  if (!kod) return null;
  const n = await linkPoKod(kod).catch(() => null);
  return n && !n.afiliat.test ? parvoIme(n.afiliat.full_name) : null;
}

function Slaid({ nomer, vid, title, sub, meko = false, children }: { nomer: string; vid: Vid3D; title: string; sub?: string; meko?: boolean; children: React.ReactNode }) {
  return (
    <section className={`v2-section ${s.slaid} ${meko ? "pm-meko" : ""}`}>
      <div className="v2-wrap">
        <Glava3D vid={vid} className="is-samo-pk">
          <div className="v2-head">
            <span aria-hidden className={s.nomer}>
              {nomer}
            </span>
            <h2 className="v2-title-plain">{title}</h2>
            {sub ? <p className="v2-sub">{sub}</p> : null}
          </div>
        </Glava3D>
        {children}
      </div>
    </section>
  );
}

export default async function PrezentaciaPage() {
  const ot = await koyPrashta();
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <header className={`v2-wrap ${s.shapka}`}>
        <Link href="/" aria-label="ProMarketing, към сайта">
          <Logo markId="pm-prezentacia" />
        </Link>
        <a href={SAIT_TEL_HREF} className={s.tel}>
          {SAIT_TEL_DISPLAY}
        </a>
      </header>

      <main data-v2>
        <section className={`v2-section pm-meko ${s.slaid} ${s.parvi}`}>
          <div className={`v2-wrap ${s.nachalo}`}>
            <div>
              {ot ? <p className={s.otkogo}>Тази презентация ти я праща {ot}, партньор на Pro Marketing.</p> : null}
              <span aria-hidden className={s.nomer}>
                01
              </span>
              <h1 className="pm-hero-h1">
                Работата, която се повтаря всеки ден, <span className="v2-grad">може да я върши AI.</span>
              </h1>
              <p className="pm-hero-sub">Правим AI системи за малки и средни фирми. Остави телефона си и ще ти звъннем за безплатна консултация.</p>
            </div>
            <div id="telefon" className={s.karta}>
              <h2>Остави телефона си</h2>
              <FormaPrezentacia myasto="gore" />
            </div>
          </div>
        </section>

        <Slaid nomer="02" vid="softuer" title="Какво правим">
          <div className="grid gap-4 md:grid-cols-3">
            {PRAVIM.map((x) => (
              <article key={x.z} className="v2-card flex min-w-0 flex-col gap-2">
                <h3 className="text-[20px] leading-snug text-[var(--v2-ink)]">{x.z}</h3>
                <p className="text-[17px] leading-relaxed text-[var(--v2-muted)]">{x.t}</p>
              </article>
            ))}
          </div>
        </Slaid>

        <Slaid nomer="03" vid="klienti" meko title="За кои фирми" sub={`Вече сме работили с клиенти от ${BRANSHOVE.length} бранша. Ако твоят липсва, пак остави телефона си.`}>
          <ul className="pb-hapove m-0 list-none p-0">
            {BRANSHOVE.map((b) => (
              <li key={b.id} className="pb-hap e-stat">
                <span aria-hidden>{b.emoji}</span> {b.ime}
              </li>
            ))}
          </ul>
        </Slaid>

        <Slaid nomer="04" vid="otziv" title="Какво казват клиентите" sub="Натисни ▶ и ги чуй със звука.">
          <div className={s.otzivi}>
            {VIDEA.map((k) => (
              <article key={k.id} className={s.otziv}>
                <OtzivVideo k={k} />
                <p>
                  📍 Реален кадър · {k.len}
                </p>
                <blockquote>„{k.quote}“</blockquote>
                <p>
                  <strong className="text-[var(--v2-ink)]">{k.who}</strong>, {k.role}
                </p>
                <p>{k.rezultat}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {CHISLA.map(([chislo, tekst]) => (
              <div key={tekst} className="v2-card flex flex-col gap-2">
                <span className="pb-chislo e-l">{chislo}</span>
                <span className="pb-pod">{tekst}</span>
              </div>
            ))}
          </div>
          <p className="pb-izt mt-3">Наши данни от CRM и Meta към {REZ_KAM}.</p>
        </Slaid>

        <Slaid nomer="05" vid="sreshta" meko title="Как става">
          <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {STAPKI.map((x, i) => (
              <li key={x.z} className="v2-card flex flex-col gap-2">
                <span className="pb-chislo e-m">{i + 1}</span>
                <h3 className="text-[19px] leading-snug text-[var(--v2-ink)]">{x.z}</h3>
                <p className="text-[16.5px] leading-relaxed text-[var(--v2-muted)]">{x.t}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[17px] leading-relaxed text-[var(--v2-muted)]">Ако нямаш фирма, консултацията пак е безплатна. На нея говорим за AI обучението.</p>
        </Slaid>

        <section className={`v2-section ${s.slaid}`}>
          <div className={`v2-wrap ${s.nachalo}`}>
            <div>
              <span aria-hidden className={s.nomer}>
                06
              </span>
              <h2 className="v2-title-plain">Остави телефона си и ще ти звъннем</h2>
              <p className="v2-sub">Обаждаме се от понеделник до петък, между 12 и 18 ч. Ако бързаш, звънни ти.</p>
              <p className="mt-5">
                <a href={SAIT_TEL_HREF} className="pm-btn-sec">
                  📞 {SAIT_TEL_DISPLAY}
                </a>
              </p>
            </div>
            <div className={s.karta}>
              <FormaPrezentacia myasto="dolu" />
            </div>
          </div>
        </section>
      </main>

      <footer className={s.futar}>
        <div className="v2-wrap">
          <p>
            🌐 <a href="https://petevai.com">petevai.com</a> · <Link href="/">promarketing.pw</Link>
          </p>
          <ul>
            <li>
              <Link href="/privacy">Поверителност</Link>
            </li>
            <li>
              <Link href="/terms">Условия</Link>
            </li>
            <CookieSettingsItem />
          </ul>
          <p>ProMarketing · ЕИК 207223552</p>
        </div>
      </footer>
      <LepkavTelefon />
    </div>
  );
}
