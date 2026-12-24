"use client";
/* =====================================================================
   PrizivRed — тих ред с призив между секциите (24.12.2026).

   Едно изречение вляво и червеният бутон вдясно; на телефон един под друг.
   ton: „svetlo“ ляга до бяла секция, „meko“ до светлозелена (--pm-soft),
   „tamno“ до тъмнозелена (същият фон като .pm-tamno, без шев).
   PrizivButon е самият бутон: ползва го и PatyatV3, за да остане
   секцията сървърна и да не праща сцените си като JavaScript.
   ===================================================================== */
import { track } from "@/lib/analytics/track";
import type { MouseEvent, ReactNode } from "react";
import { openBookingPopup, skokDoKalendara } from "@/lib/cal/embed";
import { PRIZIV } from "@/lib/site/priziv";
import { nb } from "@/lib/site/tipografia";
import s from "./PrizivRed.module.css";

export function PrizivButon({
  location,
  buton = PRIZIV.buton,
  adres = "/booking",
  className = "",
}: {
  location: string;
  buton?: string;
  adres?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`pm-btn ${s.pb} ${className}`}
      onClick={() => {
        track("cta_clicked", { location, target: "booking" });
        void openBookingPopup(adres);
      }}
    >
      {buton}
      <span aria-hidden className="pm-strelka">→</span>
    </button>
  );
}

/** Същият призив като връзка (24.12.2026): стои във вида на своята секция, работи и без JavaScript,
 *  а кликът се брои както при бутона (cta_clicked + InitiateCheckout). */
export function PrizivVrazka({
  location,
  adres = "/booking",
  className,
  children,
}: {
  location: string;
  adres?: string;
  className?: string;
  children: ReactNode;
}) {
  const klik = (e: MouseEvent<HTMLAnchorElement>) => {
    track("cta_clicked", { location, target: "booking" });
    // Нов раздел или прозорец: оставяме браузъра да си свърши работата.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!skokDoKalendara()) void openBookingPopup(adres);
  };
  return (
    <a href={adres} onClick={klik} className={className}>
      {children}
    </a>
  );
}

const TON = { svetlo: "", meko: s.meko, tamno: "pm-tamno" } as const;

export function PrizivRed({
  tekst,
  ton = "svetlo",
  location,
  buton,
  adres,
}: {
  tekst: string;
  ton?: keyof typeof TON;
  location: string;
  buton?: string;
  adres?: string;
}) {
  return (
    <div className={`${s.red} ${TON[ton]}`}>
      <div className={`v2-wrap ${s.vatre}`}>
        <p className={s.tekst}>{nb(tekst)}</p>
        <PrizivButon location={location} buton={buton} adres={adres} className={s.buton} />
      </div>
    </div>
  );
}
