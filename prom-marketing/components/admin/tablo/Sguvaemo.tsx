"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

/**
 * Под 720 px частта е сгъната до един ред с извода ѝ; по-широко бутонът го няма и всичко се вижда.
 * Широчината я решава CSS (tablo.css), затова няма разлика между сървъра и браузъра.
 */
export function Sguvaemo({ izvod, vnimanie, children }: { izvod: string; vnimanie?: string | null; children: ReactNode }) {
  const [otvoreno, setOtvoreno] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" className="cc-panel tbl-sguv-buton" aria-expanded={otvoreno} aria-controls={id} onClick={() => setOtvoreno((o) => !o)}>
        <ChevronDown size={18} aria-hidden />
        <span>
          {izvod}
          {vnimanie ? <small>{vnimanie}</small> : null}
        </span>
      </button>
      <div id={id} className="tbl-sguv-telo" data-otvoreno={otvoreno || undefined}>{children}</div>
    </>
  );
}
