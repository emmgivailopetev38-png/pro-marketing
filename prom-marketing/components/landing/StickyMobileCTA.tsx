"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { openBookingPopup } from "@/lib/cal/embed";
import { track } from "@/lib/analytics/track";
import { SAIT_TEL_HREF, SAIT_VIBER } from "@/lib/site/kontakt";
import { PRIZIV } from "@/lib/site/priziv";

// Mobile-only bottom-fixed CTA that appears after the user scrolls past the
// hero. Keeps booking 1 tap away on phones without taking up screen on desktop.

const SHOW_AFTER_PX = 600;

export function StickyMobileCTA() {
  const [visible, setVisible] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handle = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    handle();
    window.addEventListener("scroll", handle, { passive: true });
    return () => window.removeEventListener("scroll", handle);
  }, []);

  // Публикува височината си, докато е на екрана — CookieConsent се подрежда над нея.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--pm-sticky-cta-h", visible ? `${barRef.current?.offsetHeight ?? 0}px` : "0px");
    // 20.12.2026: докато лентата е на екрана, плаващият Viber бутон се крие
    // (Viber е в самата лента) — иначе три плаващи бутона закриват текста.
    if (visible) root.dataset.pmSticky = "1";
    else delete root.dataset.pmSticky;
    return () => {
      root.style.removeProperty("--pm-sticky-cta-h");
      delete root.dataset.pmSticky;
    };
  }, [visible]);

  return (
    <div
      ref={barRef}
      className={`fixed inset-x-0 bottom-0 z-40 transition-transform duration-300 md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      aria-hidden={!visible}
    >
      <div className="border-t border-[#cfe5d3] bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <a
            href={SAIT_TEL_HREF}
            onClick={() => track("cta_clicked", { location: "mobile_sticky", target: "phone" })}
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-[#cfe5d3] bg-white text-[#17693a]"
            aria-label="Обади се"
          >
            <Phone className="h-5 w-5" aria-hidden />
          </a>
          <a
            href={SAIT_VIBER}
            onClick={() => track("viber_fab_click", { location: "mobile_sticky" })}
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[10px] text-white"
            style={{ background: "linear-gradient(150deg, #7360F2, #5b48d9)" }}
            aria-label="Пиши ни във Viber"
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
          </a>
          <button
            type="button"
            onClick={() => {
              track("cta_clicked", { location: "mobile_sticky", target: "booking" });
              void openBookingPopup();
            }}
            className="pm-lepkav-buton flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#e3122a] px-1.5 py-3 text-[14px] min-[390px]:text-[15px] font-extrabold text-white hover:bg-[#b90d20]"
          >
            {PRIZIV.butonKas}
            <span aria-hidden className="max-[389px]:hidden">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
