/* =====================================================================
   HeroYadro — „ядрото" в героя на зелената начална страница (20.12.2026).

   Ивайло: „…пак да си имат дизайн и 3D и ядро, да е жив сайта мега як".
   - Десктоп (≥ 1024 px, фина мишка): вдясно от заглавието. Първо SVG
     решетката (в HTML-а от сървъра), после three.js се тегли динамично,
     само когато ядрото е в кадър, и кросфейдва върху нея (NeuralCore).
   - Телефон и таблет: само леката SVG решетка, зад заглавието, бледа.
     Без three (glOt = 1024).
   - Около него — три малки чипа от истинския поток на агента. Без числа
     за резултати: само какво се случва (обаждане → записан час).
   Размерът е фиксиран от CSS (квадрат) — нулев CLS, заглавието не чака.
   ===================================================================== */
import { CalendarDays, Check, FileText, MessageCircle, Phone } from "lucide-react";
import { NeuralCore } from "../NeuralCore";

const CHIPOVE = [
  { Ikona: Phone, tekst: "Обаждане 21:14", KraiIkona: Check, krai: "записан час" },
  { Ikona: MessageCircle, tekst: "Viber 07:52", KraiIkona: FileText, krai: "оферта пратена" },
  { Ikona: CalendarDays, tekst: "Напомняне ден преди", KraiIkona: Check, krai: "потвърдено" },
];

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
        {CHIPOVE.map((c, i) => (
          <span key={c.tekst} className={`pm-chip pm-chip-${i + 1}`}>
            <span className="pm-chip-tochka" />
            <span className="pm-chip-del">
              <c.Ikona className="h-3.5 w-3.5 text-[var(--pm-g)]" />
              {c.tekst}
            </span>
            <span className="pm-chip-strelka">→</span>
            <strong className="pm-chip-del">
              <c.KraiIkona className="h-3.5 w-3.5" strokeWidth={2.6} />
              {c.krai}
            </strong>
          </span>
        ))}
      </div>
    </div>
  );
}
