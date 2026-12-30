/* /chas (30.12.2026): личният „Линк за среща“ на партньорите от /afiliat, /r/<код> води тук.
   Ивайло: „Сложи им също линкове за срещи … които директно да ги насочват към тях“. За човек, който
   вече е казал „да“: само календарът. Който първо иска да види какво правим, получава /prezentacia.
   ⛔ Без цена, гаранция, число на тестовия период, линк към /booking и общото меню. */

import type { Metadata } from "next";
import { PM_KLAS } from "@/app/v2/pm";
import { KalendarPrezentacia } from "@/components/prezentacia/KalendarPrezentacia";
import s from "@/components/prezentacia/prezentacia.module.css";
import { DolenKrai, Shapka } from "@/components/prezentacia/Ramka";
import { chasove, koyKani } from "@/components/prezentacia/zarezhdane";
import { withSocial } from "@/lib/seo/social";

/** Часовете са живи. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = withSocial({
  title: "Запази си час за безплатна консултация",
  description: "Избери ден и час. Консултацията е онлайн, 60 минути, с консултант от екипа на Ивайло Петев.",
  alternates: { canonical: "/chas" },
  robots: { index: false, follow: false },
});

const SLED_TOVA = [
  "Линкът за срещата идва на имейла ти.",
  "На срещата разказваш какво ти отнема време и чуваш какво може да поеме AI.",
  "Ако имаш фирма, след разговора правим безплатно демо за нея, а системата пробваш в тестов период.",
];

export default async function ChasPage() {
  const [ot, kalendar] = await Promise.all([koyKani(), chasove()]);
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <Shapka />
      <main data-v2>
        <section className={`v2-section pm-meko ${s.slaid} ${s.parvi}`}>
          <div className={`v2-wrap ${s.nachalo}`}>
            <div>
              {ot ? <p className={s.otkogo}>Кани те {ot}, партньор на Pro Marketing.</p> : null}
              <h1 className="v2-title-plain">Запази си час за безплатна консултация</h1>
              <p className="v2-sub">Онлайн, 60 минути, с консултант от екипа на Ивайло Петев.</p>
            </div>
            <div id="kalendar" className={s.zapis}>
              <KalendarPrezentacia {...kalendar} myasto="gore" />
            </div>
          </div>
        </section>
        <section className={`v2-section ${s.slaid}`}>
          <div className="v2-wrap">
            <h2 className="v2-title-plain">Какво следва</h2>
            <ol className={s.sledva}>
              {SLED_TOVA.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <DolenKrai />
    </div>
  );
}
