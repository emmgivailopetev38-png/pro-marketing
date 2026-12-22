"use client";
/* Лентата със срока на /obuchenie-az — живо броене до 16.11.2026, 16:00.
   Сървърът рисува статичния срок (без разминаване при хидратация); броенето
   тръгва в браузъра и се опреснява на всяка минута. */
import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { countdownText, OBUCHENIE_AZ_DEADLINE } from "@/lib/leads/obuchenie-az";

const PRIKLYUCHI = "Приемът приключи. Остави телефон за следващия";
/* Минал ли е срокът още при рисуването, и първият кадър казва „приключи“ (стария срок да не проблясва). */
const MINAL = countdownText(new Date(), OBUCHENIE_AZ_DEADLINE) === null;

export function Countdown() {
  const [text, setText] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const tick = () => setText(countdownText(new Date(), OBUCHENIE_AZ_DEADLINE));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const over = text === null;
  return (
    <div
      role="timer"
      aria-live="polite"
      className="flex items-center justify-center gap-2 px-4 py-2.5 text-center text-[13.5px] font-semibold sm:text-sm"
      style={{ background: "var(--pm-dark, #123d24)", color: "var(--pm-onDark, #f3f8f4)" }}
    >
      <Clock className="h-4 w-4 shrink-0" style={{ color: "var(--pm-mark, #cdeccf)" }} aria-hidden />
      <span>
        {text === undefined
          ? MINAL
            ? PRIKLYUCHI
            : "Срок за заявления: 16.11.2026, 16:00 ч."
          : over
            ? PRIKLYUCHI
            : text}
      </span>
    </div>
  );
}
