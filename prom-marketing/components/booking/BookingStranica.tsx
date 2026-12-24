import Image from "next/image";
import { LiniyaNaSreshtata } from "@/app/booking/LiniyaNaSreshtata";
import { Check, Mail, Phone } from "lucide-react";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { VideoOtziv } from "@/components/landing/v2/VideoOtziv";
import { ConversionSeoBlock } from "@/components/seo/ConversionSeoBlock";
import { SAIT_TEL_DISPLAY, SAIT_TEL_HREF } from "@/lib/site/kontakt";
import { IVO, STROITEL } from "@/lib/site/otzivi-videa";
import { PRIZIV_STAPKI, type DemoBransh } from "@/lib/site/priziv";
import { CRM, REZ_KAM } from "@/lib/site/rezultati";
import { nb } from "@/lib/site/tipografia";
import type { PickerCloser } from "./CloserSlotPicker";
import { OstaviTelefon } from "./OstaviTelefon";
import { RazgovorPicker } from "./RazgovorPicker";
import { BOOKING_SEO } from "./booking-seo";
import s from "./booking.module.css";

/** Как се казва насрещният навсякъде на страницата (15.12.2026: истината, екипът, не Ивайло). */
const HOST = "консултант от екипа на Ивайло Петев";
const IMEIL = "emmgivailopetev38@gmail.com";

const POLUCHAVASH: Record<(typeof PRIZIV_STAPKI)[number]["kluch"], string> = {
  konsultacia: "Минаваме през деня във фирмата ти и записваме какво ти яде времето. Списъкът остава за теб.",
  demo: "Правим го след разговора, с името и услугите на твоята фирма.",
  test: "Пробваш системата в работата си. Условията уточняваме на консултацията.",
};

/**
 * Цялата страница /booking (24.12.2026). Обещава същото като видеата в мрежите:
 * безплатна консултация, безплатно демо за фирмата, тестов период (lib/site/priziv.ts).
 */
export function BookingStranica({
  closers,
  za,
  greshka = false,
}: {
  closers: PickerCloser[];
  za: DemoBransh | null;
  /** Календарът не се е заредил: казваме го, вместо „часовете се изчерпаха“. */
  greshka?: boolean;
}) {
  const kontakti = (
    <>
      <a href={SAIT_TEL_HREF} className="pm-btn-sec">
        <Phone className="h-5 w-5" aria-hidden /> {SAIT_TEL_DISPLAY}
      </a>
      <a href={`mailto:${IMEIL}`} className="pm-btn-sec">
        <Mail className="h-5 w-5" aria-hidden /> Пиши ни
      </a>
    </>
  );
  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light />
      <main data-v2>
        <section className={`v2-section vc-geroy vc-meko ${s.geroy}`}>
          <div className="v2-wrap">
            <h1 className={`pm-hero-h1 ${s.h1}`}>
              {nb("Безплатна консултация и")} <span className="v2-grad">{nb("демо за фирмата ти")}</span>
            </h1>
            <p className={s.pod}>
              {nb(
                "60 минути онлайн с консултант от екипа на Ивайло Петев. Казваш какво ти яде времето, после ти правим безплатно демо за твоята фирма и пробваш системата в тестов период.",
              )}
            </p>
            <ul className={s.otmetki}>
              {PRIZIV_STAPKI.map((x) => (
                <li key={x.kluch}>
                  <Check aria-hidden /> {nb(x.ime)}
                </li>
              ))}
            </ul>

            <div className={s.mreja}>
              <div className={s.karta} id="kalendar">
                <div className={s.shapka}>
                  <Image src="/images/ivailo/IMG_7318.jpeg" alt="Ивайло Петев" width={88} height={88} />
                  <div>
                    <p>С екипа на Ивайло Петев</p>
                    <p>60 минути · онлайн · безплатно</p>
                  </div>
                </div>
                <RazgovorPicker
                  closers={closers}
                  host={HOST}
                  ti
                  svetla
                  nov
                  za={za}
                  greshka={greshka}
                  prazno={
                    <>
                      <OstaviTelefon greshka={greshka} />
                      <div className="vc-butoni !mt-5 justify-center">{kontakti}</div>
                    </>
                  }
                />
              </div>

              <aside className={s.dokazatelstvo} aria-label="Отзиви от клиенти">
                <div className={s.otzivi}>
                  <VideoOtziv k={STROITEL} location="booking" />
                  <VideoOtziv k={IVO} location="booking" />
                </div>
                <p className={s.chisla}>
                  <strong>{CRM.klienti}</strong> клиента · <strong>{CRM.sreshti}</strong> проведени срещи · проверено на {REZ_KAM.replaceAll(" ", "\u00a0")}
                </p>
              </aside>
            </div>

            <div className={s.poluchavash}>
              <h2>Какво получаваш</h2>
              <ol className={s.tri}>
                {PRIZIV_STAPKI.map((x) => (
                  <li key={x.kluch}>
                    <h3>{nb(x.ime)}</h3>
                    <p>{nb(POLUCHAVASH[x.kluch])}</p>
                  </li>
                ))}
              </ol>
              <div className={s.nyama}>
                <div>
                  <h2>Ако никой час не ти е удобен</h2>
                  <p>{nb("Обади се или пиши и ще намерим друг.")}</p>
                </div>
                <div>{kontakti}</div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <ConversionSeoBlock {...BOOKING_SEO} stapki={<LiniyaNaSreshtata steps={BOOKING_SEO.steps} />} />
      <FooterV2 light />
    </div>
  );
}
