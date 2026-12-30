/* /prezentacia (27.12.2026): презентацията, която партньорите от /afiliat пращат на човек с интерес.
   Ивайло: „да си имат линк с презентация собствен, но от него хората пак максимално да си записват
   телефона и лийда“. Личният линк /r/<код> води тук.
   30.12.2026, Ивайло: „линковете да имат календар и да сетват срещи директно“. Човекът сам си избира
   ден и час, със същите часове и същия запис като на /booking; под календара може само да остави телефон.
   ⛔ Тук няма линк към /booking (календарът е вграден), цена, гаранция и число на тестовия период.
   Затова и шапката и долният край са свои: общото меню води извън презентацията.
   Данните са тези от сайта: targovci-klienti.ts, otzivi-videa.ts, rezultati.ts. */

import type { Metadata } from "next";
import { OtzivVideo } from "@/app/otzivi/OtzivVideo";
import { PM_KLAS } from "@/app/v2/pm";
import { KalendarPrezentacia } from "@/components/prezentacia/KalendarPrezentacia";
import { LepkavTelefon } from "@/components/prezentacia/LepkavTelefon";
import s from "@/components/prezentacia/prezentacia.module.css";
import { DolenKrai, Shapka } from "@/components/prezentacia/Ramka";
import { chasove, koyKani } from "@/components/prezentacia/zarezhdane";
import { Glava3D } from "@/components/scena3d/Glava3D";
import type { Vid3D } from "@/components/scena3d/Scena3D";
import { withSocial } from "@/lib/seo/social";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { OTZIVI_VIDEA } from "@/lib/site/otzivi-videa";
import { CRM, REKLAMI, REZ_KAM, bgChislo } from "@/lib/site/rezultati";
import { KLIENTI_BRANSHOVE } from "@/lib/site/targovci-klienti";

/** Часовете са живи. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = withSocial({
  title: "AI системи за малки и средни фирми",
  description: "Виж какво правим и си избери ден и час за безплатна консултация. Тя е онлайн и е 60 минути.",
  alternates: { canonical: "/prezentacia" },
  robots: { index: false, follow: false },
});

const PRAVIM = [
  { z: "🤖 AI автоматизация на бизнеса", t: "За 2 месеца правим системата на фирмата ти и слагаме AI на компютрите. Обучаваме теб и екипа ти да работите с нея." },
  { z: "📣 Маркетинг с AI", t: "Пращаш клип или снимка и AI прави готов пост с текст и корица. Ти само одобряваш. AI асистент отговаря на съобщенията във Facebook и Instagram, а сериозните запитвания идват при теб." },
  { z: "🎓 AI обучение", t: "За хора, които искат да ползват AI в работата си. На български е, стъпка по стъпка." },
];

const STAPKI = [
  { z: "Избираш ден и час", t: "Календарът е на тази страница. Линкът за срещата идва на имейла ти." },
  { z: "Безплатна консултация", t: "60 минути онлайн, с консултант от екипа на Ивайло Петев. Разказваш какво ти отнема време." },
  { z: "Безплатно демо", t: "След разговора го правим за твоята фирма, с нейното име и услуги." },
  { z: "Тестов период", t: "Пробваш системата във фирмата си." },
];

const BRANSHOVE = KLIENTI_BRANSHOVE.filter((b) => b.nie === "klient");
const VIDEA = OTZIVI_VIDEA.filter((v) => v.key !== "neli-kratko").map((v) => v.karta);
const CHISLA = [
  [bgChislo(CRM.klienti), "фирми и хора станаха наши клиенти"],
  [bgChislo(CRM.sreshti), "проведени срещи от 21 август"],
  [bgChislo(REKLAMI.zapitvania), "запитвания от рекламите, които пуснахме"],
];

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
  const [ot, kalendar] = await Promise.all([koyKani(), chasove()]);
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <Shapka />

      <main data-v2>
        <section className={`v2-section pm-meko ${s.slaid} ${s.parvi}`}>
          <div className={`v2-wrap ${s.nachalo}`}>
            <div>
              {ot ? <p className={s.otkogo}>Тази презентация ти я праща {ot}, партньор на Pro Marketing. Разгледай я и си избери час за безплатна консултация.</p> : null}
              <span aria-hidden className={s.nomer}>
                01
              </span>
              <h1 className="pm-hero-h1">
                Работата, която се повтаря всеки ден, <span className="v2-grad">може да я върши AI.</span>
              </h1>
              <p className="pm-hero-sub">Правим AI системи за малки и средни фирми. Избери си ден и час за безплатна консултация. Тя е онлайн и е 60 минути.</p>
            </div>
            <div id="kalendar" className={s.zapis}>
              <KalendarPrezentacia {...kalendar} myasto="gore" />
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

        <Slaid nomer="03" vid="klienti" meko title="За кои фирми" sub={`Вече сме работили с клиенти от ${BRANSHOVE.length} бранша. Ако твоят липсва, пак си избери час.`}>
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
              <h2 className="v2-title-plain">Избери ден и час за безплатната консултация</h2>
              <p className="v2-sub">Срещата е онлайн и е 60 минути. Ако никой час не ти е удобен, остави телефон или звънни.</p>
              <p className="mt-5">
                <a href={SAIT_TEL_HREF} className="pm-btn-sec">
                  📞 {SAIT_TEL_DISPLAY}
                </a>
              </p>
            </div>
            <div className={s.zapis}>
              <KalendarPrezentacia {...kalendar} myasto="dolu" />
            </div>
          </div>
        </section>
      </main>

      <DolenKrai />
      <LepkavTelefon />
    </div>
  );
}
