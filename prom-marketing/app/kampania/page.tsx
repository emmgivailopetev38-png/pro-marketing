/* /kampania (01.01.2027): календарът на кампанията, за хората от рекламите и от страницата с видеото.
   Маркетинг екипът във Viber: „към кой календар да направим да букват лийдовете“, „за да следим кой
   от къде е“. Същите свободни часове и същият запис като /booking; адресът носи откъде идва човекът
   (`?ot=<име на източника>` и utm_*), следата остава в срещата (lib/team/kampania-rules.ts) и се
   вижда в „Маркетинг“ на /ekip.
   ⛔ Без цена, гаранция, число на тестовия период, линк към /booking и общото меню. */

import type { Metadata } from "next";
import { PM_KLAS } from "@/app/v2/pm";
import { OstaviTelefon } from "@/components/booking/OstaviTelefon";
import { RazgovorPicker } from "@/components/booking/RazgovorPicker";
import s from "@/components/prezentacia/prezentacia.module.css";
import { DolenKrai, Shapka } from "@/components/prezentacia/Ramka";
import { chasove } from "@/components/prezentacia/zarezhdane";
import { withSocial } from "@/lib/seo/social";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";

/** Часовете са живи. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = withSocial({
  title: "Избери час за разговора за твоя бизнес",
  description: "Избери ден и час. Разговорът е онлайн, 60 минути, с консултант от екипа на Ивайло Петев.",
  alternates: { canonical: "/kampania" },
  robots: { index: false, follow: false },
});

const SLED_TOVA = [
  "Линкът за срещата идва на имейла ти.",
  "На разговора виждаш какво от работата на екипа ти може да поеме AI и къде хората ти остават в процеса.",
  "След разговора правим безплатно демо за фирмата ти, а системата пробваш в тестов период.",
];

export default async function KampaniaPage() {
  const { closers, greshka } = await chasove();
  const ima = closers.length > 0;
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <Shapka />
      <main data-v2>
        <section className={`v2-section pm-meko ${s.slaid} ${s.parvi}`}>
          <div className={`v2-wrap ${s.nachalo}`}>
            <div>
              <h1 className="v2-title-plain">Избери час за разговора за твоя бизнес</h1>
              <p className="v2-sub">Онлайн, 60 минути, с консултант от екипа на Ивайло Петев.</p>
            </div>
            <div id="kalendar" className={s.zapis}>
              <div className={s.kalendar}>
                <div className={s.kalendarShapka}>
                  <p>{ima ? "Избери ден и час" : "Остави телефона си"}</p>
                  <p>Безплатен разговор · 60 минути · онлайн</p>
                </div>
                <RazgovorPicker
                  closers={closers}
                  ti
                  svetla
                  nov
                  greshka={greshka}
                  prazno={
                    <div className={s.prazno}>
                      <OstaviTelefon greshka={greshka} />
                      <p className="mt-4">
                        Или звънни на <a href={SAIT_TEL_HREF}>{SAIT_TEL_DISPLAY}</a>.
                      </p>
                    </div>
                  }
                />
              </div>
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
