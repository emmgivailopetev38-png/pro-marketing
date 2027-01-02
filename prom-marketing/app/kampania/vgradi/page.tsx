/* /kampania/vgradi (02.01.2027): календарът на кампанията за вграждане в страницата с видеото.
   Неджми (маркетинг екипът) във Viber: „календара… не можем да го вградим директно на страницата,
   можеш ли да ми изпратиш embed код“. Същите свободни часове и същият запис като /kampania, без
   шапка, заглавие и долен край: те са на страницата отвън. Слага се с един ред код, който зарежда
   public/vgradi/kalendar.js; скриптът прави рамката, пренася ot, utm_* и fbclid и я държи висока
   колкото календара. Само тази страница може да стои в рамка на друг сайт (vercel.json).
   ⛔ Без цена, гаранция, число на тестовия период, тракери и банер за бисквитки. */

import type { Metadata } from "next";
import { PM_KLAS } from "@/app/v2/pm";
import { OstaviTelefon } from "@/components/booking/OstaviTelefon";
import { VgradenKalendar } from "@/components/kampania/VgradenKalendar";
import v from "@/components/kampania/vgraden.module.css";
import s from "@/components/prezentacia/prezentacia.module.css";
import { chasove } from "@/components/prezentacia/zarezhdane";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";

/** Часовете са живи. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Избери ден и час",
  alternates: { canonical: "/kampania" },
  robots: { index: false, follow: false },
};

export default async function VgradenKalendarPage() {
  const { closers, greshka } = await chasove();
  return (
    <div data-v2 className={`${PM_KLAS} ${v.obvivka}`}>
      {/* Бял фон и под календара: в браузър без :has() тялото остава тъмно и в рамката се вижда черна ивица. */}
      <style>{"html,body{background:#fff}"}</style>
      <main data-v2>
        <VgradenKalendar
          closers={closers}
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
      </main>
    </div>
  );
}
