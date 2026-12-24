/* =====================================================================
   HeroYadro — „ядрото" в героя на зелената начална страница (20.12.2026).

   Ивайло: „…пак да си имат дизайн и 3D и ядро, да е жив сайта мега як".
   - Десктоп (≥ 1024 px, фина мишка): вдясно от заглавието. Първо SVG
     решетката (в HTML-а от сървъра), после three.js се тегли динамично,
     само когато ядрото е в кадър, и кросфейдва върху нея (NeuralCore).
   - Телефон и таблет: само леката SVG решетка, зад заглавието, бледа.
     Без three (glOt = 1024).
   - Около него — четири чипа, пътят на едно обаждане. Светват един след
     друг по часовниковата стрелка и историята почва отначало (24.12.2026).
     Без числа за резултати: само какво се случва.
   - Под 1024 px чиповете ги няма: същите стъпки се сменят в HeroLenta,
     един тесен ред под обещанието.
   Движението е само CSS (app/v2/zhivo.css, „24.12.2026 герой“).
   Размерът е фиксиран от CSS (квадрат) — нулев CLS, заглавието не чака.
   ===================================================================== */
import { BellRing, CalendarCheck, Phone, UserRound } from "lucide-react";
import { NeuralCore } from "../NeuralCore";

/** Пътят на едно обаждане, в реда, в който се случва. */
const STAPKI = [
  { Ikona: Phone, tekst: "Обаждане 21:14" },
  { Ikona: CalendarCheck, tekst: "записан час" },
  { Ikona: UserRound, tekst: "картон в CRM" },
  { Ikona: BellRing, tekst: "напомняне ден преди" },
];

/** Телефон и таблет: стъпките се сменят една по една в ред от 40 px. */
export function HeroLenta() {
  return (
    <div className="pm-ger-lenta" aria-hidden>
      <div className="pm-ger-lenta-red">
        {STAPKI.map((s, i) => (
          <span key={s.tekst} className={`pm-ger-stapka pm-ger-s${i + 1}`}>
            <s.Ikona />
            {s.tekst}
          </span>
        ))}
      </div>
      <span className="pm-ger-tochki">
        {STAPKI.map((s, i) => (
          <i key={s.tekst} className={`pm-ger-s${i + 1}`} />
        ))}
      </span>
    </div>
  );
}

export function HeroYadro() {
  return (
    <div className="pm-yadro" aria-hidden>
      <div className="pm-yadro-scena">
        {/* мекото сияние и сянката „на пода" дават дълбочина и на SVG-то */}
        <span className="pm-yadro-siyanie" />
        <span className="pm-yadro-orbita" />
        <span className="pm-yadro-pod" />
        <div className="pm-yadro-sfera">
          <NeuralCore
            svetlo
            glOt={1024}
            nodeCount={240}
            radius={1.32}
            colorA="#2e9e5b"
            colorB="#0f4d2a"
            lineColor="#17693a"
            pulseColor="#2e9e5b"
            spin={0.8}
          />
        </div>
        {STAPKI.map((c, i) => (
          <span key={c.tekst} className={`pm-chip pm-chip-${i + 1}`}>
            <c.Ikona />
            {c.tekst}
            {/* същият чип в зелено отгоре: светва само с opacity */}
            <span className={`pm-chip-svetna pm-ger-s${i + 1}`}>
              <c.Ikona />
              {c.tekst}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
