"use client";

import { useEffect, useState, type RefObject } from "react";
import { ArrowDown } from "lucide-react";

/** Под толкова скрито отдолу не си струва бутон. */
const OSTAVA_PX = 60;

/** Дългият отговор се чете от началото си, а бутоните му са най-долу: с това се стига до тях. */
export function Nadolu({ spisakRef, sledi }: { spisakRef: RefObject<HTMLDivElement | null>; sledi: unknown }) {
  const [ima, setIma] = useState(false);
  useEffect(() => {
    const el = spisakRef.current;
    if (!el) return;
    const smetni = () => setIma(el.scrollHeight - el.scrollTop - el.clientHeight > OSTAVA_PX);
    const kadar = requestAnimationFrame(smetni);
    el.addEventListener("scroll", smetni, { passive: true });
    const r = typeof ResizeObserver === "function" ? new ResizeObserver(smetni) : null;
    r?.observe(el);
    return () => {
      cancelAnimationFrame(kadar);
      el.removeEventListener("scroll", smetni);
      r?.disconnect();
    };
  }, [spisakRef, sledi]);

  if (!ima) return null;
  const nadolu = () => {
    const el = spisakRef.current;
    if (!el) return;
    const tiho = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: tiho ? "auto" : "smooth" });
    el.focus({ preventScroll: true });
  };
  return (
    <div className="pmh-nadolu">
      <button type="button" aria-label="Към края на отговора" onClick={nadolu}>
        <ArrowDown aria-hidden size={20} />
      </button>
    </div>
  );
}
