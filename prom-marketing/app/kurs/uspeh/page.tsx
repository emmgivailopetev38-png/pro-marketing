import type { Metadata } from "next";
import Link from "next/link";
import { Check, CheckCircle2, Crown, Mail } from "lucide-react";
import { PM_KLAS } from "@/app/v2/pm";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { FooterV2 } from "@/components/landing/v2/FooterV2";
import { CheckoutButton } from "@/components/webinar/CheckoutButton";
import { PurchasePixel } from "@/components/webinar/PurchasePixel";
import { OFFERS } from "@/lib/webinar/config";

export const metadata: Metadata = {
  title: "Успешна покупка",
  description: "Плащането е прието. Следващите стъпки пристигат по имейл.",
  robots: { index: false },
};

/**
 * Страница след успешен Stripe Checkout.
 * - Покупка на курса → благодарност + еднократна ъпгрейд оферта към менторството.
 * - ?stage=mentorship → само благодарност (няма по-горно стъпало).
 */
export default async function KursUspehPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; product?: string; session_id?: string }>;
}) {
  const { stage, product, session_id } = await searchParams;
  const isMentorship = stage === "mentorship";
  const m = OFFERS.mentorship;

  return (
    <div data-v2 className={PM_KLAS}>
      <NavbarV2 light />
      <main data-v2>
        <PurchasePixel product={product} sessionId={session_id} />
        <section className="v2-section vc-geroy vc-meko">
          <div className="v2-wrap grid !max-w-[820px] gap-5">
            <div className="v2-card p-[clamp(22px,3vw,40px)]">
              <CheckCircle2 className="h-12 w-12 text-[var(--pm-g)]" aria-hidden />
              <h1 className="v2-title-plain !mt-4 !text-[clamp(27px,2vw+18px,40px)]">
                {isMentorship ? "Добре дошъл в менторската програма! 🚀" : "Поздравления — вътре си! 🎉"}
              </h1>
              <p className="mt-5 flex items-start gap-3 text-[17px] leading-relaxed text-[var(--pm-mut)]">
                <Mail className="mt-1 h-5 w-5 shrink-0 text-[var(--pm-g)]" aria-hidden />
                <span>
                  Плащането е прието. До минути ще получиш имейл с достъпа и следващите стъпки
                  {isMentorship ? " — включително линк за първата ни 1-на-1 сесия." : "."}
                  {" "}Ако не го виждаш, провери „Спам/Промоции”.
                </span>
              </p>
            </div>

            {!isMentorship && (
              <div className="pm-tamno rounded-[14px] p-[clamp(22px,3vw,40px)]">
                <p className="vc-etiket flex items-start gap-2">
                  <Crown className="mt-px h-4 w-4 shrink-0" aria-hidden /> Еднократна оферта · само за купилите курса
                </p>
                <h2 className="v2-title-plain !text-[clamp(24px,1.6vw+16px,34px)]">
                  Ъпгрейд към „{m.name}” с кредит от курса
                </h2>
                <p className="mt-4 text-[17px] leading-relaxed text-[var(--v2-muted)]">
                  {m.tagline} Доплащаш само{" "}
                  <strong className="text-[var(--v2-cyan)]">разликата</strong>, защото курсът ти се
                  признава като кредит. Това условие се предлага само на тази страница.
                </p>
                <ul className="vc-spisak">
                  {[
                    "16 лични 1-на-1 сесии — изграждаме твоята система заедно",
                    "Преглед на твоите реални кампании, фунии и автоматизации",
                    "Директна връзка с ментора между сесиите",
                  ].map((t) => (
                    <li key={t}>
                      <Check aria-hidden />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8">
                  <CheckoutButton product="mentorship-upgrade">Взимам ъпгрейда</CheckoutButton>
                </div>
                <p className="vc-malki mt-5">
                  Или продължи само с курса — той е напълно самостоятелен.{" "}
                  <Link href="/mentor">Детайли за програмата</Link>
                </p>
              </div>
            )}

            <p className="vc-malki text-center">Въпрос? Пиши ни на promarketing.pw — отговаряме бързо.</p>
          </div>
        </section>
      </main>
      <FooterV2 light />
    </div>
  );
}
