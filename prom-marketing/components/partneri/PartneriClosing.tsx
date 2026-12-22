"use client";
import type { ReactNode } from "react";
import { Phone, Mail, Download } from "lucide-react";
import { openIvailoCalendar } from "@/lib/cal/embed";

export function PartneriClosing({ scena }: { scena?: ReactNode }) {
  return (
    <section className="v2-section pm-tamno">
      <div className="v2-wrap text-center">
        <div className="s3-glava is-krai">
          <div className="s3-glava-tekst">
        <span className="v2-eyebrow">04 · Следваща стъпка</span>

        <h2 className="v2-title-plain">
          Готов да тестваш
          <br />
          <span className="v2-grad">партньорството</span>?
        </h2>

        <p className="v2-sub mx-auto mt-5">
          60-минутен разговор. Носи си конкретен клиент или сценарий — излизаш с
          реален план как изглежда изпълнението и колко струва.
        </p>

        <div className="vc-butoni justify-center">
          <button type="button" onClick={() => void openIvailoCalendar()} className="pm-btn">
            Запази discovery call
            <span aria-hidden className="pm-strelka">→</span>
          </button>
          <a href="/api/partneri/pdf" className="pm-btn-sec">
            <Download className="h-5 w-5" aria-hidden />
            Изтегли PDF
          </a>
        </div>

        <p className="mt-9 text-[16px] text-[var(--v2-muted)]">или ни намери директно</p>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-8 gap-y-1">
          <a
            href="tel:+359877399963"
            className="inline-flex min-h-[44px] items-center gap-2.5 font-semibold text-[var(--v2-ink)] underline decoration-[var(--v2-line)] decoration-2 underline-offset-4 hover:decoration-[var(--v2-cyan)]"
          >
            <Phone className="h-[18px] w-[18px] text-[var(--v2-cyan)]" aria-hidden />
            +359 877 399 963
          </a>
          <a
            href="mailto:emmgivailopetev38@gmail.com?subject=Партньорство%20ProMarketing"
            className="inline-flex min-h-[44px] items-center gap-2.5 font-semibold text-[var(--v2-ink)] underline decoration-[var(--v2-line)] decoration-2 underline-offset-4 hover:decoration-[var(--v2-cyan)]"
          >
            <Mail className="h-[18px] w-[18px] text-[var(--v2-cyan)]" aria-hidden />
            emmgivailopetev38@gmail.com
          </a>
        </div>

        <p className="mt-10 text-[14px] text-[var(--v2-faint)]">ProMarketing LTD · promarketing.pw</p>
          </div>
          {scena}
        </div>
      </div>
    </section>
  );
}
