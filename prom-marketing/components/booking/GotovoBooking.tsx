import type { Ref } from "react";
import { CalendarPlus, Check, Video } from "lucide-react";
import { denIChas, googleKalendar } from "./booking-pomosht";
import s from "./booking.module.css";

/** Екранът след запис на /booking: денят и часът пак, календарът и какво да си подготви. */
export function GotovoBooking({ slot, meetUrl, zaglavieRef, podgotovka }: { slot: string; meetUrl: string | null; zaglavieRef: Ref<HTMLHeadingElement>; podgotovka?: string }) {
  return (
    <div className={s.gotovo}>
      <span className={s.gotovoZnak}>
        <Check aria-hidden />
      </span>
      <h2 ref={zaglavieRef} tabIndex={-1}>
        Часът е твой
      </h2>
      <p className={s.gotovoChas}>{denIChas(slot)}</p>
      <p>60 минути онлайн, българско време, с консултант от екипа на Ивайло Петев. Поканата с линка за срещата идва на имейла ти.</p>
      <div className={s.gotovoButoni}>
        <a href={googleKalendar(slot)} target="_blank" rel="noopener noreferrer" className="pm-btn-sec">
          <CalendarPlus className="h-5 w-5" aria-hidden /> Добави в Google Календар
        </a>
        {meetUrl ? (
          <a href={meetUrl} target="_blank" rel="noopener noreferrer" className="pm-btn-sec">
            <Video className="h-5 w-5" aria-hidden /> Линк за срещата
          </a>
        ) : null}
      </div>
      <p className={s.podgotovka}>
        <strong>За разговора:</strong> {podgotovka ?? "запиши си 3 неща, които вършиш всяка седмица и които ти ядат времето. От тях тръгва и демото за фирмата ти."}
      </p>
    </div>
  );
}
