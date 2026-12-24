"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  CONSENT_CHANGE_EVENT,
  readConsent,
  updateGoogleConsent,
  writeConsent,
  type ConsentChoice,
} from "@/lib/google/consent";
import { GOOGLE_TAG_ENABLED } from "@/lib/google/gtag-client";

/**
 * Google Consent Mode v2 banner. Shown only when a Google id is configured
 * and the visitor has no stored choice yet (or reopened it from the footer).
 *
 * Both buttons are the same size and weight on purpose — declining must be as
 * easy as accepting. The choice lives in localStorage (`pm_consent_v1`) and is
 * forwarded to Google with `gtag('consent', 'update', …)`; GoogleTag.tsx applies
 * a stored "granted" before gtag.js loads on later visits.
 *
 * On phones the banner stacks above StickyMobileCTA: that component publishes
 * its height in the `--pm-sticky-cta-h` CSS variable while it is on screen.
 *
 * Gates ONLY Google's tag. The Meta Pixel and PostHog are not gated.
 */

// "Open" = Google tag is configured and there is no stored choice. Written and
// cleared choices (incl. the footer link) fire CONSENT_CHANGE_EVENT.
function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
}
const getSnapshot = () => GOOGLE_TAG_ENABLED && readConsent() === null;
const getServerSnapshot = () => false;

/* 22.12.2026 — в гамата на сайта (бяло и зелено); двата бутона нарочно са с еднаква тежест. */
const BUTTON =
  "inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-[10px] border-[1.5px] border-[#17693a] bg-white px-4 py-2 text-sm font-semibold text-[#0f4d2a] transition-colors hover:bg-[#f0f7f1] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#0f4d2a] sm:flex-none sm:px-5";

export function CookieConsent() {
  const open = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!open) return null;

  const choose = (choice: ConsentChoice) => {
    updateGoogleConsent(choice);
    writeConsent(choice); // fires CONSENT_CHANGE_EVENT → the banner closes
  };

  return <CookieBanner choose={choose} />;
}

/** Самият банер, без логиката кога се показва. */
export function CookieBanner({ choose }: { choose: (choice: ConsentChoice) => void }) {
  return (
    <div
      role="region"
      aria-label="Съгласие за бисквитки"
      data-cookie-banner
      className="fixed inset-x-0 bottom-[var(--pm-sticky-cta-h,0px)] z-[115] border-t border-[#cfe5d3] bg-white shadow-[0_-10px_30px_-18px_rgba(18,61,36,0.45)] transition-[bottom] duration-300 md:bottom-0"
    >
      {/* Телефон: плаващите Viber и чат бутони чакат, докато човек избере. Иначе стърчат наполовина над банера.
          Компютър: банерът (около 69 px) покриваше бутона на чата, затова бутонът се вдига над него,
          а отвореният прозорец не слиза под банера и на нисък екран. */}
      <style>{`@media (max-width: 767px) { .pm-viber-fab, button[aria-label="Отвори чата"] { opacity: 0; pointer-events: none; visibility: hidden; } }
@media (min-width: 768px) { button[aria-label="Отвори чата"] { bottom: 84px !important; } .pm-chat-prozorec { --chat-otstap: 77px !important; } }`}</style>
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-1 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-3">
        {/* Телефон: най-много два реда, за да остане бутонът в героя над банера (24.12.2026). */}
        <p className="text-[14px] leading-[1.25] text-[#3f3b38] sm:hidden">
          Ползваме бисквитки на Google за измерване и реклама, само ако ги приемеш.{" "}
          <Link href="/cookies" className="text-[#17693a] underline underline-offset-2">
            Повече
          </Link>
        </p>
        <p className="hidden text-[13px] leading-snug text-[#3f3b38] sm:block">
          ПроМаркетинг ЕООД ползва бисквитки на Google за измерване и реклама, само ако ги
          приемеш.{" "}
          <Link
            href="/cookies"
            className="text-[#17693a] underline underline-offset-2 hover:text-[#0f4d2a]"
          >
            Повече за бисквитките
          </Link>
        </p>
        <div className="flex gap-2 sm:shrink-0">
          <button type="button" className={BUTTON} onClick={() => choose("granted")}>
            Приемам
          </button>
          <button type="button" className={BUTTON} onClick={() => choose("denied")}>
            Само необходимите
          </button>
        </div>
      </div>
    </div>
  );
}
