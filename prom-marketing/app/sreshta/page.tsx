import { Panel3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { BookingEmbed } from "@/components/booking/BookingEmbed";

/**
 * Срещите с Ивайло — фолоуъпи, оферти, втори срещи.
 *
 * /booking е за НОВИТЕ лийдове и от 02.11.2026 записва при Георги
 * (клоузъра, събитие konsultacia-georgi). Хората, с които Ивайло вече
 * говори, получават ТОЗИ линк: той пише в календара на Ивайло
 * (събитието consultation, 60 мин). Страницата не се индексира —
 * линкът се дава лично във фолоуъп.
 */
export const metadata: Metadata = {
  alternates: { canonical: "/sreshta" },
  robots: { index: false },
  title: "Среща с Ивайло",
  description:
    "Запази 60-минутен разговор с Ивайло Петев — продължаваме оттам, докъдето сме стигнали.",
};

export default function SreshtaPage() {
  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light />
      <main data-v2>
        <section className="v2-section vc-geroy vc-meko">
          <div className="v2-wrap">
            <span className="v2-eyebrow">Среща с Ивайло</span>
            <h1 className="pm-hero-h1">
              Избери <span className="v2-grad">час</span>
            </h1>
            <p className="pm-hero-sub">60 минути с Ивайло Петев — продължаваме оттам, докъдето сме стигнали.</p>

            <div className="v2-card vc-cal mt-9 overflow-hidden p-2 md:p-4">
              <BookingEmbed calLink="promarketing/consultation" />
            </div>

            <div className="mt-6 text-center">
              <a
                href="https://cal.com/promarketing/consultation"
                target="_blank"
                rel="noopener noreferrer"
                className="pm-btn-sec max-[559px]:w-full max-[559px]:!h-auto max-[559px]:!py-3"
              >
                Календарът не се вижда? Отвори го директно →
              </a>
            </div>
            {/* Под календара: той трябва да е веднага след заглавието. */}
            <Panel3D vid="sreshta" className="!mx-auto !mt-10 max-w-[560px]" />
          </div>
        </section>
      </main>
      <FooterV2 light />
    </div>
  );
}
