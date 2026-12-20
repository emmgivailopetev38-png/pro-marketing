"use client";

/* Бутонът „Избери час“, който се залепва долу на телефона, щом човекът
   превърти след героя, и се скрива над последния призив (да не са два). */

import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "@/lib/analytics/track";

export function LepkavButon({ href, skriiNad }: { href: string; skriiNad: string }) {
  const [vidim, setVidim] = useState(false);

  useEffect(() => {
    const krai = document.getElementById(skriiNad);
    const on = () => {
      const dolu = krai ? krai.getBoundingClientRect().top < window.innerHeight : false;
      setVidim(window.scrollY > 640 && !dolu);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [skriiNad]);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:hidden"
      style={{
        background: "linear-gradient(180deg, transparent, rgba(4,6,13,0.92) 38%)",
        transform: vidim ? "translateY(0)" : "translateY(110%)",
        transition: "transform 0.35s var(--v2-ease)",
      }}
      aria-hidden={!vidim}
    >
      <Link
        href={href}
        tabIndex={vidim ? 0 : -1}
        onClick={() => track("portfolio_cta", { kade: "lepkav" })}
        className="v2-btn v2-btn-primary w-full justify-center"
        style={{ minHeight: 52 }}
      >
        Избери час · 60 минути <span className="v2-arrow">→</span>
      </Link>
    </div>
  );
}
